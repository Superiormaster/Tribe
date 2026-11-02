from decimal import Decimal, ROUND_DOWN
from uuid import uuid4

from django.db import transaction
from django.utils import timezone

from wallets.models import (
    Wallet,
    WalletTransaction,
)

from wallets.constants import (
    MIN_WITHDRAWAL_AMOUNT,
    MAX_WITHDRAWAL_AMOUNT,
    TRBC_WITHDRAWAL_VALUE_USD,
    TRBC_WITHDRAWAL_REFERENCE_PREFIX,
)

from wallets.selectors.settings import (
    get_or_create_monetization_settings,
)

from wallets.utils.currency import (
    validate_currency,
)

from wallets.services.monetization_eligibility import (
    get_monetization_status,
)

from wallets.services.exchange_rates import (
    get_exchange_rate,
    convert_amount,
)

from .models import (
    TribeCoinAccount,
    TribeCoinTransaction,
    TribeCoinWithdrawal,
)


ZERO = Decimal("0.00000000")
CENT = Decimal("0.01")


class TribeCoinWithdrawalError(Exception):
    """Base withdrawal error."""


class InsufficientRewardCoinsError(
    TribeCoinWithdrawalError
):
    """Raised when the selected balance is insufficient."""


class InvalidWithdrawalAmountError(
    TribeCoinWithdrawalError
):
    """Raised when the requested withdrawal is invalid."""


class WithdrawalAlreadyProcessedError(
    TribeCoinWithdrawalError
):
    """Raised when a reference conflicts with an existing withdrawal."""


class RewardsNotMonetizedError(
    TribeCoinWithdrawalError
):
    """Raised when a non-monetized user tries to withdraw rewards."""


