from decimal import Decimal
from uuid import uuid4

from django.db import transaction
from django.db.models import F

from .models import (
    TribeCoinAccount,
    TribeCoinTransaction,
)


ZERO = Decimal("0.00000000")


class TribeCoinError(Exception):
    """Base exception for Tribe Coin operations."""


class InsufficientCoinsError(TribeCoinError):
    """Raised when a user does not have enough coins."""


class InvalidCoinAmountError(TribeCoinError):
    """Raised when an invalid coin amount is supplied."""


class TribeCoinService:
    """
    Central service for all Tribe Coin balance changes.

    Do not modify coin balances directly elsewhere in the application.
    All credits/debits should go through this service.
    """

    # ---------------------------------------------------------
    # ACCOUNT
    # ---------------------------------------------------------

    @staticmethod
    def get_or_create_account(user):
        account, _ = TribeCoinAccount.objects.get_or_create(
            user=user
        )
        return account

    # ---------------------------------------------------------
    # INTERNAL HELPERS
    # ---------------------------------------------------------

    @staticmethod
    def _validate_amount(amount):
        amount = Decimal(str(amount))

        if amount <= ZERO:
            raise InvalidCoinAmountError(
                "Coin amount must be greater than zero."
            )

        return amount

    @staticmethod
    def _generate_reference(prefix="TC"):
        return f"{prefix}_{uuid4().hex}"

    @classmethod
    @transaction.atomic
    def credit_reward(
        cls,
        user,
        amount,
        *,
        source="reward",
        description="Tribe reward",
        reference=None,
        source_type="",
        source_id="",
        metadata=None,
    ):
        """
        Credit earned Reward Coins.
        """

        amount = cls._validate_amount(amount)

        if reference is None:
            reference = cls._generate_reference("REWARD")

        existing = (
            TribeCoinTransaction.objects
            .select_for_update()
            .filter(reference=reference)
            .first()
        )
  
        if existing:
            if existing.account.user_id != user.pk:
                raise TribeCoinError(
                    "Transaction reference belongs to another user."
                )
  
            if (
                existing.transaction_type
                != TribeCoinTransaction.TYPE_REWARD
                or existing.balance_type
                != TribeCoinTransaction.BALANCE_REWARD
                or existing.direction
                != TribeCoinTransaction.DIRECTION_CREDIT
                or existing.amount != amount
                or existing.source != source
                or existing.source_type != source_type
                or existing.source_id != str(source_id)
            ):
                raise TribeCoinError(
                    "Transaction reference was already used "
                    "for a different reward."
                )
  
            return existing

        account = (
            TribeCoinAccount.objects
            .select_for_update()
            .get_or_create(user=user)[0]
        )

        account.reward_balance = F(
            "reward_balance"
        ) + amount

        account.lifetime_rewarded = F(
            "lifetime_rewarded"
        ) + amount

        account.save(
            update_fields=[
                "reward_balance",
                "lifetime_rewarded",
                "updated_at",
            ]
        )

        account.refresh_from_db()

        return TribeCoinTransaction.objects.create(
            account=account,
            transaction_type=(
                TribeCoinTransaction.TYPE_REWARD
            ),
            source=source,
            balance_type=(
                TribeCoinTransaction.BALANCE_REWARD
            ),
            direction=(
                TribeCoinTransaction.DIRECTION_CREDIT
            ),
            amount=amount,
            description=description,
            reference=reference,
            source_type=source_type,
            source_id=(
                str(source_id)
                if source_id
                else ""
            ),
            metadata=metadata or {},
        )

    # ---------------------------------------------------------
    # EARNINGS COINS
    # ---------------------------------------------------------

    @classmethod
    @transaction.atomic
    def credit_earnings(
        cls,
        user,
        amount,
        *,
        source,
        description="Tribe earnings",
        reference=None,
        source_type="",
        source_id="",
        metadata=None,
    ):
        """
        Credit Earnings TRBC from an approved earning activity.

        Examples:
            Eligible challenge winnings.
            Premium creator earnings.
            Other approved monetized activities.

        Only credit finalized, eligible earnings.
        """

        amount = cls._validate_amount(amount)

        if reference is None:
            reference = cls._generate_reference(
                "EARNINGS"
            )

        existing = TribeCoinTransaction.objects.filter(
            reference=reference
        ).first()

        if existing:
            if existing.account.user_id != user.pk:
                raise TribeCoinError(
                    "Transaction reference belongs to another user."
                )
        
            if (
                existing.transaction_type
                != TribeCoinTransaction.TYPE_EARNINGS
                or existing.balance_type
                != TribeCoinTransaction.BALANCE_EARNINGS
                or existing.direction
                != TribeCoinTransaction.DIRECTION_CREDIT
                or existing.amount != amount
                or existing.source != source
                or existing.source_type != source_type
                or existing.source_id != str(source_id)
            ):
                raise TribeCoinError(
                    "Transaction reference was already used "
                    "for a different earnings transaction."
                )
        
            return existing
  
        account = (
            TribeCoinAccount.objects
            .select_for_update()
            .get_or_create(user=user)[0]
        )

        account.earnings_balance += amount
        account.lifetime_earned += amount

        account.save(
            update_fields=[
                "earnings_balance",
                "lifetime_earned",
                "updated_at",
            ]
        )

        return TribeCoinTransaction.objects.create(
            account=account,
            transaction_type=(
                TribeCoinTransaction.TYPE_EARNINGS
            ),
            source=source,
            balance_type=(
                TribeCoinTransaction.BALANCE_EARNINGS
            ),
            direction=(
                TribeCoinTransaction.DIRECTION_CREDIT
            ),
            amount=amount,
            description=description,
            reference=reference,
            source_type=source_type,
            source_id=(
                str(source_id)
                if source_id
                else ""
            ),
            metadata=metadata or {},
        )

    # ---------------------------------------------------------
    # PURCHASED COINS
    # ---------------------------------------------------------

    @classmethod
    @transaction.atomic
    def credit_purchased(
        cls,
        user,
        amount,
        *,
        description="Purchased Tribe Coins",
        reference=None,
        source_type="",
        source_id="",
        metadata=None,
    ):
        """
        Credit coins purchased with real money.

        Purchased coins are spendable but NOT withdrawable.
        """

        amount = cls._validate_amount(amount)

        if reference is None:
            reference = cls._generate_reference(
                "PURCHASE"
            )

        existing = TribeCoinTransaction.objects.filter(
            reference=reference
        ).first()

        if existing:
            return existing

        account = (
            TribeCoinAccount.objects
            .select_for_update()
            .get_or_create(user=user)[0]
        )

        account.purchased_balance = F(
            "purchased_balance"
        ) + amount

        account.lifetime_purchased = F(
            "lifetime_purchased"
        ) + amount

        account.save(
            update_fields=[
                "purchased_balance",
                "lifetime_purchased",
                "updated_at",
            ]
        )

        account.refresh_from_db()

        return TribeCoinTransaction.objects.create(
            account=account,
            transaction_type=(
                TribeCoinTransaction.TYPE_PURCHASE
            ),
            source=(
                TribeCoinTransaction.SOURCE_PURCHASE
            ),
            balance_type=(
                TribeCoinTransaction.BALANCE_PURCHASED
            ),
            direction=(
                TribeCoinTransaction.DIRECTION_CREDIT
            ),
            amount=amount,
            description=description,
            reference=reference,
            source_type=source_type,
            source_id=(
                str(source_id)
                if source_id
                else ""
            ),
            metadata=metadata or {},
        )

    # ---------------------------------------------------------
    # SPENDING
    # ---------------------------------------------------------

    @classmethod
    @transaction.atomic
    def spend(
        cls,
        user,
        amount,
        *,
        source,
        source_type,
        source_id,
        description="Tribe Coin spend",
        reference=None,
        metadata=None,
    ):
        """
        Spend Tribe Coins.

        Purchased coins are spent first.

        If purchased coins are insufficient,
        Reward Coins cover the remaining amount.

        Returns:
            list[TribeCoinTransaction]

        A spend creates:

            1 transaction
                if only one balance type is used

            2 transactions
                if both balance types are used
        """

        amount = cls._validate_amount(amount)

        if reference is None:
            reference = cls._generate_reference(
                "SPEND"
            )

        metadata = metadata or {}

        account = (
            TribeCoinAccount.objects
            .select_for_update()
            .filter(user=user)
            .first()
        )

        if account is None:
            raise TribeCoinError(
                "Tribe Coin account does not exist."
            )

        expected_references = {
            f"{reference}_PURCHASED",
            f"{reference}_REWARD",
            f"{reference}_EARNINGS",
        }

        existing_transactions = list(
            TribeCoinTransaction.objects
            .select_for_update()
            .filter(reference__in=expected_references)
            .order_by("id")
        )

        if existing_transactions:
            # A previous spend may be retried only when the
            # existing ledger entries exactly match the operation.
            if any(
                tx.account_id != account.id
                or tx.transaction_type
                != TribeCoinTransaction.TYPE_SPEND
                or tx.direction
                != TribeCoinTransaction.DIRECTION_DEBIT
                or tx.source != source
                or tx.source_type != source_type
                or tx.source_id != str(source_id)
                for tx in existing_transactions
            ):
                raise TribeCoinError(
                    "Transaction reference conflicts with an existing spend."
                )

            existing_total = sum(
                (
                    tx.amount
                    for tx in existing_transactions
                ),
                ZERO,
            )

            if existing_total != amount:
                raise TribeCoinError(
                    "Transaction reference was already used "
                    "for a different amount."
                )

            existing_balance_types = {
                tx.balance_type
                for tx in existing_transactions
            }

            if len(existing_balance_types) != len(
                existing_transactions
            ):
                raise TribeCoinError(
                    "Duplicate balance-type transactions detected."
                )

            return existing_transactions

        total_balance = (
            account.purchased_balance
            + account.reward_balance
            + account.earnings_balance
        )

        if total_balance < amount:
            raise InsufficientCoinsError(
                "Insufficient Tribe Coins."
            )

        # Spending priority:
        # 1. Purchased TRBC
        # 2. Reward TRBC
        # 3. Earnings TRBC

        purchased_used = min(
            account.purchased_balance,
            amount,
        )

        remaining = amount - purchased_used

        reward_used = min(
            account.reward_balance,
            remaining,
        )

        remaining -= reward_used

        earnings_used = min(
            account.earnings_balance,
            remaining,
        )

        account.purchased_balance -= purchased_used
        account.reward_balance -= reward_used
        account.earnings_balance -= earnings_used

        account.lifetime_spent += amount

        account.save(
            update_fields=[
                "purchased_balance",
                "reward_balance",
                "earnings_balance",
                "lifetime_spent",
                "updated_at",
            ]
        )

        transactions = []

        if purchased_used > ZERO:

            purchased_transaction = (
                TribeCoinTransaction.objects.create(
                    account=account,
                    transaction_type=(
                        TribeCoinTransaction.TYPE_SPEND
                    ),
                    source=source,
                    balance_type=(
                        TribeCoinTransaction.BALANCE_PURCHASED
                    ),
                    direction=(
                        TribeCoinTransaction.DIRECTION_DEBIT
                    ),
                    amount=purchased_used,
                    description=description,
                    reference=(
                        f"{reference}_PURCHASED"
                    ),
                    source_type=source_type,
                    source_id=str(source_id),
                    metadata={
                        **metadata,
                        "spend_reference": reference,
                        "total_spent": str(amount),
                    },
                )
            )

            transactions.append(
                purchased_transaction
            )

        if reward_used > ZERO:

            reward_transaction = (
                TribeCoinTransaction.objects.create(
                    account=account,
                    transaction_type=(
                        TribeCoinTransaction.TYPE_SPEND
                    ),
                    source=source,
                    balance_type=(
                        TribeCoinTransaction.BALANCE_REWARD
                    ),
                    direction=(
                        TribeCoinTransaction.DIRECTION_DEBIT
                    ),
                    amount=reward_used,
                    description=description,
                    reference=(
                        f"{reference}_REWARD"
                    ),
                    source_type=source_type,
                    source_id=str(source_id),
                    metadata={
                        **metadata,
                        "spend_reference": reference,
                        "total_spent": str(amount),
                    },
                )
            )

            transactions.append(
                reward_transaction
            )
  
        if earnings_used > ZERO:

            earnings_transaction = (
                TribeCoinTransaction.objects.create(
                    account=account,
                    transaction_type=(
                        TribeCoinTransaction.TYPE_SPEND
                    ),
                    source=source,
                    balance_type=(
                        TribeCoinTransaction.BALANCE_EARNINGS
                    ),
                    direction=(
                        TribeCoinTransaction.DIRECTION_DEBIT
                    ),
                    amount=earnings_used,
                    description=description,
                    reference=(
                        f"{reference}_EARNINGS"
                    ),
                    source_type=source_type,
                    source_id=str(source_id),
                    metadata={
                        **metadata,
                        "spend_reference": reference,
                        "total_spent": str(amount),
                    },
                )
            )

            transactions.append(
                earnings_transaction
            )

        return transactions

    # ---------------------------------------------------------
    # REFUND
    # ---------------------------------------------------------

    @classmethod
    @transaction.atomic
    def refund(
        cls,
        user,
        amount,
        *,
        spend_reference,
        reference=None,
        source=None,
        source_type="refund",
        source_id="",
        description="Tribe Coin refund",
        metadata=None,
    ):
        """
        Refund a previous Tribe Coin spend.
    
        The refund restores the coins according to the balance types
        used by the original spend.
    
        Example:
    
            Original spend:
                300 purchased
                200 reward
    
            Refund:
                500
    
            Restored:
                300 purchased
                200 reward
    
        A refund cannot exceed the amount of the original spend.
    
        `lifetime_spent` is intentionally NOT reduced because it represents
        gross historical spending.
        """
    
        amount = cls._validate_amount(amount)
    
        if not spend_reference:
            raise ValueError(
                "spend_reference is required for a refund."
            )
    
        if reference is None:
            reference = cls._generate_reference("REFUND")
    
        metadata = metadata or {}
    
        if source is None:
            source = TribeCoinTransaction.SOURCE_OTHER
    
        account = (
            TribeCoinAccount.objects
            .select_for_update()
            .get(user=user)
        )
    
        spend_transactions = list(
            TribeCoinTransaction.objects
            .select_for_update()
            .filter(
                account=account,
                transaction_type=(
                    TribeCoinTransaction.TYPE_SPEND
                ),
                reference__in=[
                    f"{spend_reference}_PURCHASED",
                    f"{spend_reference}_REWARD",
                    f"{spend_reference}_EARNINGS",
                ],
            )
            .order_by("id")
        )
    
        if not spend_transactions:
            raise TribeCoinError(
                "Original Tribe Coin spend could not be found."
            )
    
        original_spent = sum(
            (
                transaction_record.amount
                for transaction_record in spend_transactions
            ),
            ZERO,
        )
    
        previous_refunds = (
            TribeCoinTransaction.objects
            .filter(
                account=account,
                transaction_type=(
                    TribeCoinTransaction.TYPE_REFUND
                ),
                source_type="refund",
                metadata__spend_reference=spend_reference,
            )
        )
    
        already_refunded = sum(
            (
                transaction_record.amount
                for transaction_record
                in previous_refunds
            ),
            ZERO,
        )
    
        remaining_refundable = (
            original_spent - already_refunded
        )
    
        if remaining_refundable <= ZERO:
            raise InvalidCoinAmountError(
                "This Tribe Coin spend has already been fully refunded."
            )
    
        if amount > remaining_refundable:
            raise InvalidCoinAmountError(
                f"Refund cannot exceed the remaining "
                f"refundable amount of {remaining_refundable} TRBC."
            )
  
        remaining = amount
    
        purchased_refund = ZERO
        reward_refund = ZERO
        earnings_refund = ZERO
    
        for spend_transaction in spend_transactions:
    
            if remaining <= ZERO:
                break
    
            balance_type = (
                spend_transaction.balance_type
            )
    
            # Amount already refunded against this balance type.
            refunded_for_transaction = sum(
                (
                    refund.amount
                    for refund in previous_refunds
                    if (
                        refund.balance_type
                        == balance_type
                    )
                    and (
                        refund.metadata.get(
                            "original_spend_reference"
                        )
                        == spend_transaction.reference
                    )
                ),
                ZERO,
            )
    
            refundable_for_transaction = (
                spend_transaction.amount
                - refunded_for_transaction
            )
    
            if refundable_for_transaction <= ZERO:
                continue
    
            refund_amount = min(
                refundable_for_transaction,
                remaining,
            )
    
            if balance_type == (
                TribeCoinTransaction.BALANCE_PURCHASED
            ):
                purchased_refund += refund_amount
    
            elif balance_type == (
                TribeCoinTransaction.BALANCE_REWARD
            ):
                reward_refund += refund_amount
    
            elif balance_type == (
                TribeCoinTransaction.BALANCE_EARNINGS
            ):
                earnings_refund += refund_amount
    
            remaining -= refund_amount
    
        if remaining > ZERO:
            raise TribeCoinError(
                "Unable to determine the refund balance allocation."
            )
    
        # ---------------------------------------------------------
        # Restore balances
        # ---------------------------------------------------------
    
        account.purchased_balance += purchased_refund
        account.reward_balance += reward_refund
        account.earnings_balance += earnings_refund
    
        account.save(
            update_fields=[
                "purchased_balance",
                "reward_balance",
                "earnings_balance",
                "updated_at",
            ]
        )
    
        # ---------------------------------------------------------
        # Create refund ledger transactions
        # ---------------------------------------------------------
    
        refund_transactions = []
    
        if purchased_refund > ZERO:
    
            transaction_record = (
                TribeCoinTransaction.objects.create(
                    account=account,
                    transaction_type=(
                        TribeCoinTransaction.TYPE_REFUND
                    ),
                    source=source,
                    balance_type=(
                        TribeCoinTransaction.BALANCE_PURCHASED
                    ),
                    direction=(
                        TribeCoinTransaction.DIRECTION_CREDIT
                    ),
                    amount=purchased_refund,
                    description=description,
                    reference=(
                        f"{reference}_PURCHASED"
                    ),
                    source_type=source_type,
                    source_id=(
                        str(source_id)
                        if source_id
                        else ""
                    ),
                    metadata={
                        **metadata,
                        "refund_reference": reference,
                        "spend_reference": spend_reference,
                        "original_spend_reference": (
                            f"{spend_reference}_PURCHASED"
                        ),
                        "total_refunded": str(amount),
                    },
                )
            )
    
            refund_transactions.append(
                transaction_record
            )
    
        if reward_refund > ZERO:
    
            transaction_record = (
                TribeCoinTransaction.objects.create(
                    account=account,
                    transaction_type=(
                        TribeCoinTransaction.TYPE_REFUND
                    ),
                    source=source,
                    balance_type=(
                        TribeCoinTransaction.BALANCE_REWARD
                    ),
                    direction=(
                        TribeCoinTransaction.DIRECTION_CREDIT
                    ),
                    amount=reward_refund,
                    description=description,
                    reference=(
                        f"{reference}_REWARD"
                    ),
                    source_type=source_type,
                    source_id=(
                        str(source_id)
                        if source_id
                        else ""
                    ),
                    metadata={
                        **metadata,
                        "refund_reference": reference,
                        "spend_reference": spend_reference,
                        "original_spend_reference": (
                            f"{spend_reference}_REWARD"
                        ),
                        "total_refunded": str(amount),
                    },
                )
            )
    
            refund_transactions.append(
                transaction_record
            )
    
        if earnings_refund > ZERO:

            transaction_record = (
                TribeCoinTransaction.objects.create(
                    account=account,
                    transaction_type=(
                        TribeCoinTransaction.TYPE_REFUND
                    ),
                    source=source,
                    balance_type=(
                        TribeCoinTransaction.BALANCE_EARNINGS
                    ),
                    direction=(
                        TribeCoinTransaction.DIRECTION_CREDIT
                    ),
                    amount=earnings_refund,
                    description=description,
                    reference=(
                        f"{reference}_EARNINGS"
                    ),
                    source_type=source_type,
                    source_id=(
                        str(source_id)
                        if source_id
                        else ""
                    ),
                    metadata={
                        **metadata,
                        "refund_reference": reference,
                        "spend_reference": spend_reference,
                        "original_spend_reference": (
                            f"{spend_reference}_EARNINGS"
                        ),
                        "total_refunded": str(amount),
                    },
                )
            )

            refund_transactions.append(
                transaction_record
            )
    
        return refund_transactions

    # ---------------------------------------------------------
    # ADMIN ADJUSTMENT
    # ---------------------------------------------------------

    @classmethod
    @transaction.atomic
    def admin_adjust(
        cls,
        user,
        amount,
        *,
        balance_type,
        description,
        reference=None,
        metadata=None,
    ):
        """
        Controlled manual adjustment.

        Positive amount = credit.
        Negative amount = debit.
        """

        amount = Decimal(str(amount))

        if amount == ZERO:
            raise InvalidCoinAmountError(
                "Adjustment cannot be zero."
            )

        if reference is None:
            reference = cls._generate_reference(
                "ADMIN"
            )

        existing = TribeCoinTransaction.objects.filter(
            reference=reference
        ).first()

        if existing:
            return existing

        account = (
            TribeCoinAccount.objects
            .select_for_update()
            .get(user=user)
        )

        if balance_type == (
            TribeCoinTransaction.BALANCE_REWARD
        ):
            current_balance = account.reward_balance

        elif balance_type == (
            TribeCoinTransaction.BALANCE_PURCHASED
        ):
            current_balance = account.purchased_balance

        elif balance_type == (
            TribeCoinTransaction.BALANCE_EARNINGS
        ):
            current_balance = account.earnings_balance

        else:
            raise ValueError(
                "Invalid Tribe Coin balance type."
            )

        new_balance = current_balance + amount

        if new_balance < ZERO:
            raise InsufficientCoinsError(
                "Adjustment would create a negative balance."
            )

        if balance_type == (
            TribeCoinTransaction.BALANCE_REWARD
        ):
            account.reward_balance = new_balance

        elif balance_type == (
            TribeCoinTransaction.BALANCE_PURCHASED
        ):
            account.purchased_balance = new_balance

        elif balance_type == (
            TribeCoinTransaction.BALANCE_EARNINGS
        ):
            account.earnings_balance = new_balance

        account.save(
            update_fields=[
                "reward_balance",
                "purchased_balance",
                "earnings_balance",
                "updated_at",
            ]
        )

        return TribeCoinTransaction.objects.create(
            account=account,
            transaction_type=(
                TribeCoinTransaction.TYPE_ADMIN_ADJUSTMENT
            ),
            source=(
                TribeCoinTransaction.SOURCE_ADMIN
            ),
            balance_type=balance_type,
            direction=(
                TribeCoinTransaction.DIRECTION_CREDIT
                if amount > ZERO
                else TribeCoinTransaction.DIRECTION_DEBIT
            ),
            amount=abs(amount),
            description=description,
            reference=reference,
            metadata=metadata or {},
        )