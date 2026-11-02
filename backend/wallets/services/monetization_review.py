# wallets/services/monetization_review.py

import logging

from django.db import transaction
from django.utils import timezone

from wallets.models import CreatorMonetizationProfile
from wallets.services.monetization_eligibility import (
    get_monetization_eligibility,
)
from wallets.services.monetization_risk import (
    assess_monetization_risk,
)


logger = logging.getLogger(__name__)


@transaction.atomic
def review_monetization_application(user, profile=None):
    """
    Automatically approve applications that pass the available
    eligibility and account-safety checks.

    Human review is reserved for cases that cannot safely be
    decided automatically.

    Approval never activates monetization. The activation
    management command remains responsible for activation.
    """

    if profile is None:
        profile = (
            CreatorMonetizationProfile.objects
            .filter(user=user)
            .first()
        )

        if profile is None:
            return {
                "success": False,
                "status": "not_eligible",
                "decision": "not_reviewed",
                "message": "No monetization application was found.",
            }

    # Lock the profile before making a decision.
    profile = (
        CreatorMonetizationProfile.objects
        .select_for_update()
        .get(pk=profile.pk)
    )

    # Never override an existing suspension.
    if profile.status == "suspended":
        return {
            "success": False,
            "status": "suspended",
            "decision": "blocked",
            "message": "Monetization access is suspended.",
        }

    # Idempotency: repeated calls must not reprocess completed states.
    if profile.status == "active":
        return {
            "success": True,
            "status": "active",
            "decision": "already_active",
            "message": "Monetization is already active.",
        }

    if profile.status == "approved":
        return {
            "success": True,
            "status": "approved",
            "decision": "already_approved",
            "message": "The application has already been approved.",
        }

    if profile.status != "pending_review":
        return {
            "success": False,
            "status": profile.status,
            "decision": "not_pending",
            "message": "The application is not awaiting review.",
        }

    # Check account-level risk signals first.
    risk = assess_monetization_risk(
        user=user,
        profile=profile,
    )

    if risk["decision"] == "blocked":
        profile.review_note = (
            "Automated review blocked: "
            + ", ".join(risk["reasons"])
        )
        profile.save(update_fields=["review_note"])

        logger.warning(
            "Monetization application blocked: user_id=%s reasons=%s",
            user.pk,
            risk["reasons"],
        )

        return {
            "success": False,
            "status": profile.status,
            "decision": "blocked",
            "message": (
                "The account does not pass the required account-safety "
                "checks. Monetization approval was not granted."
            ),
            "risk": risk,
        }

    if risk["decision"] == "review":
        profile.review_note = (
            "Automated review could not approve this application: "
            + ", ".join(risk["reasons"])
        )
        profile.save(update_fields=["review_note"])

        return {
            "success": True,
            "status": profile.status,
            "decision": "pending_human_review",
            "message": (
                "The application requires further review."
            ),
            "risk": risk,
        }

    # Recalculate current eligibility. Do not rely only on the
    # eligibility result from when the application was submitted.
    eligibility = get_monetization_eligibility(user)

    if not eligibility.get("canApply", False):
        profile.status = "not_eligible"
        profile.reviewed_at = timezone.now()
        profile.review_note = (
            "Automated review: application requirements "
            "were not met at review time."
        )

        profile.save(
            update_fields=[
                "status",
                "reviewed_at",
                "review_note",
            ]
        )

        return {
            "success": False,
            "status": "not_eligible",
            "decision": "requirements_not_met",
            "message": (
                "The application requirements are no longer satisfied."
            ),
            "criteria": eligibility.get("criteria", {}),
            "progress": eligibility.get("progress", {}),
            "reputation": eligibility.get("reputation", {}),
        }

    # All current application requirements and available account-level
    # risk checks passed. Approve, but do not activate.
    now = timezone.now()

    profile.status = "approved"
    profile.reviewed_at = now
    profile.review_note = (
        "Automatically approved after eligibility and "
        "available account-safety checks passed."
    )

    if profile.eligible_at is None:
        profile.eligible_at = now

    profile.save(
        update_fields=[
            "status",
            "reviewed_at",
            "review_note",
            "eligible_at",
            "updated_at",
        ]
    )

    logger.info(
        "Monetization application automatically approved: user_id=%s",
        user.pk,
    )

    return {
        "success": True,
        "status": "approved",
        "decision": "approved",
        "message": (
            "Your monetization application has been approved. "
            "Activation will occur when you meet the activation "
            "requirements."
        ),
        "criteria": eligibility.get("criteria", {}),
        "progress": eligibility.get("progress", {}),
        "reputation": eligibility.get("reputation", {}),
    }