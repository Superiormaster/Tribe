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

    help = "Seed monetization and Tribe Coin test data for all users."

    def add_arguments(self, parser):

        parser.add_argument(
            "--reset",
            action="store_true",
            help="Reset existing test data before recreating it.",
        )

        parser.add_argument(
            "--amount",
            type=int,
            default=25000,
            help="Reward TRBC balance for each user.",
        )

        parser.add_argument(
            "--purchased",
            type=int,
            default=10000,
            help="Purchased TRBC balance for each user.",
        )

        parser.add_argument(
            "--earnings",
            type=int,
            default=30000,
            help="Earnings TRBC balance for each user.",
        )

    def handle(self, *args, **options):

        reset = options["reset"]

        reward_balance = Decimal(str(options["amount"]))
        purchased_balance = Decimal(str(options["purchased"]))
        earnings_balance = Decimal(str(options["earnings"]))

        if min(
            reward_balance,
            purchased_balance,
            earnings_balance,
        ) < 0:
            self.stdout.write(
                self.style.ERROR("Balances cannot be negative.")
            )
            return

        users = User.objects.all().order_by("id")

        total_users = users.count()

        if total_users == 0:
            self.stdout.write(
                self.style.ERROR("No Tribe users found.")
            )
            return

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                f"Starting monetization test seeding for "
                f"{total_users} users."
            )
        )

        self.stdout.write(
            f"Reward TRBC per user: {reward_balance}"
        )

        self.stdout.write(
            f"Purchased TRBC per user: {purchased_balance}"
        )

        self.stdout.write(
            f"Earnings TRBC per user: {earnings_balance}"
        )

        if reset:
            self.stdout.write(
                self.style.WARNING(
                    "Reset mode enabled. Existing test data "
                    "will be removed."
                )
            )

        successful = 0
        failed = 0

        # -----------------------------------------------------
        # 1. GLOBAL COIN CONVERSION RATE
        # -----------------------------------------------------

        now = timezone.now()

        with transaction.atomic():

            CoinConversionRate.objects.filter(
                rate_type=CoinConversionRate.RATE_PURCHASE,
                currency="NGN",
                is_active=True,
            ).update(
                is_active=False,
                effective_until=now,
            )

            CoinConversionRate.objects.create(
                rate_type=CoinConversionRate.RATE_PURCHASE,
                currency="NGN",
                coins=Decimal("1000"),
                fiat_amount=Decimal("100"),
                is_active=True,
                effective_from=now,
            )

        # -----------------------------------------------------
        # 2. PROCESS EVERY USER
        # -----------------------------------------------------

        for index, user in enumerate(users.iterator(), start=1):

            try:

                with transaction.atomic():

                    if reset:
                        self.reset_test_data(user)

                    self.seed_user(
                        user=user,
                        reward_balance=reward_balance,
                        purchased_balance=purchased_balance,
                        earnings_balance=earnings_balance,
                    )

                successful += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"[{index}/{total_users}] "
                        f"Seeded user {user.id}: {user}"
                    )
                )

            except Exception as error:

                failed += 1

                self.stdout.write(
                    self.style.ERROR(
                        f"[{index}/{total_users}] "
                        f"Failed user {user.id}: {error}"
                    )
                )

        # -----------------------------------------------------
        # 3. FINAL SUMMARY
        # -----------------------------------------------------

        total_reward = reward_balance * successful
        total_purchased = purchased_balance * successful
        total_earnings = earnings_balance * successful

        self.stdout.write("")
        self.stdout.write("=" * 55)

        self.stdout.write(
            self.style.SUCCESS(
                "MONETIZATION TEST SEEDING COMPLETED"
            )
        )

        self.stdout.write("=" * 55)

        self.stdout.write(
            f"Total users: {total_users}"
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Successful: {successful}"
            )
        )

        self.stdout.write(
            self.style.ERROR(
                f"Failed: {failed}"
            )
        )

        self.stdout.write("")

        self.stdout.write(
            f"Total Reward TRBC: {total_reward}"
        )

        self.stdout.write(
            f"Total Purchased TRBC: {total_purchased}"
        )

        self.stdout.write(
            f"Total Earnings TRBC: {total_earnings}"
        )

        self.stdout.write(
            f"Total TRBC Distributed: "
            f"{total_reward + total_purchased + total_earnings}"
        )

        self.stdout.write("=" * 55)

    # =========================================================
    # SEED INDIVIDUAL USER
    # =========================================================

    def seed_user(
        self,
        user,
        reward_balance,
        purchased_balance,
        earnings_balance,
    ):

        now = timezone.now()

        # -----------------------------------------------------
        # 1. TRIBE COIN ACCOUNT
        # -----------------------------------------------------

        coin_account, _ = TribeCoinAccount.objects.get_or_create(
            user=user,
        )

        coin_account.reward_balance = reward_balance
        coin_account.purchased_balance = purchased_balance
        coin_account.earnings_balance = earnings_balance

        coin_account.lifetime_rewarded = Decimal("35000")
        coin_account.lifetime_purchased = Decimal("15000")
        coin_account.lifetime_earned = Decimal("30000")
        coin_account.lifetime_spent = Decimal("5000")
        coin_account.lifetime_withdrawn = Decimal("5000")

        coin_account.save()

        # -----------------------------------------------------
        # 2. TRIBE COIN LEDGER
        # -----------------------------------------------------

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
            amount=Decimal("15000"),
            description="Test purchased TRBC",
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

        self.create_coin_transaction(
            account=coin_account,
            transaction_type=TribeCoinTransaction.TYPE_EARNINGS,
            source=TribeCoinTransaction.SOURCE_EARNINGS,
            balance_type=TribeCoinTransaction.BALANCE_EARNINGS,
            direction=TribeCoinTransaction.DIRECTION_CREDIT,
            amount=earnings_balance,
            description="Test monetization earnings",
            days_ago=1,
        )

        # -----------------------------------------------------
        # 3. FINANCIAL WALLET
        # -----------------------------------------------------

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

        # -----------------------------------------------------
        # 4. BANK ACCOUNT
        # -----------------------------------------------------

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

        # -----------------------------------------------------
        # 5. REVENUE
        # -----------------------------------------------------

        revenue_data = [
            ("ads", Decimal("500"), "Test advertising revenue", 1),
            ("tips", Decimal("750"), "Test creator tips", 3),
            ("rewards", Decimal("1000"), "Test creator reward revenue", 5),
            ("subscriptions", Decimal("1250"), "Test subscription revenue", 8),
            ("content", Decimal("1500"), "Test content revenue", 12),
            ("sponsorship", Decimal("2000"), "Test sponsorship revenue", 20),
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
                id=revenue.id,
            ).update(
                created_at=now - timedelta(days=days_ago),
            )

            revenues.append(revenue)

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

        # -----------------------------------------------------
        # 6. WALLET TRANSACTIONS
        # -----------------------------------------------------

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
        )

        # -----------------------------------------------------
        # 7. AUDIENCE REWARDS
        # -----------------------------------------------------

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

        # -----------------------------------------------------
        # 8. MONETIZATION GOAL
        # -----------------------------------------------------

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

        # -----------------------------------------------------
        # 9. WITHDRAWAL
        # -----------------------------------------------------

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

        # -----------------------------------------------------
        # 10. PAYOUT
        # -----------------------------------------------------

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

    # =========================================================
    # CREATE TRIBE COIN TRANSACTION
    # =========================================================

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

        created_at = timezone.now() - timedelta(days=days_ago)

        coin_transaction = TribeCoinTransaction.objects.create(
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
            id=coin_transaction.id,
        ).update(
            created_at=created_at,
            updated_at=created_at,
        )

        return coin_transaction

    # =========================================================
    # CREATE WALLET TRANSACTION
    # =========================================================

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

        created_at = timezone.now() - timedelta(days=days_ago)

        wallet_transaction = WalletTransaction.objects.create(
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
            id=wallet_transaction.id,
        ).update(
            created_at=created_at,
            updated_at=created_at,
        )

        return wallet_transaction

    # =========================================================
    # RESET TEST DATA
    # =========================================================

    def reset_test_data(self, user):

        self.stdout.write(
            f"Resetting test data for user {user.id}..."
        )

        WalletTransaction.objects.filter(
            wallet__user=user,
            metadata__test_data=True,
        ).delete()

        Withdrawal.objects.filter(
            wallet__user=user,
            reference__startswith="TEST-WD-",
        ).delete()

        Revenue.objects.filter(
            user=user,
            metadata__test_data=True,
        ).delete()

        AudienceReward.objects.filter(
            user=user,
            metadata__test_data=True,
        ).delete()

        MonetizationGoal.objects.filter(
            user=user,
            title="Test ₦10,000 Goal",
        ).delete()

        TribeCoinTransaction.objects.filter(
            account__user=user,
            metadata__test_data=True,
        ).delete()

        coin_account = TribeCoinAccount.objects.filter(
            user=user,
        ).first()

        if coin_account:

            coin_account.reward_balance = Decimal("0")
            coin_account.purchased_balance = Decimal("0")
            coin_account.earnings_balance = Decimal("0")

            coin_account.lifetime_rewarded = Decimal("0")
            coin_account.lifetime_purchased = Decimal("0")
            coin_account.lifetime_earned = Decimal("0")
            coin_account.lifetime_spent = Decimal("0")
            coin_account.lifetime_withdrawn = Decimal("0")

            coin_account.save()

        wallet = Wallet.objects.filter(
            user=user,
        ).first()

        if wallet:

            wallet.available_balance = Decimal("0")
            wallet.pending_balance = Decimal("0")
            wallet.lifetime_earnings = Decimal("0")
            wallet.lifetime_withdrawn = Decimal("0")

            wallet.save()

        self.stdout.write(
            self.style.WARNING(
                f"Test data reset for user {user.id}."
            )
        )