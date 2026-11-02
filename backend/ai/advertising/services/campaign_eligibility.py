"""
Shared campaign eligibility for Superior Ads and Tribe Boost.

Financial and tracking systems remain separate.

This module checks whether a campaign is eligible to be considered
for delivery. It does not:
- deduct or transfer money;
- record impressions, clicks, or views;
- calculate TRBC delivery entitlement;
- rank eligible campaigns using AI;
- change campaign status in the database.
"""

from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any, Optional
from django.utils import timezone

from .campaign_normalizer import (
    CAMPAIGN_TYPE_ADVERTISING,
    CAMPAIGN_TYPE_TRIBE_BOOST,
    NormalizedCampaign,
)


# These are explicit delivery policies, not payment rules.
ADVERTISING_SERVABLE_STATUSES = {"active"}

TRIBE_BOOST_SERVABLE_STATUSES = {
    "scheduled",
    "active",
}

APPROVED_VALUES = {
    "approved",
    "accepted",
    "verified",
    "passed",
}

PAID_VALUES = {
    "paid",
    "succeeded",
    "successful",
    "completed",
    "confirmed",
}

GLOBAL_COUNTRY_VALUES = {
    "all",
    "global",
    "worldwide",
    "*",
}

ALL_GENDERS = {
    "",
    "all",
    "any",
    "everyone",
}


@dataclass
class EligibilityResult:
    eligible: bool
    reasons: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "eligible": self.eligible,
            "reasons": list(self.reasons),
            "warnings": list(self.warnings),
        }


def _get(obj: Any, *names: str, default=None):
    """
    Read the first available attribute or dictionary key.

    This accommodates different model field names without assuming
    that every campaign model has the same schema.
    """
    for name in names:
        if isinstance(obj, dict):
            if name in obj and obj[name] is not None:
                return obj[name]
        else:
            value = getattr(obj, name, None)
            if value is not None:
                return value

    return default


def _text(value: Any) -> str:
    if value is None:
        return ""

    return str(value).strip().lower()


def _as_int(value: Any) -> Optional[int]:
    if value is None or value == "":
        return None

    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _as_date(value: Any) -> Optional[date]:
    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        try:
            return date.fromisoformat(value[:10])
        except ValueError:
            return None

    return None


def _country_matches(
    campaign_countries: tuple[str, ...],
    user_country: Optional[str],
) -> bool:
    """
    Check a campaign's country restrictions.

    Country codes should be normalized to the same representation
    before calling this function. For example, use ISO alpha-2 codes.
    """
    countries = {
        _text(country)
        for country in campaign_countries
        if _text(country)
    }

    if not countries or countries.intersection(GLOBAL_COUNTRY_VALUES):
        return True

    if not user_country:
        return False

    return _text(user_country) in countries


def _community_matches(
    campaign_communities: tuple[str, ...],
    user_communities: Any,
) -> bool:
    """
    Match community restrictions.

    IDs are compared as strings so integer IDs and serialized string
    IDs can match safely.
    """
    targeted = {
        str(value).strip()
        for value in campaign_communities
        if value is not None and str(value).strip()
    }

    if not targeted:
        return True

    if not isinstance(user_communities, (list, tuple, set)):
        return False

    memberships = {
        str(value).strip()
        for value in user_communities
        if value is not None and str(value).strip()
    }

    return bool(targeted.intersection(memberships))


def _age_matches(
    minimum: Optional[int],
    maximum: Optional[int],
    user_age: Optional[int],
) -> bool:
    if minimum is None and maximum is None:
        return True

    # If the campaign imposes an age restriction, we cannot safely
    # serve it to a user whose age is unknown.
    if user_age is None:
        return False

    if minimum is not None and user_age < minimum:
        return False

    if maximum is not None and user_age > maximum:
        return False

    return True


def _gender_matches(
    target_gender: Optional[str],
    user_gender: Optional[str],
) -> bool:
    target = _text(target_gender)

    if target in ALL_GENDERS:
        return True

    if not user_gender:
        return False

    return target == _text(user_gender)


