from decimal import Decimal

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.services.tribe_coin_purchase import (
    SUPPORTED_PAYMENT_CURRENCIES,
    TRBC_PURCHASE_PACKAGES,
    calculate_package_price,
    calculate_package_usd_price,
    complete_tribe_coin_purchase,
    create_tribe_coin_purchase,
    create_tribe_coin_transfer,
)
from wallets.tribe_coins.models import TribeCoinPurchase


class TribeCoinPackagesView(APIView):
    """
    Return the available Tribe Coin packages.

    This endpoint is public/authenticated depending on your
    product requirements.

    The package values are always controlled by the server.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        packages = []

        for package_id, package in (
            TRBC_PURCHASE_PACKAGES.items()
        ):
            coins = package["coins"]

            usd_price = (
                calculate_package_usd_price(
                    package_id
                )
            )

            packages.append(
                {
                    "id": package_id,
                    "coins": str(coins),
                    "reference_currency": "USD",
                    "reference_price": str(
                        usd_price
                    ),
                }
            )

        return Response(
            {
                "currency": "TRBC",
                "packages": packages,
            }
        )


class TribeCoinPurchaseCreateView(APIView):
    """
    Create a pending Tribe Coin purchase and return
    the Flutterwave checkout URL.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        package_id = request.data.get(
            "package_id"
        )

        payment_currency = str(
            request.data.get(
                "payment_currency",
                "NGN",
            )
        ).upper()

        redirect_url = request.data.get(
            "redirect_url"
        )

        if not package_id:
            return Response(
                {
                    "detail": (
                        "package_id is required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not redirect_url:
            return Response(
                {
                    "detail": (
                        "redirect_url is required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if payment_currency not in (
            SUPPORTED_PAYMENT_CURRENCIES
        ):
            return Response(
                {
                    "detail": (
                        "Unsupported payment currency."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = (
                create_tribe_coin_purchase(
                    user=request.user,
                    package_id=package_id,
                    payment_currency=payment_currency,
                    redirect_url=redirect_url,
                    customer_email=(
                        getattr(
                            request.user,
                            "email",
                            "",
                        )
                    ),
                    customer_name=(
                        request.user.get_full_name()
                        if hasattr(
                            request.user,
                            "get_full_name",
                        )
                        else str(
                            request.user
                        )
                    ),
                    customer_phone=(
                        getattr(
                            request.user,
                            "phone",
                            ""
                        )
                    ),
                )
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
                        "Unable to initialize "
                        "Tribe Coin payment."
                    )
                },
                status=(
                    status.HTTP_502_BAD_GATEWAY
                ),
            )

        purchase = result["purchase"]

        return Response(
            {
                "purchase_id": purchase.id,
                "reference": (
                    purchase.provider_reference
                ),
                "package_id": (
                    result["package_id"]
                ),
                "coins": str(
                    result["coins"]
                ),
                "payment_amount": str(
                    result["payment_amount"]
                ),
                "payment_currency": (
                    result["payment_currency"]
                ),
                "exchange_rate": str(
                    result["exchange_rate"]
                ),
                "checkout_url": (
                    result["checkout_url"]
                ),
                "status": purchase.status,
            },
            status=status.HTTP_201_CREATED,
        )


class TribeCoinPurchaseVerifyView(APIView):
    """
    Verify a completed Flutterwave payment.

    The Flutterwave transaction ID is supplied by the
    Flutterwave callback/redirect flow.

    The server performs the actual verification.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        purchase_id = request.data.get(
            "purchase_id"
        )

        transaction_id = request.data.get(
            "transaction_id"
        )

        if not purchase_id:
            return Response(
                {
                    "detail": (
                        "purchase_id is required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not transaction_id:
            return Response(
                {
                    "detail": (
                        "transaction_id is required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            purchase = (
                TribeCoinPurchase.objects
                .get(
                    id=purchase_id,
                    user=request.user,
                )
            )

        except TribeCoinPurchase.DoesNotExist:
            return Response(
                {
                    "detail": (
                        "Purchase not found."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            result = (
                complete_tribe_coin_purchase(
                    purchase=purchase,
                    flutterwave_transaction_id=(
                        transaction_id
                    ),
                )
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
                        "Unable to verify "
                        "Tribe Coin payment."
                    )
                },
                status=(
                    status.HTTP_502_BAD_GATEWAY
                ),
            )

        account = result["account"]

        return Response(
            {
                "success": True,
                "already_processed": (
                    result["already_processed"]
                ),
                "purchase": {
                    "id": purchase.id,
                    "reference": (
                        purchase.provider_reference
                    ),
                    "status": purchase.status,
                    "coins": str(
                        purchase.coins
                    ),
                    "payment_amount": str(
                        purchase.payment_amount
                    ),
                    "payment_currency": (
                        purchase.payment_currency
                    ),
                },
                "balance": {
                    "reward": str(
                        account.reward_balance
                    ),
                    "purchased": str(
                        account.purchased_balance
                    ),
                    "total": str(
                        account.total_balance
                    ),
                },
            }
        )

class TribeCoinTransferCreateView(APIView):
    """
    Generate an NGN temporary bank account
    for a Tribe Coin purchase.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):

        package_id = request.data.get(
            "package_id"
        )

        if not package_id:
            return Response(
                {
                    "detail": "package_id is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = create_tribe_coin_transfer(
                user=request.user,
                package_id=package_id,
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
                        "Unable to generate bank transfer details."
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        purchase = result["purchase"]
        account = result["virtual_account"]

        return Response(
            {
                "success": True,
                "purchase_id": purchase.id,
                "reference": purchase.provider_reference,
                "package_id": result["package_id"],
                "coins": str(result["coins"]),
                "payment_amount": str(
                    result["payment_amount"]
                ),
                "payment_currency": "NGN",
                "exchange_rate": str(
                    result["exchange_rate"]
                ),
                "payment_method": "bank_transfer",
                "virtual_account": {
                    "account_number": account["account_number"],
                    "bank_name": account["bank_name"],
                    "account_name": account["account_name"],
                    "order_reference": account["order_reference"],
                    "expires_at": account["expires_at"],
                },
                "status": purchase.status,
            },
            status=status.HTTP_201_CREATED,
        )