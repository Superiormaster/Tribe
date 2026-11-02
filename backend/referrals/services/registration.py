# referrals/services/registration.py

import logging

from django.core.exceptions import ValidationError
from django.db import transaction

from referrals.services.referral import ReferralService
from referrals.services.qualification import (
    ReferralQualificationService,
)
from referrals.services.rewards import ReferralRewardService
from referrals.services.fraud import ReferralFraudService


logger = logging.getLogger(__name__)


def validate_referral_code(code):
    """
    Validate a supplied referral code.

    Returns the normalized code, or None when no code was supplied.
    Raises ValidationError when a supplied code is invalid.
    """
    if code is None or not str(code).strip():
        return None

    normalized_code = str(code).strip().upper()

    ReferralService.get_active_referral_code(normalized_code)

    return normalized_code


@transaction.atomic
def attribute_new_user(user, referral_code):
    """
    Attribute a newly registered account to a referrer,
    then review the referral for suspicious registration volume.
    """
    if not referral_code:
        return None

    referral = ReferralService.attribute_referral(
        referred_user=user,
        code=referral_code,
    )

    try:
        ReferralFraudService.review_registration_volume(
            referral.pk
        )
    except Exception:
        # Do not fail an otherwise valid registration because
        # the fraud-review service encountered an error.
        logger.exception(
            "Referral fraud review failed: referral_id=%s",
            referral.pk,
        )

    return referral

def process_verified_user_referrals(user):
    """
    Qualify and reward pending referrals belonging to a verified user.

    Referral processing failures are logged instead of preventing
    an otherwise successful login or email verification.

    Reward processing is idempotent and can be retried.
    """
    try:
        qualified_referrals = (
            ReferralQualificationService.qualify_referrals_for_user(
                user
            )
        )

        for referral in qualified_referrals:
            try:
                ReferralRewardService.reward_qualified_referral(
                    referral.pk
                )
            except Exception:
                logger.exception(
                    "Referral reward processing failed: referral_id=%s",
                    referral.pk,
                )

    except Exception:
        logger.exception(
            "Referral qualification failed: user_id=%s",
            user.pk,
        )