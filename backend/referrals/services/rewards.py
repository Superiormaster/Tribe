# referrals/services/rewards.py

import logging
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone

from referrals.models import Referral, ReferralReward

from wallets.tribe_coins.services import TribeCoinService


logger = logging.getLogger(__name__)


# Initial reward: 20 TRBC for each qualified referral.
# Can be overridden in Django settings.py using REFERRAL_REWARD_AMOUNT.
DEFAULT_REFERRAL_REWARD_AMOUNT = Decimal("20.00000000")

REFERRAL_REWARD_AMOUNT = Decimal(
    str(
        getattr(
            settings,
            "REFERRAL_REWARD_AMOUNT",
            DEFAULT_REFERRAL_REWARD_AMOUNT,
        )
    )
)

REFERRAL_REWARD_SOURCE = "reward"
REFERRAL_REWARD_DESCRIPTION = "Qualified referral reward"


class ReferralRewardService:
    """
    Credits TRBC for qualified referrals.

    Rules:
    - Only qualified referrals can receive rewards.
    - Each referral can receive a reward only once.
    - Rewards are credited to the referrer's reward balance.
    - Purchased TRBC and earnings balances are not modified.
    - Wallet credits use TribeCoinService.credit_reward().
    """

    @staticmethod
    def _validate_reward_amount():
        if REFERRAL_REWARD_AMOUNT <= Decimal("0"):
            raise ValidationError(
                "The referral reward amount must be greater than zero."
            )

        return REFERRAL_REWARD_AMOUNT

    @classmethod
    @transaction.atomic
    def reward_qualified_referral(cls, referral_id):
        """
        Credit the referrer for a qualified referral.

        Args:
            referral_id: Primary key of the Referral record.

        Returns:
            ReferralReward instance.

        Raises:
            Referral.DoesNotExist: If the referral does not exist.
            ValidationError: If the referral is not eligible.
        """
        referral = (
            Referral.objects.select_for_update()
            .select_related(
                "referral_code",
                "referrer",
                "referred_user",
            )
            .get(pk=referral_id)
        )

        # Reject referrals that have not completed qualification.
        if referral.status not in (
            Referral.STATUS_QUALIFIED,
            Referral.STATUS_REWARDED,
        ):
            raise ValidationError(
                "Only qualified referrals can receive rewards."
            )

        if referral.fraud_flagged:
            raise ValidationError(
                "This referral is flagged for fraud and cannot be rewarded."
            )

        if referral.referrer_id == referral.referred_user_id:
            raise ValidationError(
                "Self-referrals cannot receive rewards."
            )
  
        if not referral.referred_user.email_verified:
            raise ValidationError(
                "The referred user's email must be verified."
            )
  
        if referral.referral_code.user_id != referral.referrer_id:
            raise ValidationError(
                "Referral attribution is inconsistent."
            )
  
        existing_reward = (
            ReferralReward.objects.select_for_update()
            .filter(referral=referral)
            .first()
        )
  
        if existing_reward and existing_reward.user_id != referral.referrer_id:
            raise ValidationError(
                "The referral reward belongs to an unexpected user."
            )
  
        reward_amount = cls._validate_reward_amount()

        # Stable reference ensures retries use the same ledger reference.
        transaction_reference = f"REFERRAL-{referral.pk}"

        # If a reward record already exists, never credit it a second time.
        existing_reward = (
            ReferralReward.objects.select_for_update()
            .filter(referral=referral)
            .first()
        )

        if existing_reward:
            if existing_reward.status == ReferralReward.STATUS_CREDITED:
                return existing_reward

            if existing_reward.status == ReferralReward.STATUS_REVERSED:
                raise ValidationError(
                    "This referral reward has been reversed and cannot be credited again."
                )

            # A pending reward may be retried safely using the same
            # transaction reference.
            if existing_reward.transaction_reference != transaction_reference:
                raise ValidationError(
                    "The referral reward transaction reference is inconsistent."
                )

            reward = existing_reward

        else:
            try:
                with transaction.atomic():
                    reward = ReferralReward.objects.create(
                        referral=referral,
                        user=referral.referrer,
                        amount=reward_amount,
                        balance_type="reward",
                        status=ReferralReward.STATUS_PENDING,
                        transaction_reference=transaction_reference,
                        metadata={
                            "referral_id": referral.pk,
                            "referrer_id": referral.referrer_id,
                            "referred_user_id": referral.referred_user_id,
                            "reward_currency": "TRBC",
                        },
                    )
    
            except IntegrityError:
                reward = (
                    ReferralReward.objects.select_for_update()
                    .filter(referral=referral)
                    .first()
                )
            
                if reward is None:
                    raise
            
                if reward.status == ReferralReward.STATUS_CREDITED:
                    return reward
            
                if reward.status == ReferralReward.STATUS_REVERSED:
                    raise ValidationError(
                        "This referral reward has been reversed "
                        "and cannot be credited again."
                    )
            
                if reward.transaction_reference != transaction_reference:
                    raise ValidationError(
                        "The referral reward transaction reference is inconsistent."
                    )

        # Use Tribe's existing wallet ledger service.
        # Its reference must be stable to make retries idempotent.
        wallet_transaction = TribeCoinService.credit_reward(
            user=referral.referrer,
            amount=reward.amount,
            source="reward",
            description=REFERRAL_REWARD_DESCRIPTION,
            reference=transaction_reference,
            source_type="referral",
            source_id=referral.pk,
            metadata={
                "referral_id": referral.pk,
                "referred_user_id": referral.referred_user_id,
                "reward_record_id": reward.pk,
            },
        )

        # Verify that an existing transaction with this reference
        # belongs to the expected user and represents the expected credit.
        if (
            wallet_transaction.account.user_id != referral.referrer_id
            or wallet_transaction.amount != reward.amount
            or wallet_transaction.balance_type != "reward"
            or wallet_transaction.direction != "credit"
        ):
            raise ValidationError(
                "The existing wallet transaction does not match this referral reward."
            )

        reward.status = ReferralReward.STATUS_CREDITED
        reward.credited_at = timezone.now()
        reward.save(
            update_fields=[
                "status",
                "credited_at",
                "updated_at",
            ]
        )

        # Mark the referral as rewarded after the wallet credit succeeds.
        referral.status = Referral.STATUS_REWARDED
        referral.rewarded_at = timezone.now()
        referral.save(
            update_fields=[
                "status",
                "rewarded_at",
                "updated_at",
            ]
        )

        logger.info(
            "Referral reward credited: referral_id=%s referrer_id=%s amount=%s transaction_reference=%s",
            referral.pk,
            referral.referrer_id,
            reward.amount,
            transaction_reference,
        )

        return reward

    @classmethod
    def reward_all_qualified_referrals(cls, limit=100):
        """
        Process a limited batch of qualified referrals.

        Suitable for a management command or background worker.

        Returns:
            A dictionary containing processing counts.
        """
        if limit < 1:
            raise ValidationError("The processing limit must be positive.")

        referral_ids = list(
            Referral.objects.filter(
                status=Referral.STATUS_QUALIFIED,
                fraud_flagged=False,
            )
            .order_by("qualified_at", "pk")
            .values_list("pk", flat=True)[:limit]
        )

        result = {
            "processed": 0,
            "credited": 0,
            "failed": 0,
        }

        for referral_id in referral_ids:
            result["processed"] += 1

            try:
                reward = cls.reward_qualified_referral(referral_id)

                if reward.status == ReferralReward.STATUS_CREDITED:
                    result["credited"] += 1

            except Exception:
                result["failed"] += 1

                logger.exception(
                    "Failed to process referral reward: referral_id=%s",
                    referral_id,
                )

        return result