class TribeCoinWithdrawalService:

    @staticmethod
    def _validate_balance_type(balance_type):
        allowed = {
            TribeCoinTransaction.BALANCE_EARNINGS,
            TribeCoinTransaction.BALANCE_REWARD,
        }

        if balance_type not in allowed:
            raise InvalidWithdrawalAmountError(
                "Only earnings and eligible rewards "
                "balances can be withdrawn. Purchased "
                "TRBC is not withdrawable."
            )

        return balance_type

    @classmethod
    def _get_display_currency(cls, user):
        """
        Get the user's preferred display currency.
    
        The actual wallet remains denominated in NGN.
        """
        settings = get_or_create_monetization_settings(user)
    
        return validate_currency(settings.currency)
  
    @classmethod
    def get_withdrawal_limits(cls, user):
        """
        Return withdrawal limits in the user's preferred
        display currency.
    
        MIN_WITHDRAWAL_AMOUNT and MAX_WITHDRAWAL_AMOUNT
        are defined in NGN and remain the accounting source
        of truth.
        """
    
        currency = cls._get_display_currency(user)
    
        minimum = convert_amount(
            MIN_WITHDRAWAL_AMOUNT,
            "NGN",
            currency,
        )
    
        maximum = convert_amount(
            MAX_WITHDRAWAL_AMOUNT,
            "NGN",
            currency,
        )
    
        return {
            "currency": currency,
            "minimum": str(minimum),
            "maximum": str(maximum),
        }

    @staticmethod
    def _generate_reference():
        return (
            f"{TRBC_WITHDRAWAL_REFERENCE_PREFIX}_"
            f"{uuid4().hex}"
        )

    @staticmethod
    def _money(value):
        return Decimal(str(value)).quantize(
            CENT,
            rounding=ROUND_DOWN,
        )

    @classmethod
    def _get_withdrawable_balance(
        cls,
        *,
        user,
        coin_account,
        balance_type,
    ):
        """
        Earnings are withdrawable without monetization.

        Rewards are withdrawable only when monetization
        is active.

        Purchased TRBC is never withdrawable.
        """

        if balance_type == (
            TribeCoinTransaction.BALANCE_EARNINGS
        ):
            return (
                coin_account.earnings_balance,
                "earnings_balance",
                "Tribe earnings converted to wallet balance",
            )

        monetization = get_monetization_status(user)

        if not monetization.get("isMonetized", False):
            raise RewardsNotMonetizedError(
                "Reward withdrawals are available only "
                "to creators with active monetization."
            )

        return (
            coin_account.reward_balance,
            "reward_balance",
            "Monetized rewards converted to wallet balance",
        )

    @classmethod
    @transaction.atomic
    def create_withdrawal(
        cls,
        user,
        trbc_amount,
        *,
        balance_type,
        reference=None,
        metadata=None,
    ):
        """
        Convert eligible TRBC into the user's NGN wallet.

        Earnings:
            Withdrawable without monetization.

        Rewards:
            Withdrawable only when monetization is active.

        Purchased TRBC:
            Never withdrawable.

        This operation credits the NGN wallet. It does not
        initiate a bank withdrawal.
        """

        # --------------------------------------------------
        # VALIDATE REQUEST
        # --------------------------------------------------

        balance_type = cls._validate_balance_type(
            balance_type
        )

        try:
            trbc_amount = Decimal(str(trbc_amount))
        except Exception:
            raise InvalidWithdrawalAmountError(
                "Enter a valid TRBC withdrawal amount."
            )

        if not trbc_amount.is_finite():
            raise InvalidWithdrawalAmountError(
                "Withdrawal amount must be finite."
            )

        if trbc_amount <= ZERO:
            raise InvalidWithdrawalAmountError(
                "Withdrawal amount must be greater than zero."
            )

        metadata = metadata or {}

        # --------------------------------------------------
        # CHECK REFERENCE BEFORE PROCESSING
        # --------------------------------------------------

        # A caller-supplied reference must not allow a
        # different user or request to reuse a withdrawal.
        if reference:
            existing = (
                TribeCoinWithdrawal.objects
                .select_for_update()
                .filter(reference=reference)
                .first()
            )

            if existing:
                existing_metadata = existing.metadata or {}

                if (
                    existing.user_id == user.pk
                    and existing.trbc_amount == trbc_amount
                    and existing_metadata.get("balance_type")
                    == balance_type
                ):
                    return existing

                raise WithdrawalAlreadyProcessedError(
                    "This withdrawal reference has already "
                    "been used for a different request."
                )
        else:
            reference = cls._generate_reference()

        # --------------------------------------------------
        # LOCK TRBC ACCOUNT
        # --------------------------------------------------

        try:
            coin_account = (
                TribeCoinAccount.objects
                .select_for_update()
                .get(user=user)
            )
        except TribeCoinAccount.DoesNotExist:
            raise InsufficientRewardCoinsError(
                "Your TRBC account does not exist."
            )

        (
            available_balance,
            balance_field,
            description,
        ) = cls._get_withdrawable_balance(
            user=user,
            coin_account=coin_account,
            balance_type=balance_type,
        )

        if available_balance < trbc_amount:
            raise InsufficientRewardCoinsError(
                "You do not have enough TRBC in the "
                "selected balance."
            )

        # --------------------------------------------------
        # CALCULATE CONVERSION
        # --------------------------------------------------

        usd_amount = cls._money(
            trbc_amount * Decimal(
                str(TRBC_WITHDRAWAL_VALUE_USD)
            )
        )

        if usd_amount <= Decimal("0.00"):
            raise InvalidWithdrawalAmountError(
                "Withdrawal value is too small."
            )

        try:
            usd_ngn_rate = Decimal(
                str(
                    get_exchange_rate(
                        "USD",
                        "NGN",
                    )
                )
            )
        except Exception:
            raise InvalidWithdrawalAmountError(
                "We could not retrieve the current "
                "USD to NGN exchange rate. Please try again."
            )

        if (
            not usd_ngn_rate.is_finite()
            or usd_ngn_rate <= ZERO
        ):
            raise InvalidWithdrawalAmountError(
                "Invalid USD to NGN exchange rate."
            )

        wallet_amount = cls._money(
            usd_amount * usd_ngn_rate
        )

        if wallet_amount < MIN_WITHDRAWAL_AMOUNT:
            raise InvalidWithdrawalAmountError(
                f"Minimum withdrawal is "
                f"₦{MIN_WITHDRAWAL_AMOUNT:,.2f}."
            )

        if wallet_amount > MAX_WITHDRAWAL_AMOUNT:
            raise InvalidWithdrawalAmountError(
                f"Maximum withdrawal is "
                f"₦{MAX_WITHDRAWAL_AMOUNT:,.2f}."
            )

        # --------------------------------------------------
        # LOCK OR CREATE NGN WALLET
        # --------------------------------------------------

        wallet, _ = Wallet.objects.get_or_create(
            user=user,
            defaults={
                "currency": "NGN",
            },
        )

        wallet = (
            Wallet.objects
            .select_for_update()
            .get(pk=wallet.pk)
        )

        if (wallet.currency or "").upper() != "NGN":
            raise InvalidWithdrawalAmountError(
                "Your wallet must use NGN to receive "
                "this TRBC conversion."
            )

        # --------------------------------------------------
        # CREATE WITHDRAWAL RECORD
        # --------------------------------------------------

        withdrawal_metadata = {
            **metadata,
            "balance_type": balance_type,
            "trbc_amount": str(trbc_amount),
            "trbc_rate_usd": str(
                TRBC_WITHDRAWAL_VALUE_USD
            ),
            "usd_amount": str(usd_amount),
            "usd_ngn_rate": str(usd_ngn_rate),
            "wallet_amount": str(wallet_amount),
        }

        withdrawal = TribeCoinWithdrawal.objects.create(
            user=user,
            tribe_coin_account=coin_account,
            wallet=wallet,
            trbc_amount=trbc_amount,
            trbc_rate_usd=TRBC_WITHDRAWAL_VALUE_USD,
            usd_amount=usd_amount,
            usd_ngn_rate=usd_ngn_rate,
            wallet_amount=wallet_amount,
            wallet_currency="NGN",
            status=TribeCoinWithdrawal.STATUS_COMPLETED,
            reference=reference,
            metadata=withdrawal_metadata,
            completed_at=timezone.now(),
        )

        # --------------------------------------------------
        # DEDUCT THE SELECTED TRBC BALANCE
        # --------------------------------------------------

        setattr(
            coin_account,
            balance_field,
            available_balance - trbc_amount,
        )

        coin_account.lifetime_withdrawn += trbc_amount

        coin_account.save(
            update_fields=[
                balance_field,
                "lifetime_withdrawn",
                "updated_at",
            ]
        )

        # --------------------------------------------------
        # TRBC LEDGER
        # --------------------------------------------------

        TribeCoinTransaction.objects.create(
            account=coin_account,
            transaction_type=(
                TribeCoinTransaction.TYPE_WITHDRAWAL
            ),
            source=(
                TribeCoinTransaction.SOURCE_WITHDRAWAL
            ),
            balance_type=balance_type,
            direction=(
                TribeCoinTransaction.DIRECTION_DEBIT
            ),
            amount=trbc_amount,
            description=description,
            reference=f"{reference}_TRBC",
            source_type="tribe_coin_withdrawal",
            source_id=str(withdrawal.pk),
            metadata=withdrawal_metadata,
            completed_at=timezone.now(),
        )

        # --------------------------------------------------
        # CREDIT NGN WALLET
        # --------------------------------------------------

        wallet.available_balance += wallet_amount
        wallet.lifetime_earnings += wallet_amount

        wallet.save(
            update_fields=[
                "available_balance",
                "lifetime_earnings",
                "updated_at",
            ]
        )

        # --------------------------------------------------
        # NGN WALLET LEDGER
        # --------------------------------------------------

        WalletTransaction.objects.create(
            wallet=wallet,
            transaction_type="earning",
            direction="credit",
            status="completed",
            amount=wallet_amount,
            currency="NGN",
            description=description,
            reference=f"{reference}_WALLET",
            metadata={
                "tribe_coin_withdrawal_id": withdrawal.pk,
                "balance_type": balance_type,
                "trbc_amount": str(trbc_amount),
                "trbc_rate_usd": str(
                    TRBC_WITHDRAWAL_VALUE_USD
                ),
                "usd_amount": str(usd_amount),
                "usd_ngn_rate": str(usd_ngn_rate),
                "source": "tribe_coin",
            },
            completed_at=timezone.now(),
        )

        return withdrawal