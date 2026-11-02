# referrals/services/referral.py

import logging
import secrets
import string

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.core.exceptions import ValidationError

from referrals.models import Referral, ReferralCode


logger = logging.getLogger(__name__)

User = get_user_model()


REFERRAL_CODE_LENGTH = 10
REFERRAL_CODE_ALPHABET = string.ascii_uppercase + string.digits
REFERRAL_CODE_MAX_ATTEMPTS = 10


class ReferralService:
    """
    Handles referral-code generation and referral attribution.

    This service does not:
    - Qualify referrals.
    - Credit referral rewards.
    - Reverse rewards.
    """

    @staticmethod
    def _generate_code():
        """
        Generate a random referral code.

        Uniqueness is enforced by the database, not by randomness alone.
        """
        return "".join(
            secrets.choice(REFERRAL_CODE_ALPHABET)
            for _ in range(REFERRAL_CODE_LENGTH)
        )

    @classmethod
    def get_or_create_referral_code(cls, user):
        """
        Return the user's existing referral code or create one.

        Retries if another request generates the same code concurrently.
        """
        existing = ReferralCode.objects.filter(user=user).first()

        if existing:
            return existing

        for _ in range(REFERRAL_CODE_MAX_ATTEMPTS):
            try:
                with transaction.atomic():
                    # Handle concurrent requests for the same user.
                    existing = (
                        ReferralCode.objects.select_for_update()
                        .filter(user=user)
                        .first()
                    )

                    if existing:
                        return existing

                    return ReferralCode.objects.create(
                        user=user,
                        code=cls._generate_code(),
                    )

            except IntegrityError:
                # Another request may have created the code for this user,
                # or the generated code may already belong to another user.
                existing = ReferralCode.objects.filter(user=user).first()

                if existing:
                    return existing

        logger.error(
            "Could not generate a unique referral code for user_id=%s",
            user.pk,
        )

        raise ValidationError(
            "Unable to generate a referral code. Please try again."
        )

    @staticmethod
    def get_active_referral_code(code):
        """
        Retrieve an active referral code.

        Returns the ReferralCode instance or raises ValidationError.
        """
        if not isinstance(code, str):
            raise ValidationError("A valid referral code is required.")

        normalized_code = code.strip().upper()

        if not normalized_code:
            raise ValidationError("A valid referral code is required.")

        try:
            return ReferralCode.objects.select_related("user").get(
                code=normalized_code,
                is_active=True,
            )
        except ReferralCode.DoesNotExist:
            raise ValidationError("This referral code is invalid or inactive.")

    @classmethod
    @transaction.atomic
    def attribute_referral(cls, referred_user, code):
        """
        Attribute a newly registered user to a referrer.

        Args:
            referred_user: The newly registered user.
            code: The referral code submitted during registration.

        Returns:
            The existing or newly created Referral instance.

        Raises:
            ValidationError: If the code is invalid, the user refers
            themselves, or the user already has referral attribution.
        """
        referral_code = cls.get_active_referral_code(code)
        referrer = referral_code.user

        if referrer.pk == referred_user.pk:
            raise ValidationError("You cannot use your own referral code.")

        # Lock the referral-code row while updating its referral counter.
        referral_code = ReferralCode.objects.select_for_update().get(
            pk=referral_code.pk
        )

        # OneToOneField on Referral.referred_user should enforce this
        # invariant at the database level as well.
        existing_referral = Referral.objects.filter(
            referred_user=referred_user
        ).first()

        if existing_referral:
            if existing_referral.referrer_id == referrer.pk:
                # Makes repeated calls with the same attribution idempotent.
                return existing_referral

            raise ValidationError(
                "This account has already been attributed to another referrer."
            )

        try:
            referral = Referral.objects.create(
                referral_code=referral_code,
                referrer=referrer,
                referred_user=referred_user,
                status=Referral.STATUS_PENDING,
            )
        except IntegrityError:
            # A concurrent request may have attributed this user already.
            existing_referral = Referral.objects.filter(
                referred_user=referred_user
            ).first()

            if existing_referral:
                if existing_referral.referrer_id == referrer.pk:
                    return existing_referral

                raise ValidationError(
                    "This account has already been attributed to another referrer."
                )

            raise

        ReferralCode.objects.filter(pk=referral_code.pk).update(
            total_referrals=Referral.objects.filter(
                referral_code_id=referral_code.pk
            ).count()
        )

        logger.info(
            "Referral attributed: referrer_id=%s referred_user_id=%s referral_id=%s",
            referrer.pk,
            referred_user.pk,
            referral.pk,
        )

        return referral