def _check_schedule(
    campaign: NormalizedCampaign,
    today: date,
    reasons: list[str],
) -> None:
    """
    Date-level schedule check.

    This uses an explicitly supplied date so tests and scheduled jobs
    can be deterministic. Date/time and timezone-specific restrictions
    must be handled separately if campaigns require intraday scheduling.
    """
    if campaign.start_date is None:
        reasons.append("missing_start_date")
    elif today < campaign.start_date:
        reasons.append("not_started")

    if campaign.end_date is None:
        reasons.append("missing_end_date")
    elif today > campaign.end_date:
        reasons.append("expired")


def _check_advertising_approval(
    campaign_obj: Any,
    reasons: list[str],
    warnings: list[str],
) -> None:
    """
    Check approval fields when available.

    If the model does not expose a recognized approval field, emit a
    warning instead of pretending approval was verified. Production
    serving should require the real moderation field once its exact
    schema has been confirmed.
    """
    request = _get(campaign_obj, "request")
    approval_value = _get(
        request,
        "moderation_status",
        "approval_status",
        "review_status",
    )

    html_review_status = _get(
        campaign_obj,
        "html_review_status",
    )

    if approval_value is not None:
        if _text(approval_value) not in APPROVED_VALUES:
            reasons.append("advertiser_campaign_not_approved")
    else:
        warnings.append("advertiser_approval_field_not_verified")

    # If this campaign uses reviewed HTML, its own review must also pass.
    code_type = _text(_get(campaign_obj, "code_type"))
    html_code = _get(campaign_obj, "html_code")

    if (code_type or html_code) and html_review_status is not None:
        if _text(html_review_status) not in APPROVED_VALUES:
            reasons.append("html_creative_not_approved")
    elif code_type or html_code:
        warnings.append("html_creative_review_not_verified")


def _check_advertising_payment(
    campaign_obj: Any,
    reasons: list[str],
    warnings: list[str],
) -> None:
    """
    Verify that an advertising campaign has a confirmed payment.

    This function does not initiate, settle, or modify payments.

    Important:
    - A payment record existing is not proof of payment.
    - The accepted success statuses must match the actual payment
      service's documented status values.
    - Unknown payment schemas fail closed.
    """
    payments = _get(campaign_obj, "payments")

    if payments is None:
        reasons.append("advertising_payment_relation_unavailable")
        return

    # Support Django related managers without assuming that the
    # relationship itself is directly iterable.
    if hasattr(payments, "all") and callable(payments.all):
        try:
            payment_records = list(payments.all())
        except Exception:
            reasons.append("advertising_payment_records_unavailable")
            return
    else:
        try:
            payment_records = list(payments)
        except (TypeError, ValueError):
            reasons.append("advertising_payment_records_unavailable")
            return

    if not payment_records:
        reasons.append("advertiser_payment_not_confirmed")
        return

    # Only retain statuses that your actual payment service has
    # explicitly defined as successful.
    confirmed_statuses = {"paid", "succeeded", "successful"}

    for payment in payment_records:
        status = _text(_get(payment, "status", "payment_status"))

        transaction_status = _text(
            _get(
                payment,
                "transaction_status",
                "gateway_status",
            )
        )

        if (
            status in confirmed_statuses
            or transaction_status in confirmed_statuses
        ):
            return

    reasons.append("advertiser_payment_not_confirmed")


def _check_tribe_boost_payment(
    campaign_obj: Any,
    reasons: list[str],
    *,
    payment_verified: Optional[bool] = None,
) -> None:
    """
    Check Tribe Boost payment verification.

    `payment_verified` must come from a trusted server-side payment
    service or a persisted, authoritative payment record.

    Never populate it from client request data.
    """
    if payment_verified is not True:
        reasons.append("tribe_boost_payment_not_confirmed")
        return

    transaction_id = _get(campaign_obj, "payment_transaction_id")
    paid_at = _get(campaign_obj, "paid_at")

    if not transaction_id or not paid_at:
        reasons.append("tribe_boost_payment_details_incomplete")

