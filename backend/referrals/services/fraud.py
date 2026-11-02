# referrals/services/fraud.py

import logging
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from referrals.models import Referral


logger = logging.getLogger(__name__)


# Initial operational thresholds. Adjust using real data.
MAX_REFERRALS_PER_HOUR = 10


class ReferralFraudService:

    @classmethod
    @transaction.atomic
    def review_registration_volume(cls, referral_id):
        referral = (
            Referral.objects.select_for_update()
            .select_related("referrer")
            .get(pk=referral_id)
        )

        if referral.fraud_flagged:
            return referral

        since = timezone.now() - timedelta(hours=1)

        recent_referrals = Referral.objects.filter(
            referrer_id=referral.referrer_id,
            created_at__gte=since,
        ).count()

        if recent_referrals > MAX_REFERRALS_PER_HOUR:
            referral.fraud_flagged = True
            referral.fraud_reason = (
                "Unusually high referral registration volume."
            )

            referral.save(
                update_fields=[
                    "fraud_flagged",
                    "fraud_reason",
                    "updated_at",
                ]
            )

            logger.warning(
                "Referral flagged for review: "
                "referral_id=%s referrer_id=%s "
                "recent_referrals=%s",
                referral.pk,
                referral.referrer_id,
                recent_referrals,
            )

        return referral