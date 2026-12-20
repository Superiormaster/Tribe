import json
import logging
import hmac

from django.conf import settings
from django.http import HttpResponse, JsonResponse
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

    # ---------------------------------------------
    # VERIFY FLUTTERWAVE HASH
    # ---------------------------------------------

    secret_hash = str(
        getattr(settings, "FLW_SECRET_HASH", "") or ""
    ).strip()

    received_hash = str(
        request.headers.get("verif-hash", "") or ""
    ).strip()

    if not secret_hash:
        logger.error(
            "FLW_SECRET_HASH is not configured."
        )
        return HttpResponse(status=503)

    if not received_hash or not hmac.compare_digest(
        received_hash,
        secret_hash,
    ):
        logger.warning(
            "Rejected Flutterwave webhook: invalid hash."
        )
        return HttpResponse(status=401)

    # ---------------------------------------------
    # READ WEBHOOK PAYLOAD
    # ---------------------------------------------

    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return HttpResponse(status=400)

    if not isinstance(payload, dict):
        return HttpResponse(status=400)

    if payload.get("event") != "charge.completed":
        return HttpResponse(status=200)

    data = payload.get("data") or {}

    if not isinstance(data, dict):
        return HttpResponse(status=400)

    provider_reference = str(
        data.get("tx_ref") or ""
    ).strip()

    if not provider_reference.startswith("TRBC-PURCHASE-"):
        return HttpResponse(status=200)

    if str(data.get("status") or "").lower() != "successful":
        return HttpResponse(status=200)

    # ---------------------------------------------
    # FIND PURCHASE
    # ---------------------------------------------

    try:
        purchase = TribeCoinPurchase.objects.get(
            provider_reference=provider_reference,
            payment_provider="flutterwave",
        )

    except TribeCoinPurchase.DoesNotExist:
        logger.warning(
            "Tribe purchase not found: %s",
            provider_reference,
        )
        return HttpResponse(status=200)

    payment_method = str(
        (purchase.metadata or {}).get("payment_method") or ""
    ).strip().lower()

    if payment_method == "bank_transfer":
        expected_payment_type = "bank_transfer"

    elif payment_method == "card":
        expected_payment_type = "card"

    else:
        logger.warning(
            "Unknown payment method for purchase %s",
            purchase.id,
        )
        return HttpResponse(status=200)

    # ---------------------------------------------
    # VERIFY BY REFERENCE AND CREDIT TRBC
    # ---------------------------------------------

    try:
        result = complete_tribe_coin_purchase(
            purchase=purchase,
            transaction_reference=provider_reference,
            expected_payment_type=expected_payment_type,
        )

        logger.info(
            "Tribe Coin purchase processed: "
            "purchase=%s already_processed=%s",
            purchase.id,
            result["already_processed"],
        )

        return JsonResponse({
            "success": True,
            "already_processed": result["already_processed"],
        })

    except ValueError as exc:
        logger.warning(
            "Tribe payment verification rejected: %s",
            str(exc),
        )
        return JsonResponse({
            "success": False,
            "message": str(exc),
        }, status=200)

    except Exception:
        logger.exception(
            "Tribe payment processing failed: %s",
            purchase.id,
        )
        return HttpResponse(status=500)