from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import transaction

from .models import (
    TribeCoinAccount,
    TribeCoinGift,
    TribeCoinTransaction,
)


ZERO = Decimal("0.00000000")


class GiftError(Exception):
    pass


class GiftRecipientError(GiftError):
    pass


class GiftInsufficientCoinsError(GiftError):
    pass


class TribeCoinGiftService:

    @classmethod
    @transaction.atomic
    def send_gift(
        cls,
        *,
        sender,
        recipient,
        amount,
        reference,
        message="",
    ):
        amount = Decimal(str(amount))

        if amount <= ZERO:
            raise GiftError("Gift amount must be greater than zero.")

        if sender.pk == recipient.pk:
            raise GiftRecipientError("You cannot send a gift to yourself.")

        # Idempotency: a repeated reference must not transfer coins twice.
        existing = TribeCoinGift.objects.filter(
            reference=reference
        ).first()

        if existing:
            if (
                existing.sender_id != sender.pk
                or existing.recipient_id != recipient.pk
                or existing.amount != amount
            ):
                raise GiftError(
                    "This reference has already been used for another gift."
                )

            return existing

        # Ensure both accounts exist before locking them.
        TribeCoinAccount.objects.get_or_create(user=sender)
        TribeCoinAccount.objects.get_or_create(user=recipient)

        # Lock accounts in consistent primary-key order.
        account_ids = sorted([sender.pk, recipient.pk])

        accounts = {
            account.user_id: account
            for account in (
                TribeCoinAccount.objects
                .select_for_update()
                .filter(user_id__in=account_ids)
                .order_by("user_id")
            )
        }

        sender_account = accounts[sender.pk]
        recipient_account = accounts[recipient.pk]

        if sender_account.total_balance < amount:
            raise GiftInsufficientCoinsError(
                "You do not have enough TRBC to send this gift."
            )

        # Spend purchased coins first, then reward coins.
        purchased_used = min(
            sender_account.purchased_balance,
            amount,
        )
        reward_used = amount - purchased_used

        sender_account.purchased_balance -= purchased_used
        sender_account.reward_balance -= reward_used
        sender_account.lifetime_spent += amount

        # Gifts received are spendable but not withdrawable.
        recipient_account.purchased_balance += amount
        recipient_account.lifetime_purchased += amount

        sender_account.save(
            update_fields=[
                "purchased_balance",
                "reward_balance",
                "lifetime_spent",
                "updated_at",
            ]
        )

        recipient_account.save(
            update_fields=[
                "purchased_balance",
                "lifetime_purchased",
                "updated_at",
            ]
        )

        gift = TribeCoinGift.objects.create(
            sender=sender,
            recipient=recipient,
            amount=amount,
            message=message.strip(),
            reference=reference,
        )

        # Sender debit ledger entries.
        if purchased_used > ZERO:
            TribeCoinTransaction.objects.create(
                account=sender_account,
                transaction_type=TribeCoinTransaction.TYPE_SPEND,
                source=TribeCoinTransaction.SOURCE_GIFT,
                balance_type=TribeCoinTransaction.BALANCE_PURCHASED,
                direction=TribeCoinTransaction.DIRECTION_DEBIT,
                amount=purchased_used,
                description=f"TRBC gift sent to user {recipient.username}",
                reference=f"{reference}_SENDER_PURCHASED",
                source_type="gift",
                source_id=str(gift.pk),
                metadata={
                    "gift_id": gift.pk,
                    "recipient_id": recipient.pk,
                    "recipient_username": recipient.username,
                    "gift_reference": reference,
                    "total_gift_amount": str(amount),
                },
            )

        if reward_used > ZERO:
            TribeCoinTransaction.objects.create(
                account=sender_account,
                transaction_type=TribeCoinTransaction.TYPE_SPEND,
                source=TribeCoinTransaction.SOURCE_GIFT,
                balance_type=TribeCoinTransaction.BALANCE_REWARD,
                direction=TribeCoinTransaction.DIRECTION_DEBIT,
                amount=reward_used,
                description=f"TRBC gift sent to user {recipient.pk}",
                reference=f"{reference}_SENDER_REWARD",
                source_type="gift",
                source_id=str(gift.pk),
                metadata={
                    "gift_id": gift.pk,
                    "recipient_id": recipient.pk,
                    "gift_reference": reference,
                    "total_gift_amount": str(amount),
                },
            )

        # Recipient credit ledger entry.
        TribeCoinTransaction.objects.create(
            account=recipient_account,
            transaction_type=TribeCoinTransaction.TYPE_GIFT,
            source=TribeCoinTransaction.SOURCE_GIFT,
            balance_type=TribeCoinTransaction.BALANCE_PURCHASED,
            direction=TribeCoinTransaction.DIRECTION_CREDIT,
            amount=amount,
            description=f"TRBC gift received from user {sender.pk}",
            reference=f"{reference}_RECIPIENT",
            source_type="gift",
            source_id=str(gift.pk),
            metadata={
                "gift_id": gift.pk,
                "sender_id": sender.pk,
                "gift_reference": reference,
                "message": message.strip(),
            },
        )

        return gift