def _check_advertising_targets(
    campaign_obj: Any,
    publisher: str,
    placement: str,
    reasons: list[str],
    warnings: list[str],
) -> None:
    """
    Check existing AdvertisingCampaign targets.

    Target model field names can differ, so this checks common aliases.
    If the relationship is unavailable, eligibility cannot be confirmed.
    """
    targets = _get(campaign_obj, "targets")

    if targets is None:
        reasons.append("advertising_targets_unavailable")
        return

    try:
        target_records = list(targets)
    except TypeError:
        target_records = []

    if not target_records:
        reasons.append("no_advertising_targets")
        return

    matching_target_found = False
    target_schema_understood = False

    for target in target_records:
        target_publisher = _get(
            target,
            "publisher",
            "platform",
            "platform_name",
        )

        target_placement = _get(
            target,
            "placement",
            "placement_name",
            "ad_placement",
        )

        # If a target field exists, its value must match the request.
        if target_publisher is not None or target_placement is not None:
            target_schema_understood = True

        if (
            target_publisher is not None
            and _text(target_publisher) != _text(publisher)
        ):
            continue

        if (
            target_placement is not None
            and _text(target_placement) != _text(placement)
        ):
            continue

        # Both values absent is not sufficient evidence that the target
        # applies to every publisher and placement.
        if target_publisher is None and target_placement is None:
            continue

        matching_target_found = True
        break

    if matching_target_found:
        return

    if not target_schema_understood:
        reasons.append("advertising_target_fields_not_recognized")
    else:
        reasons.append("publisher_or_placement_not_targeted")


def _check_campaign_status(
    campaign: NormalizedCampaign,
    allowed_statuses: set[str],
    reasons: list[str],
) -> None:
    if campaign.status not in allowed_statuses:
        reasons.append("campaign_status_not_servable")


def _check_advertising_limits(
    campaign: NormalizedCampaign,
    reasons: list[str],
) -> None:
    """
    Respect explicit campaign-level limits when configured.

    This does not record events or modify counters. Tracking remains
    owned by Superior Ads.
    """
    if (
        campaign.impression_limit is not None
        and campaign.impressions >= campaign.impression_limit
    ):
        reasons.append("impression_limit_reached")

    if (
        campaign.click_limit is not None
        and campaign.clicks >= campaign.click_limit
    ):
        reasons.append("click_limit_reached")


def _check_tribe_audience(
    campaign: NormalizedCampaign,
    user_context: dict,
    reasons: list[str],
) -> None:
    """
      Check Tribe Boost audience restrictions.
      
      Tribe targeting uses Tribe IDs, never community IDs.
      
      Expected user_context:
          {
              "country": "NG",
              "age": 25,
              "gender": "female",
              "tribe_ids": [12, 15],
          }
      
      An empty audience_tribes list means no specific Tribe restriction.
      Country, age, and gender restrictions are checked independently
      of audience_type so that configured restrictions are not bypassed.
    """
    audience_type = _text(campaign.audience_type) or "all"
    
    if audience_type not in {"all", "custom"}:
        reasons.append("unsupported_audience_type")
        return
    
    user_country = user_context.get("country")
    user_age = _as_int(user_context.get("age"))
    user_gender = user_context.get("gender")
    
    # Country, age, and gender restrictions are independent of whether
    # the campaign targets all users or a custom audience.
    if not _country_matches(
        campaign.audience_countries,
        user_country,
    ):
        reasons.append("country_not_in_target_audience")
    
    if not _age_matches(
        campaign.audience_age_min,
        campaign.audience_age_max,
        user_age,
    ):
        reasons.append("age_not_in_target_audience")
    
    if not _gender_matches(
        campaign.audience_gender,
        user_gender,
    ):
        reasons.append("gender_not_in_target_audience")
    
    # An empty Tribe list means no Tribe-specific restriction.
    selected_tribes = {
        str(value).strip()
        for value in campaign.audience_tribes
        if value is not None and str(value).strip()
    }
    
    if not selected_tribes:
        return
    
    # Do not fall back to community_ids or tribes__community_ids.
    # The caller must supply the user's actual Tribe memberships.
    user_tribes = user_context.get("tribe_ids")
    
    if not isinstance(user_tribes, (list, tuple, set)):
        reasons.append("user_tribe_memberships_unavailable")
        return
    
    user_tribe_ids = {
        str(value).strip()
        for value in user_tribes
        if value is not None and str(value).strip()
    }
    
    if not selected_tribes.intersection(user_tribe_ids):
        reasons.append("tribe_not_in_target_audience")

    if not _country_matches(
        campaign.audience_countries,
        user_country,
    ):
        reasons.append("country_not_in_target_audience")

    if not _community_matches(
        campaign.audience_tribes,
        user_tribes,
    ):
        reasons.append("tribes_not_in_target_audience")

    if not _age_matches(
        campaign.audience_age_min,
        campaign.audience_age_max,
        user_age,
    ):
        reasons.append("age_not_in_target_audience")

    if not _gender_matches(
        campaign.audience_gender,
        user_gender,
    ):
        reasons.append("gender_not_in_target_audience")


