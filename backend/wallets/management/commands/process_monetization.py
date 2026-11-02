import logging

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from wallets.constants import MONETIZATION_MIN_REPUTATION_TO_ACTIVATE
from wallets.models import CreatorMonetizationProfile
from wallets.services.monetization_eligibility import (
    get_monetization_eligibility,
)


logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Activate approved monetization applicants who satisfy "
        "all activation requirements. Never automatically approve "
        "applications or deactivate existing monetized creators."
    )

    def handle(self, *args, **options):
        User = get_user_model()

        checked = 0
        activated = 0
        already_active = 0
        suspended = 0
        pending_review = 0
        not_approved = 0
        ineligible = 0
        skipped = 0
        errors = 0

        self.stdout.write(
            self.style.NOTICE(
                "Starting monetization activation processing..."
            )
        )

        # Only inspect users who have a monetization profile.
        # Activation is never initiated just because a user
        # happens to meet the ordinary eligibility requirements.
        profiles = (
            CreatorMonetizationProfile.objects
            .select_related("user")
            .filter(
                status__in=[
                    "approved",
                    "pending_review",
                    "active",
                    "suspended",
                ]
            )
            .order_by("user_id")
        )

        for profile_snapshot in profiles.iterator(chunk_size=500):
            user_id = profile_snapshot.user_id
            checked += 1

            try:
                with transaction.atomic():
                    profile = (
                        CreatorMonetizationProfile.objects
                        .select_for_update()
                        .select_related("user")
                        .filter(user_id=user_id)
                        .first()
                    )

                    if profile is None:
                        skipped += 1
                        continue

                    # Manual suspension always takes priority.
                    if profile.status == "suspended":
                        suspended += 1
                        continue

                    # Never reset or deactivate an active creator.
                    if profile.status == "active":
                        already_active += 1
                        continue

                    # The cron must not approve applications.
                    if profile.status == "pending_review":
                        pending_review += 1
                        continue

                    # Only an explicitly approved application
                    # can proceed to activation.
                    if profile.status != "approved":
                        not_approved += 1
                        continue

                    user = profile.user

                    # Never activate a disabled/deactivated account.
                    if (
                        not user.is_active
                        or getattr(user, "is_deactivated", False)
                    ):
                        ineligible += 1
                        continue

                    # Recalculate the current activation requirements.
                    eligibility = get_monetization_eligibility(user)

                    reputation = eligibility.get("reputation", {})

                    reputation_score = max(
                        int(
                            getattr(user, "reputation_score", 0)
                            or 0
                        ),
                        0,
                    )

                    # Activation requires 5,000 general RP.
                    # Challenge ratings and TRBC are not included.
                    if (
                        reputation_score
                        < MONETIZATION_MIN_REPUTATION_TO_ACTIVATE
                    ):
                        ineligible += 1

                        logger.info(
                            "Monetization activation blocked: "
                            "user_id=%s reputation=%s required=%s",
                            user_id,
                            reputation_score,
                            MONETIZATION_MIN_REPUTATION_TO_ACTIVATE,
                        )
                        continue

                    # All non-RP activation criteria must also pass.
                    # The eligibility service's isEligible value
                    # must represent those base criteria.
                    if not eligibility.get("isEligible", False):
                        ineligible += 1
                        continue

                    now = timezone.now()

                    profile.status = "active"

                    if profile.eligible_at is None:
                        profile.eligible_at = now

                    if profile.activated_at is None:
                        profile.activated_at = now

                    profile.save(
                        update_fields=[
                            "status",
                            "eligible_at",
                            "activated_at",
                            "updated_at",
                        ]
                    )

                    activated += 1

                    logger.info(
                        "Approved monetization applicant activated: "
                        "user_id=%s reputation=%s",
                        user_id,
                        reputation_score,
                    )

            except Exception:
                errors += 1

                logger.exception(
                    "Monetization processing failed for user_id=%s",
                    user_id,
                )

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                "Monetization activation processing completed."
            )
        )

        self.stdout.write(f"Profiles checked: {checked}")
        self.stdout.write(f"Newly activated: {activated}")
        self.stdout.write(f"Already active: {already_active}")
        self.stdout.write(f"Suspended: {suspended}")
        self.stdout.write(f"Pending review: {pending_review}")
        self.stdout.write(f"Not approved: {not_approved}")
        self.stdout.write(f"Activation requirements not met: {ineligible}")
        self.stdout.write(f"Skipped: {skipped}")
        self.stdout.write(f"Errors: {errors}")