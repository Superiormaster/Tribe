from decimal import Decimal
from datetime import timedelta
from uuid import uuid4

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from django.contrib.auth import get_user_model

from wallets.tribe_coins.models import (
    TribeCoinAccount,
    TribeCoinTransaction,
    CoinConversionRate,
)

from wallets.models import (
    Wallet,
    BankAccount,
    Revenue,
    WalletTransaction,
    Withdrawal,
    Payout,
    AudienceReward,
    MonetizationGoal,
)


User = get_user_model()


class Command(BaseCommand):
    help = "Seed monetization and Tribe Coin test data for a user."

    def add_arguments(self, parser):
        parser.add_argument(
            "--user-id",
            type=int,
            help="User ID to seed.",
        )

        parser.add_argument(
            "--email",
            type=str,
            help="User email to seed.",
        )

        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete existing test data before recreating it.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        user_id = options.get("user_id")
        email = options.get("email")
        reset = options.get("reset")

        if user_id:
            user = User.objects.filter(id=user_id).first()
        elif email:
            user = User.objects.filter(email=email).first()
        else:
            user = User.objects.order_by("id").first()

        if not user:
            self.stdout.write(
                self.style.ERROR(
                    "No user found. Use --user-id or --email."
                )
            )
            return

        self.stdout.write(
            f"Seeding monetization test data for user "
            f"{user.id} ({user})"
        )

        if reset:
            self.reset_test_data(user)

        now = timezone.now()

        # ---------------------------------------------------------
        # 1. COIN CONVERSION RATE
        # ---------------------------------------------------------

        # 1,000 TRC = ₦100
        # Therefore:
        # 10,000 TRC = ₦1,000
        # 25,000 TRC = ₦2,500
        # 50,000 TRC = ₦5,000

        CoinConversionRate.objects.filter(
            currency="NGN",
            is_active=True,
        ).update(
            is_active=False,
            effective_until=now,
        )

        CoinConversionRate.objects.create(
            currency="NGN",
            coins=Decimal("1000"),
            fiat_amount=Decimal("100"),
            is_active=True,
            effective_from=now,
        )

        # ---------------------------------------------------------
        # 2. TRIBE COIN ACCOUNT
        # ---------------------------------------------------------

        coin_account, _ = (
            TribeCoinAccount.objects.get_or_create(
                user=user,
            )
        )

        reward_balance = Decimal("25000")
        purchased_balance = Decimal("10000")
        earnings_balance = Decimal("30000")

        coin_account.reward_balance = reward_balance
        coin_account.purchased_balance = purchased_balance
        coin_account.earnings_balance = earnings_balance
        coin_account.lifetime_rewarded = Decimal("35000")
        coin_account.lifetime_purchased = Decimal("15000")
        coin_account.lifetime_spent = Decimal("5000")
        coin_account.lifetime_withdrawn = Decimal("5000")

        coin_account.save()

        # ---------------------------------------------------------
        # 3. TRIBE COIN LEDGER
        # ---------------------------------------------------------

        self.create_coin_transaction(
            account=coin_account,
            transaction_type=TribeCoinTransaction.TYPE_REWARD,
            source=TribeCoinTransaction.SOURCE_REWARD,
            balance_type=TribeCoinTransaction.BALANCE_REWARD,
            direction=TribeCoinTransaction.DIRECTION_CREDIT,
            amount=Decimal("10000"),
            description="Test creator reward",
            days_ago=10,
        )

        self.create_coin_transaction(
            account=coin_account,
            transaction_type=TribeCoinTransaction.TYPE_REWARD,
            source=TribeCoinTransaction.SOURCE_CHALLENGE,
            balance_type=TribeCoinTransaction.BALANCE_REWARD,
            direction=TribeCoinTransaction.DIRECTION_CREDIT,
            amount=Decimal("15000"),
            description="Test challenge reward",
            days_ago=7,
        )

        self.create_coin_transaction(
            account=coin_account,
            transaction_type=TribeCoinTransaction.TYPE_PURCHASE,
            source=TribeCoinTransaction.SOURCE_PURCHASE,
            balance_type=TribeCoinTransaction.BALANCE_PURCHASED,
            direction=TribeCoinTransaction.DIRECTION_CREDIT,
            amount=Decimal("10000"),
            description="Test purchased TRC",
            days_ago=5,
        )

        self.create_coin_transaction(
            account=coin_account,
            transaction_type=TribeCoinTransaction.TYPE_SPEND,
            source=TribeCoinTransaction.SOURCE_BOOST,
            balance_type=TribeCoinTransaction.BALANCE_PURCHASED,
            direction=TribeCoinTransaction.DIRECTION_DEBIT,
            amount=Decimal("5000"),
            description="Test post boost",
            days_ago=2,
        )

        # ---------------------------------------------------------
        # 4. FINANCIAL WALLET
        # ---------------------------------------------------------

        wallet, _ = Wallet.objects.get_or_create(
            user=user,
            defaults={
                "currency": "NGN",
            },
        )

        wallet.currency = "NGN"
        wallet.available_balance = Decimal("2000")
        wallet.pending_balance = Decimal("500")
        wallet.lifetime_earnings = Decimal("8500")
        wallet.lifetime_withdrawn = Decimal("6000")
        wallet.save()

        # ---------------------------------------------------------
        # 5. BANK ACCOUNT
        # ---------------------------------------------------------

        bank_account = (
            BankAccount.objects.filter(
                user=user,
                is_active=True,
            )
            .order_by("-is_default", "-created_at")
            .first()
        )

        if not bank_account:
            bank_account = BankAccount.objects.create(
                user=user,
                bank_name="Test Bank",
                account_name=str(user),
                account_number="0123456789",
                bank_code="000001",
                is_verified=True,
                is_default=True,
                is_active=True,
            )
        else:
            bank_account.is_verified = True
            bank_account.is_default = True
            bank_account.is_active = True
            bank_account.save()

        # ---------------------------------------------------------
        # 6. REVENUE
        # ---------------------------------------------------------

        revenue_data = [
            (
                "ads",
                Decimal("500"),
                "Test advertising revenue",
                1,
            ),
            (
                "tips",
                Decimal("750"),
                "Test creator tips",
                3,
            ),
            (
                "rewards",
                Decimal("1000"),
                "Test creator reward revenue",
                5,
            ),
            (
                "subscriptions",
                Decimal("1250"),
                "Test subscription revenue",
                8,
            ),
            (
                "content",
                Decimal("1500"),
                "Test content revenue",
                12,
            ),
            (
                "sponsorship",
                Decimal("2000"),
                "Test sponsorship revenue",
                20,
            ),
        ]

        revenues = []

        for source, amount, description, days_ago in revenue_data:
            revenue = Revenue.objects.create(
                user=user,
                source=source,
                status="confirmed",
                amount=amount,
                currency="NGN",
                content_type="post",
                content_id=str(1000 + days_ago),
                provider_reference=f"TEST-REV-{uuid4().hex[:12]}",
                metadata={
                    "test_data": True,
                    "description": description,
                },
                confirmed_at=now - timedelta(days=days_ago),
            )

            Revenue.objects.filter(
                id=revenue.id
            ).update(
                created_at=now - timedelta(days=days_ago),
            )

            revenues.append(revenue)

        # Pending revenue for testing pending balances.
        pending_revenue = Revenue.objects.create(
            user=user,
            source="ads",
            status="pending",
            amount=Decimal("500"),
            currency="NGN",
            content_type="post",
            content_id="1999",
            provider_reference=f"TEST-PENDING-{uuid4().hex[:12]}",
            metadata={
                "test_data": True,
            },
        )

        # ---------------------------------------------------------
        # 7. WALLET TRANSACTIONS
        # ---------------------------------------------------------

        for revenue in revenues:
            self.create_wallet_transaction(
                wallet=wallet,
                transaction_type="earning",
                direction="credit",
                status="completed",
                amount=revenue.amount,
                description=f"Revenue from {revenue.source}",
                revenue=revenue,
                days_ago=(
                    now - revenue.confirmed_at
                ).days,
            )

        self.create_wallet_transaction(
            wallet=wallet,
            transaction_type="earning",
            direction="credit",
            status="pending",
            amount=pending_revenue.amount,
            description="Pending advertising revenue",
            revenue=pending_revenue,
            days_ago=0,
        )

        # ---------------------------------------------------------
        # 8. AUDIENCE REWARDS
        # ---------------------------------------------------------

        AudienceReward.objects.create(
            user=user,
            name="Creator Engagement Reward",
            description="Test reward for audience engagement.",
            amount=Decimal("500"),
            currency="NGN",
            status="available",
            reference=f"TEST-REWARD-{uuid4().hex[:12]}",
            metadata={
                "test_data": True,
            },
            available_at=now,
        )

        AudienceReward.objects.create(
            user=user,
            name="Community Reward",
            description="Test pending audience reward.",
            amount=Decimal("250"),
            currency="NGN",
            status="pending",
            reference=f"TEST-REWARD-{uuid4().hex[:12]}",
            metadata={
                "test_data": True,
            },
        )

        # ---------------------------------------------------------
        # 9. MONETIZATION GOAL
        # ---------------------------------------------------------

        MonetizationGoal.objects.filter(
            user=user,
            is_active=True,
        ).update(
            is_active=False,
        )

        MonetizationGoal.objects.create(
            user=user,
            title="Test ₦10,000 Goal",
            target_amount=Decimal("10000"),
            current_amount=Decimal("8500"),
            currency="NGN",
            is_active=True,
        )

        # ---------------------------------------------------------
        # 10. WITHDRAWAL
        # ---------------------------------------------------------

        withdrawal = Withdrawal.objects.create(
            wallet=wallet,
            bank_account=bank_account,
            amount=Decimal("6000"),
            currency="NGN",
            status="completed",
            reference=f"TEST-WD-{uuid4().hex[:12]}",
            provider_reference=f"TEST-PAYOUT-{uuid4().hex[:12]}",
            requested_at=now - timedelta(days=15),
            processed_at=now - timedelta(days=14),
            completed_at=now - timedelta(days=14),
        )

        # ---------------------------------------------------------
        # 11. PAYOUT
        # ---------------------------------------------------------

        Payout.objects.create(
            wallet=wallet,
            withdrawal=withdrawal,
            amount=Decimal("6000"),
            currency="NGN",
            status="completed",
            provider="test_provider",
            provider_reference=withdrawal.provider_reference,
            provider_response={
                "test_data": True,
                "status": "success",
            },
            created_at=now - timedelta(days=14),
            processed_at=now - timedelta(days=14),
            completed_at=now - timedelta(days=14),
        )

        # ---------------------------------------------------------
        # 12. SUMMARY
        # ---------------------------------------------------------

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                "Monetization test data created successfully."
            )
        )

        self.stdout.write("")
        self.stdout.write(
            f"User: {user.id}"
        )

        self.stdout.write(
            f"Reward TRC: {coin_account.reward_balance}"
        )

        self.stdout.write(
            f"Purchased TRC: {coin_account.purchased_balance}"
        )

        self.stdout.write(
            f"Total TRC: {coin_account.total_balance}"
        )

        self.stdout.write(
            "Conversion rate: 1,000 TRC = ₦100"
        )

        self.stdout.write(
            "Reward balance value: ₦2,500"
        )

        self.stdout.write(
            f"Wallet available: ₦{wallet.available_balance}"
        )

        self.stdout.write(
            f"Wallet pending: ₦{wallet.pending_balance}"
        )

        self.stdout.write(
            f"Lifetime earnings: ₦{wallet.lifetime_earnings}"
        )

        self.stdout.write(
            f"Lifetime withdrawn: ₦{wallet.lifetime_withdrawn}"
        )

    def create_coin_transaction(
        self,
        account,
        transaction_type,
        source,
        balance_type,
        direction,
        amount,
        description,
        days_ago=0,
    ):
        created_at = timezone.now() - timedelta(
            days=days_ago
        )

        transaction = TribeCoinTransaction.objects.create(
            account=account,
            transaction_type=transaction_type,
            source=source,
            balance_type=balance_type,
            direction=direction,
            amount=amount,
            description=description,
            reference=f"TEST-COIN-{uuid4().hex[:12]}",
            source_type="test",
            source_id="test",
            metadata={
                "test_data": True,
            },
            completed_at=created_at,
        )

        TribeCoinTransaction.objects.filter(
            id=transaction.id
        ).update(
            created_at=created_at,
            updated_at=created_at,
        )

        return transaction

    def create_wallet_transaction(
        self,
        wallet,
        transaction_type,
        direction,
        status,
        amount,
        description,
        revenue=None,
        days_ago=0,
    ):
        created_at = timezone.now() - timedelta(
            days=days_ago
        )

        transaction = WalletTransaction.objects.create(
            wallet=wallet,
            transaction_type=transaction_type,
            direction=direction,
            status=status,
            amount=amount,
            currency="NGN",
            description=description,
            reference=f"TEST-WALLET-{uuid4().hex[:12]}",
            revenue=revenue,
            metadata={
                "test_data": True,
            },
            completed_at=(
                created_at
                if status == "completed"
                else None
            ),
        )

        WalletTransaction.objects.filter(
            id=transaction.id
        ).update(
            created_at=created_at,
            updated_at=created_at,
        )

        return transaction

    def reset_test_data(self, user):
        self.stdout.write(
            "Removing previous test monetization data..."
        )

        # Remove wallet transactions first.
        WalletTransaction.objects.filter(
            wallet__user=user,
            metadata__test_data=True,
        ).delete()

        # Remove withdrawals/payouts created by this command.
        Withdrawal.objects.filter(
            wallet__user=user,
            reference__startswith="TEST-WD-",
        ).delete()

        # Remove test revenues.
        Revenue.objects.filter(
            user=user,
            metadata__test_data=True,
        ).delete()

        # Remove test audience rewards.
        AudienceReward.objects.filter(
            user=user,
            metadata__test_data=True,
        ).delete()

        # Remove test goals.
        MonetizationGoal.objects.filter(
            user=user,
            title="Test ₦10,000 Goal",
        ).delete()

        # Remove test coin transactions.
        TribeCoinTransaction.objects.filter(
            account__user=user,
            metadata__test_data=True,
        ).delete()

        # Reset balances.
        coin_account = TribeCoinAccount.objects.filter(
            user=user
        ).first()

        if coin_account:
            coin_account.reward_balance = Decimal("0")
            coin_account.purchased_balance = Decimal("0")
            coin_account.lifetime_rewarded = Decimal("0")
            coin_account.lifetime_purchased = Decimal("0")
            coin_account.lifetime_spent = Decimal("0")
            coin_account.lifetime_withdrawn = Decimal("0")
            coin_account.save()

        wallet = Wallet.objects.filter(
            user=user
        ).first()

        if wallet:
            wallet.available_balance = Decimal("0")
            wallet.pending_balance = Decimal("0")
            wallet.lifetime_earnings = Decimal("0")
            wallet.lifetime_withdrawn = Decimal("0")
            wallet.save()

        self.stdout.write(
            self.style.WARNING(
                "Previous test balances and records reset."
            )
        )