def _check_tribe_placement(
    campaign: NormalizedCampaign,
    placement: str,
    reasons: list[str],
) -> None:
    placement = _text(placement)
    
    if not placement:
        reasons.append("missing_placement")
        return
    
    supported_placements = {
        _text(value)
        for value in campaign.placements
        if _text(value)
    }
    
    if placement not in supported_placements:
        reasons.append("placement_not_supported")
        return
    
    if placement == "reels":
        content_type = _text(
            campaign.metadata.get("content_type")
        )
    
        if content_type != "short_video":
            reasons.append("post_type_not_eligible_for_reels")
            return
    
        if not campaign.metadata.get("tribe_allows_reels", False):
            reasons.append("tribe_does_not_allow_reels")

def check_campaign_eligibility(
    campaign_obj: Any,
    campaign: NormalizedCampaign,
    *,
    publisher: str,
    placement: str,
    user_context: Optional[dict] = None,
    today: Optional[date] = None,
    tribe_boost_payment_verified: Optional[bool] = None,
) -> EligibilityResult:
    """
    Evaluate a normalized campaign against delivery eligibility rules.

    `user_context` should contain normalized, trusted profile data:
        {
            "country": "NG",
            "age": 25,
            "gender": "female",
            "community_ids": [12, 15],
        }

    The caller must not trust age, gender, country, or community IDs
    supplied by an anonymous request without server-side validation.
    """
    reasons: list[str] = []
    warnings: list[str] = []

    user_context = user_context or {}
    today = today or timezone.localdate()

    if campaign.source_campaign_id is None:
        reasons.append("missing_campaign_id")

    if campaign.publisher != _text(publisher):
        reasons.append("publisher_mismatch")

    _check_schedule(campaign, today, reasons)

    if campaign.campaign_type == CAMPAIGN_TYPE_ADVERTISING:
        _check_campaign_status(
            campaign,
            ADVERTISING_SERVABLE_STATUSES,
            reasons,
        )

        _check_advertising_approval(
            campaign_obj,
            reasons,
            warnings,
        )

        _check_advertising_payment(
            campaign_obj,
            reasons,
            warnings,
        )
  
        _check_tribe_boost_payment(
            campaign_obj,
            reasons,
            payment_verified=tribe_boost_payment_verified,
        )

        _check_advertising_targets(
            campaign_obj,
            publisher,
            placement,
            reasons,
            warnings,
        )

        _check_advertising_limits(campaign, reasons)

        if campaign.currency != "NGN":
            reasons.append("unexpected_advertising_currency")

    elif campaign.campaign_type == CAMPAIGN_TYPE_TRIBE_BOOST:
        _check_campaign_status(
            campaign,
            TRIBE_BOOST_SERVABLE_STATUSES,
            reasons,
        )

        if campaign.currency != "TRBC":
            reasons.append("unexpected_tribe_boost_currency")

        if campaign.objective not in {
            "engagement",
            "reach",
            "traffic",
        }:
            reasons.append("unsupported_tribe_boost_objective")

        _check_tribe_audience(
            campaign,
            user_context,
            reasons,
        )

        _check_tribe_placement(
            campaign,
            placement,
            reasons,
        )

    else:
        reasons.append("unknown_campaign_type")

    # A campaign with any failed eligibility check must not be served.
    return EligibilityResult(
        eligible=not reasons,
        reasons=reasons,
        warnings=warnings,
    )