# referrals/services/qualification.py

import logging

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from referrals.models import Referral, ReferralCode


logger = logging.getLogger(__name__)

User = get_user_model()


class ReferralQualificationService:
    """
    Determines whether a referral qualifies for a referral reward.

    Initial qualification requirements:
    - The referred user's email must be verified.
    - The referral must still be pending.
    - The referral must not be flagged for fraud.
    - The referral must not have been rejected.
    - The referrer and referred user must be different accounts.

    This service never credits TRBC.
    """

    @staticmethod
    def _email_is_verified(user):
        """
        Check whether the user's email is verified.

        Supports the email_verified field used by Tribe's custom User model.
        """
        return bool(getattr(user, "email_verified", False))

    @classmethod
    @transaction.atomic
    def qualify_referral(cls, referral_id):
        """
        Qualify a referral when its referred user meets the requirements.

        Args:
            referral_id: Primary key of the Referral record.

        Returns:
            The updated Referral instance.

        Raises:
            Referral.DoesNotExist: If the referral does not exist.
            ValidationError: If the referral cannot be qualified.
        """
        referral = (
            Referral.objects.select_for_update()
            .select_related("referral_code")
            .get(pk=referral_id)
        )

        # Do not qualify a referral that has already been rejected.
        if referral.status == Referral.STATUS_REJECTED:
            raise ValidationError(
                "A rejected referral cannot be qualified."
            )

        # A referral flagged for fraud must undergo review first.
        if referral.fraud_flagged:
            raise ValidationError(
                "This referral requires fraud review before qualification."
            )

        # Validate the referral's identity relationships.
        if referral.referrer_id == referral.referred_user_id:
            raise ValidationError(
                "Self-referrals cannot be qualified."
            )

        # Already qualified or rewarded referrals are idempotent:
        # return the existing record without changing its timestamps.
        if referral.status in (
            Referral.STATUS_QUALIFIED,
            Referral.STATUS_REWARDED,
        ):
            return referral

        referred_user = User.objects.get(
            pk=referral.referred_user_id
        )

        if not cls._email_is_verified(referred_user):
            raise ValidationError(
                "The referred user must verify their email before qualifying."
            )

        referral.status = Referral.STATUS_QUALIFIED
        referral.qualified_at = timezone.now()

        referral.save(
            update_fields=[
                "status",
                "qualified_at",
                "updated_at",
            ]
        )

        # Update the convenience counter from the source records.
        # This counts qualified and rewarded referrals exactly once.
        qualified_count = Referral.objects.filter(
            referral_code_id=referral.referral_code_id,
            status__in=[
                Referral.STATUS_QUALIFIED,
                Referral.STATUS_REWARDED,
            ],
        ).count()

        ReferralCode.objects.filter(
            pk=referral.referral_code_id
        ).update(
            qualified_referrals=qualified_count
        )

        logger.info(
            "Referral qualified: referral_id=%s referrer_id=%s referred_user_id=%s",
            referral.pk,
            referral.referrer_id,
            referral.referred_user_id,
        )

        return referral

    @classmethod
    def qualify_referrals_for_user(cls, user):
        """
        Attempt to qualify pending referrals attributed to a user.

        Intended to be called after email verification.

        Returns:
            A list of successfully qualified Referral instances.

        Referrals that fail qualification are skipped and logged.
        """
        referral_ids = list(
            Referral.objects.filter(
                referred_user=user,
                status=Referral.STATUS_PENDING,
            ).values_list("pk", flat=True)
        )

        qualified_referrals = []

        for referral_id in referral_ids:
            try:
                referral = cls.qualify_referral(referral_id)
                qualified_referrals.append(referral)

            except ValidationError as exc:
                logger.info(
                    "Referral not qualified: referral_id=%s reason=%s",
                    referral_id,
                    exc,
                )

        return qualified_referrals