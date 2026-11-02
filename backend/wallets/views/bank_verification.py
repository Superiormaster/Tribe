from django.utils import timezone

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.models import BankAccount
from wallets.services.flutterwave import (
    get_flutterwave_banks,
    resolve_flutterwave_account,
    validate_international_bank_account,
)


class VerifyBankAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        account_number = request.data.get("account_number", "").strip()
        bank_code = request.data.get("bank_code", "").strip()
        bank_name = request.data.get("bank_name", "").strip()

        beneficiary_name = request.data.get(
            "beneficiary_name",
            "",
        ).strip()

        country = request.data.get("country", "NG").upper()
        currency = request.data.get("currency", "NGN").upper()

        # ---------------------------------------------------------
        # NGN — Flutterwave account resolution
        # ---------------------------------------------------------

        if currency == "NGN":
            if country != "NG":
                return Response(
                    {
                        "detail": "NGN bank accounts must currently use Nigeria."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if not account_number.isdigit():
                return Response(
                    {
                        "detail": "Account number must contain numbers only."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if len(account_number) != 10:
                return Response(
                    {
                        "detail": (
                            "Nigerian account number must contain 10 digits."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if not bank_code:
                return Response(
                    {"detail": "Bank is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                account = resolve_flutterwave_account(
                    account_number=account_number,
                    bank_code=bank_code,
                    country="NG",
                )
            except RuntimeError as exc:
                return Response(
                    {"detail": str(exc)},
                    status=status.HTTP_502_BAD_GATEWAY,
                )
            except Exception as exc:
                return Response(
                    {"detail": str(exc)},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            account_name = account.get("account_name", "")

            if not account_name:
                return Response(
                    {
                        "detail": (
                            "The bank did not return an account name."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            return Response({
                "verified": True,
                "verification_status": "verified",
                "provider_verified": True,
                "account_number": account.get(
                    "account_number",
                    account_number,
                ),
                "account_name": account_name,
                "bank_name": bank_name,
                "bank_code": bank_code,
                "country": "NG",
                "currency": "NGN",
            })

        # ---------------------------------------------------------
        # USD / GBP / EUR — international validation
        # ---------------------------------------------------------

        if currency not in {"USD", "GBP", "EUR"}:
            return Response(
                {"detail": "Unsupported currency."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validated = validate_international_bank_account(
                currency=currency,
                country=country,
                account_number=account_number,
                beneficiary_name=beneficiary_name,
                bank_name=bank_name,
                routing_number=request.data.get(
                    "routing_number",
                    "",
                ).strip(),
                swift_code=request.data.get(
                    "swift_code",
                    "",
                ).strip(),
                account_type=request.data.get(
                    "account_type",
                    "",
                ).strip(),
                beneficiary_address=request.data.get(
                    "beneficiary_address",
                    "",
                ).strip(),
                postal_code=request.data.get(
                    "postal_code",
                    "",
                ).strip(),
                street_number=request.data.get(
                    "street_number",
                    "",
                ).strip(),
                street_name=request.data.get(
                    "street_name",
                    "",
                ).strip(),
                city=request.data.get(
                    "city",
                    "",
                ).strip(),
                email=request.data.get(
                    "email",
                    "",
                ).strip(),
                first_name=request.data.get(
                    "first_name",
                    "",
                ).strip(),
                last_name=request.data.get(
                    "last_name",
                    "",
                ).strip(),
                beneficiary_merchant_name=request.data.get(
                    "beneficiary_merchant_name",
                    "",
                ).strip(),
            )
        except ValueError as exc:
            return Response(
                {"detail": exc.args[0]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({
            "verified": False,
            "verification_status": "validated",
            "provider_verified": False,

            "account_number": validated["account_number"],
            "account_name": validated["beneficiary_name"],

            "bank_name": validated["bank_name"],
            "bank_code": "",

            "country": validated["country"],
            "currency": validated["currency"],

            "routing_number": validated["routing_number"],
            "swift_code": validated["swift_code"],
            "account_type": validated["account_type"],

            "beneficiary_address": validated["beneficiary_address"],
            "postal_code": validated["postal_code"],
            "street_number": validated["street_number"],
            "street_name": validated["street_name"],
            "city": validated["city"],

            "email": validated["email"],
            "first_name": validated["first_name"],
            "last_name": validated["last_name"],
            "beneficiary_merchant_name": (
                validated["beneficiary_merchant_name"]
            ),
        })


class BankListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        country = (
            request.query_params.get(
                "country",
                "NG",
            )
            .upper()
        )

        currency = (
            request.query_params.get(
                "currency",
                "NGN",
            )
            .upper()
        )

        if country != "NG":
            return Response(
                {
                    "detail": (
                        "Nigeria is currently "
                        "the supported country."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if currency != "NGN":
            return Response(
                {
                    "detail": (
                        "NGN bank accounts are "
                        "currently supported."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            banks = get_flutterwave_banks(
                country=country,
            )

        except Exception as exc:
            return Response(
                {
                    "detail": str(exc),
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response(
            [
                {
                    "name": bank.get("name"),
                    "code": str(
                        bank.get("code", "")
                    ),
                    "country": country,
                    "currency": currency,
                    "type": bank.get(
                        "type"
                    ),
                }
                for bank in banks
                if bank.get("code")
                and bank.get("name")
            ]
        )


class BankAccountCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        bank_name = request.data.get("bank_name", "").strip()
        bank_code = request.data.get("bank_code", "").strip()
        account_number = request.data.get("account_number", "").strip()

        account_name = request.data.get(
            "account_name",
            request.data.get("beneficiary_name", ""),
        ).strip()

        country = request.data.get("country", "NG").upper()
        currency = request.data.get("currency", "NGN").upper()

        if currency not in {"NGN", "USD", "GBP", "EUR"}:
            return Response(
                {"detail": "Unsupported currency."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ---------------------------------------------------------
        # NGN
        # ---------------------------------------------------------

        if currency == "NGN":
            if country != "NG":
                return Response(
                    {
                        "detail": (
                            "NGN bank accounts must currently use Nigeria."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if not account_number.isdigit():
                return Response(
                    {
                        "detail": (
                            "Account number must contain numbers only."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if len(account_number) != 10:
                return Response(
                    {
                        "detail": (
                            "Nigerian account number must contain 10 digits."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if not bank_code:
                return Response(
                    {"detail": "Bank is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                account = resolve_flutterwave_account(
                    account_number=account_number,
                    bank_code=bank_code,
                    country="NG",
                )
            except RuntimeError as exc:
                return Response(
                    {"detail": str(exc)},
                    status=status.HTTP_502_BAD_GATEWAY,
                )
            except Exception as exc:
                return Response(
                    {"detail": str(exc)},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            account_name = account.get("account_name", "")

            if not account_name:
                return Response(
                    {
                        "detail": (
                            "The bank did not return an account name."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            bank_account = BankAccount.objects.create(
                user=request.user,
                bank_name=bank_name,
                account_name=account_name,
                account_number=account_number,
                bank_code=bank_code,
                provider="flutterwave",
                country="NG",
                currency="NGN",
                is_verified=True,
                is_active=True,
                verified_at=timezone.now(),
                verification_status="verified",
                provider_data=account,
            )

        # ---------------------------------------------------------
        # International
        # ---------------------------------------------------------

        else:
            try:
                validated = validate_international_bank_account(
                    currency=currency,
                    country=country,
                    account_number=account_number,
                    beneficiary_name=account_name,
                    bank_name=bank_name,
                    routing_number=request.data.get(
                        "routing_number",
                        "",
                    ).strip(),
                    swift_code=request.data.get(
                        "swift_code",
                        "",
                    ).strip(),
                    account_type=request.data.get(
                        "account_type",
                        "",
                    ).strip(),
                    beneficiary_address=request.data.get(
                        "beneficiary_address",
                        "",
                    ).strip(),
                    postal_code=request.data.get(
                        "postal_code",
                        "",
                    ).strip(),
                    street_number=request.data.get(
                        "street_number",
                        "",
                    ).strip(),
                    street_name=request.data.get(
                        "street_name",
                        "",
                    ).strip(),
                    city=request.data.get(
                        "city",
                        "",
                    ).strip(),
                    email=request.data.get(
                        "email",
                        "",
                    ).strip(),
                    first_name=request.data.get(
                        "first_name",
                        "",
                    ).strip(),
                    last_name=request.data.get(
                        "last_name",
                        "",
                    ).strip(),
                    beneficiary_merchant_name=request.data.get(
                        "beneficiary_merchant_name",
                        "",
                    ).strip(),
                )
            except ValueError as exc:
                return Response(
                    {"detail": exc.args[0]},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            bank_account = BankAccount.objects.create(
                user=request.user,
                bank_name=validated["bank_name"],
                account_name=validated["beneficiary_name"],
                account_number=validated["account_number"],
                bank_code="",
                provider="flutterwave",
                country=validated["country"],
                currency=validated["currency"],

                is_verified=False,
                is_active=True,

                verification_status="validated",

                routing_number=validated["routing_number"],
                swift_code=validated["swift_code"],
                account_type=validated["account_type"],
                beneficiary_address=validated["beneficiary_address"],
                postal_code=validated["postal_code"],
                street_number=validated["street_number"],
                street_name=validated["street_name"],
                city=validated["city"],
                beneficiary_email=validated["email"],
                first_name=validated["first_name"],
                last_name=validated["last_name"],
                beneficiary_merchant_name=(
                    validated["beneficiary_merchant_name"]
                ),

                provider_data=validated,
            )

        return Response(
            {
                "id": bank_account.id,
                "bank_name": bank_account.bank_name,
                "account_name": bank_account.account_name,
                "account_number": bank_account.account_number,
                "bank_code": bank_account.bank_code,
                "country": bank_account.country,
                "currency": bank_account.currency,
                "is_verified": bank_account.is_verified,
                "is_default": bank_account.is_default,
                "verification_status": (
                    bank_account.verification_status
                ),
            },
            status=status.HTTP_201_CREATED,
        )