from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.tribe_coins.models import (
    CoinConversionRate,
    TribeCoinPurchase,
)

from wallets.transfer_helpers import (
    create_bank_transfer_payment,
    serialize_transfer_details,
)

from wallets.services.flutterwave import (
    create_flutterwave_virtual_account,
)

from wallets.services.tribe_coin_purchase import (
    SUPPORTED_PAYMENT_CURRENCIES,
    TRBC_PURCHASE_PACKAGES,
    calculate_package_price,
    create_tribe_coin_purchase,
)

class TribeCoinBankTransferView(APIView):
    """
    Generate a temporary Flutterwave NGN virtual account
    for a Tribe Coin purchase.

    The purchase remains pending until Flutterwave
    confirms the payment.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        package_id = request.data.get("package_id")

        if not package_id:
            return Response(
                {
                    "detail": "package_id is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment_currency = "NGN"

        if package_id not in TRBC_PURCHASE_PACKAGES:
            return Response(
                {
                    "detail": "Invalid Tribe Coin package."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        customer_email = (
            getattr(
                request.user,
                "email",
                "",
            )
            or ""
        ).strip()

        if not customer_email:
            return Response(
                {
                    "detail": (
                        "Your account must have an "
                        "email address before using "
                        "bank transfer."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
  
        try:
            result = create_pending_tribe_coin_purchase(
                user=request.user,
                package_id=package_id,
                payment_currency=payment_currency,
            )

        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Exception:
            return Response(
                {
                    "detail": (
                        "Unable to create "
                        "Tribe Coin purchase."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        purchase = result["purchase"]

        full_name = (
            request.user.get_full_name()
            if hasattr(
                request.user,
                "get_full_name",
            )
            else ""
        )

        full_name = (
            full_name
            or getattr(
                request.user,
                "username",
                "",
            )
            or "Tribe User"
        ).strip()

        name_parts = full_name.split()

        firstname = (
            name_parts[0]
            if name_parts
            else "Tribe"
        )

        lastname = (
            " ".join(name_parts[1:])
            if len(name_parts) > 1
            else "User"
        )

        customer_phone = (
            getattr(
                request.user,
                "phone",
                "",
            )
            or getattr(
                request.user,
                "phone_number",
                "",
            )
            or ""
        )

        try:
            flutterwave_data = (
                create_flutterwave_virtual_account(
                    amount=purchase.payment_amount,
                    email=customer_email,
                    tx_ref=purchase.provider_reference,
                    firstname=firstname,
                    lastname=lastname,
                    phonenumber=customer_phone,
                    currency="NGN",
                    expires=3600,
                    narration="Tribe Coin Purchase",
                )
            )

        except ValueError as exc:
            purchase.status = "failed"
            purchase.metadata = {
                **purchase.metadata,
                "bank_transfer_error": str(exc),
            }
            purchase.save(
                update_fields=[
                    "status",
                    "metadata",
                    "updated_at",
                ]
            )

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        except Exception:
            purchase.status = "failed"
            purchase.metadata = {
                **purchase.metadata,
                "bank_transfer_error": True,
            }
            purchase.save(
                update_fields=[
                    "status",
                    "metadata",
                    "updated_at",
                ]
            )

            return Response(
                {
                    "detail": (
                        "Unable to generate "
                        "bank transfer account."
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        purchase.metadata = {
            **purchase.metadata,
            "payment_method": "bank_transfer",
            "flutterwave": {
                "flw_ref": flutterwave_data.get(
                    "flw_ref"
                ),
                "order_ref": flutterwave_data.get(
                    "order_ref"
                ),
                "account_number": flutterwave_data.get(
                    "account_number"
                ),
                "bank_name": flutterwave_data.get(
                    "bank_name"
                ),
                "expiry_date": flutterwave_data.get(
                    "expiry_date"
                ),
            },
        }

        purchase.save(
            update_fields=[
                "metadata",
                "updated_at",
            ]
        )

        return Response(
            {
                "purchase_id": purchase.id,
                "package_id": package_id,
                "coins": str(purchase.coins),
                "bank_name": flutterwave_data.get(
                    "bank_name",
                    "",
                ),
                "account_name": (
                    flutterwave_data.get(
                        "account_name"
                    )
                    or "Tribe"
                ),
                "account_number": flutterwave_data.get(
                    "account_number",
                    "",
                ),
                "amount": str(
                    purchase.payment_amount
                ),
                "currency": purchase.payment_currency,
                "transfer_reference": (
                    purchase.provider_reference
                ),
                "expires_at": flutterwave_data.get(
                    "expiry_date"
                ),
                "status": purchase.status,
            },
            status=status.HTTP_201_CREATED,
        )
  
class CreatorPremiumBankTransferView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        premium_id = request.data.get("premium_id")

        if not premium_id:
            return Response(
                {
                    "detail": "premium_id is required."
                },
                status=400,
            )

        try:
            premium = CreatorPremium.objects.get(
                id=premium_id,
                status=CreatorPremium.STATUS_PUBLISHED,
            )
        except CreatorPremium.DoesNotExist:
            return Response(
                {
                    "detail": "Premium content not found."
                },
                status=404,
            )

        if premium.creator_id == request.user.id:
            return Response(
                {
                    "detail": (
                        "You cannot purchase your own "
                        "premium content."
                    )
                },
                status=400,
            )

        payment_reference = generate_payment_reference(
            "CREATOR"
        )
        
        purchase = CreatorPremiumPurchase.objects.create(
            buyer=request.user,
            premium=premium,
            creator=premium.creator,
            amount=premium.price,
            currency=premium.currency,
            status=CreatorPremiumPurchase.STATUS_PENDING,
            payment_provider="flutterwave",
            payment_reference=payment_reference,
        )

        try:
            payment, flutterwave_data = create_bank_transfer_payment(
                user=request.user,
                amount=premium.price,
                currency=premium.currency,
                transaction_type="creator_premium_purchase",
                metadata={
                    "purchase_id": purchase.id,
                    "premium_id": premium.id,
                },
                narration="Tribe Creator Premium",
                reference=payment_reference,
            )

        except Exception:
            purchase.status = (
                CreatorPremiumPurchase.STATUS_FAILED
            )
            purchase.save(
                update_fields=["status"]
            )
            raise

        # We want the payment reference used by Flutterwave
        # to be the same reference tracked by the purchase.
        purchase.payment_reference = payment.reference

        purchase.save(
            update_fields=["payment_reference"]
        )

        return Response(
            serialize_transfer_details(
                payment=payment,
                flutterwave_data=flutterwave_data,
            )
        )

class TribePremiumBankTransferView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        plan_id = request.data.get("plan_id")

        if not plan_id:
            return Response(
                {
                    "detail": "plan_id is required."
                },
                status=400,
            )

        try:
            plan = PremiumPlan.objects.get(
                id=plan_id,
                is_active=True,
            )
        except PremiumPlan.DoesNotExist:
            return Response(
                {
                    "detail": "Premium plan not found."
                },
                status=404,
            )

        payment, flutterwave_data = (
            create_bank_transfer_payment(
                user=request.user,
                amount=plan.price,
                currency=plan.currency,
                transaction_type="tribe_premium_subscription",
                metadata={
                    "plan_id": plan.id,
                    "plan_slug": plan.slug,
                    "billing_period": (
                        plan.billing_period
                    ),
                },
                narration="Tribe Premium Subscription",
            )
        )

        return Response(
            serialize_transfer_details(
                payment=payment,
                flutterwave_data=flutterwave_data,
            )
        )
