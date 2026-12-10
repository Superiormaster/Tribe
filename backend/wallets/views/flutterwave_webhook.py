import json
import logging
import hmac

from django.conf import settings
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from wallets.tribe_coins.models import TribeCoinPurchase
from wallets.services.tribe_coin_purchase import (
    complete_tribe_coin_purchase,
)


logger = logging.getLogger(__name__)


@csrf_exempt
@require_POST
def flutterwave_webhook(request):
    """
    Receive Flutterwave payment notifications.

    Only verified bank transfer payments belonging
    to Tribe Coin purchases are processed here.
    """

    secret_hash = getattr(
        settings,
        "FLW_SECRET_HASH",
        "",
    )

    if not secret_hash:
        logger.error(
            "Flutterwave webhook secret hash is not configured."
        )
        return HttpResponse(status=503)

    received_hash = request.headers.get(
        "verif-hash",
        "",
    )

    if not received_hash or not hmac.compare_digest(
        received_hash,
        secret_hash,
    ):
        return HttpResponse(status=401)

    try:
        payload = json.loads(
            request.body
        )
    except (json.JSONDecodeError, UnicodeDecodeError):
        return HttpResponse(status=400)

    event = payload.get("event", "")

    data = payload.get("data") or {}

    # Ignore events unrelated to completed charges.
    if event != "charge.completed":
        return HttpResponse(status=200)

    payment_type = str(
        data.get("payment_type", "")
    ).lower()

    if payment_type != "bank_transfer":
        return HttpResponse(status=200)

    if str(data.get("status", "")).lower() != "successful":
        return HttpResponse(status=200)

    transaction_id = data.get("id")

    provider_reference = data.get("tx_ref")

    if not transaction_id or not provider_reference:
        logger.warning(
            "Flutterwave webhook missing transaction ID or reference."
        )
        return HttpResponse(status=200)

    try:
        purchase = TribeCoinPurchase.objects.get(
            provider_reference=provider_reference,
            payment_provider="flutterwave",
        )

    except TribeCoinPurchase.DoesNotExist:
        logger.warning(
            "No Tribe Coin purchase found for reference %s",
            provider_reference,
        )
        return HttpResponse(status=200)

    # Do not allow a bank transfer webhook to complete
    # a card purchase.
    if purchase.metadata.get(
        "payment_method"
    ) != "bank_transfer":
        return HttpResponse(status=200)

    try:
        complete_tribe_coin_purchase(
            purchase=purchase,
            flutterwave_transaction_id=str(
                transaction_id
            ),
            expected_payment_type="bank_transfer",
        )

    except ValueError:
        logger.exception(
            "Flutterwave transfer verification rejected for purchase %s",
            purchase.id,
        )
        return HttpResponse(status=200)

    except Exception:
        logger.exception(
            "Unable to process Flutterwave transfer for purchase %s",
            purchase.id,
        )

        # A server-side verification failure may be temporary.
        # Return a failure response so Flutterwave can retry.
        return HttpResponse(status=500)

    return HttpResponse(status=200)