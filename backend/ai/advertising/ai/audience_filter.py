"""
Audience eligibility for Tribe Boost and Superior Ads.

This module:
- Applies audience restrictions before AI ranking.
- Supports country, age, gender, and Tribe targeting.
- Keeps Tribe targeting separate from community targeting.
- Does not rank users or spend currency.

Expected normalized campaign fields:
    audience_type
    audience_countries
    audience_tribes
    audience_age_min
    audience_age_max
    audience_gender

The campaign normalizer must expose selected Tribe IDs or names
through audience_tribes. Do not substitute community IDs.
"""

from datetime import date

from django.db.models import Q


def _get(obj, *names, default=None):
    """Read the first available field from a dict or object."""
    for name in names:
        if isinstance(obj, dict):
            value = obj.get(name)
        else:
            value = getattr(obj, name, None)

        if value is not None:
            return value

    return default


def _normalize_text(value):
    return str(value or "").strip().lower()


def _normalize_country(value):
    return _normalize_text(value).upper()


def _as_int(value, default=None):
    if value is None:
        return default

    try:
        return int(value)
    except (TypeError, ValueError, OverflowError):
        return default


def _as_identifier_set(values):
    """
    Normalize a list of Tribe IDs or names.

    Numeric strings become integer IDs.
    Non-numeric strings remain normalized names.
    """
    if values is None:
        return set()

    if isinstance(values, (str, int)):
        values = [values]

    result = set()

    for value in values:
        if value is None:
            continue

        text = str(value).strip()

        if not text:
            continue

        try:
            result.add(int(text))
        except ValueError:
            result.add(text.casefold())

    return result


def _user_age(user, today=None):
    today = today or date.today()
    dob = _get(user, "date_of_birth")

    if not dob:
        return None

    if isinstance(dob, str):
        try:
            dob = date.fromisoformat(dob[:10])
        except ValueError:
            return None

    if not isinstance(dob, date):
        return None

    age = today.year - dob.year

    if (today.month, today.day) < (dob.month, dob.day):
        age -= 1

    return age if age >= 0 else None


def _user_country_codes(user):
    """
    Return country identifiers available on the user.

    Prefer the ISO alpha-2 country_code field.
    The country name is also retained as a fallback.
    """
    result = set()

    code = _normalize_country(
        _get(user, "country_code", default="")
    )

    country = _normalize_text(
        _get(user, "country", default="")
    )

    if code:
        result.add(code)

    if country:
        result.add(country)

    return result


def _campaign_country_set(campaign):
    values = _get(
        campaign,
        "audience_countries",
        default=[],
    ) or []

    if isinstance(values, str):
        values = [values]

    return {
        _normalize_country(value)
        for value in values
        if str(value or "").strip()
    }


def _country_allowed(user, campaign):
    targeted_countries = _campaign_country_set(campaign)

    # An empty country list means no country restriction.
    if not targeted_countries:
        return True

    user_countries = _user_country_codes(user)

    if not user_countries:
        return False

    return bool(user_countries & targeted_countries)


def _gender_allowed(user, campaign):
    target_gender = _normalize_text(
        _get(campaign, "audience_gender", default="all")
    )

    if not target_gender or target_gender == "all":
        return True

    user_gender = _normalize_text(
        _get(user, "gender", default="")
    )

    # Unknown gender does not qualify for a gender-specific campaign.
    return bool(user_gender and user_gender == target_gender)


def _age_allowed(user, campaign, today=None):
    minimum_age = _as_int(
        _get(campaign, "audience_age_min"),
        default=None,
    )
    maximum_age = _as_int(
        _get(campaign, "audience_age_max"),
        default=None,
    )

    # Missing bounds mean that bound is unrestricted.
    age = _user_age(user, today=today)

    if age is None:
        # Do not guess a user's age. If the campaign has age
        # restrictions, an unknown age cannot be verified.
        return minimum_age is None and maximum_age is None

    if minimum_age is not None and age < minimum_age:
        return False

    if maximum_age is not None and age > maximum_age:
        return False

    return True


def _resolve_selected_tribes(campaign):
    """
    Resolve selected Tribe identifiers/names from normalized data.

    This intentionally does not read audience_communities.
    """
    from communities.models import Tribe

    selected = _as_identifier_set(
        _get(campaign, "audience_tribes", default=[])
    )

    if not selected:
        return set()

    numeric_ids = {
        value for value in selected
        if isinstance(value, int)
    }

    names = {
        value for value in selected
        if isinstance(value, str)
    }

    query = Q()

    if numeric_ids:
        query |= Q(id__in=numeric_ids)

    if names:
        query |= Q(name__in=list(names))

    if not query:
        return set()

    return set(
        Tribe.objects.filter(query).values_list("id", flat=True)
    )


def _user_tribe_ids(user):
    """
    Determine the Tribes the user belongs to through community
    memberships.

    A Tribe is considered relevant when the user is a member of
    at least one community associated with that Tribe.

    This follows the supplied schema:
        CommunityMembership.user
        CommunityMembership.community
        Community.tribe

    It does not assume a direct User-to-Tribe membership model.
    """
    from communities.models import CommunityMembership

    return set(
        CommunityMembership.objects.filter(
            user_id=user.id,
            community__tribe__isnull=False,
        ).values_list(
            "community__tribe_id",
            flat=True,
        ).distinct()
    )


def _tribe_allowed(user, campaign):
    audience_type = _normalize_text(
        _get(campaign, "audience_type", default="all")
    )

    selected_tribes = _resolve_selected_tribes(campaign)

    if audience_type == "all":
        return True

    if audience_type != "custom":
        return False

    if not selected_tribes:
        return True

    user_tribes = _user_tribe_ids(user)

    return bool(selected_tribes & user_tribes)


def check_audience_eligibility(
    user,
    campaign,
    *,
    today=None,
):
    """
    Return (eligible, reason).

    This function must run before relevance scoring.
    It does not query UserInterest or calculate a relevance score.
    """
    if user is None:
        return False, "missing_user"

    if not _get(user, "is_active", default=False):
        return False, "inactive_user"

    if _get(user, "is_deactivated", default=False):
        return False, "deactivated_user"

    if not _country_allowed(user, campaign):
        return False, "country_not_targeted"

    if not _age_allowed(user, campaign, today=today):
        return False, "age_not_targeted_or_unknown"

    if not _gender_allowed(user, campaign):
        return False, "gender_not_targeted"

    if not _tribe_allowed(user, campaign):
        return False, "tribe_not_targeted"

    return True, "audience_eligible"


def filter_eligible_users(
    users,
    campaign,
    *,
    today=None,
):
    """
    Return eligible users and a rejection-reason summary.

    Suitable for moderate candidate sets. For large audiences,
    apply country/account filters in the database first rather
    than loading every user into memory.
    """
    eligible_users = []
    rejected = {}

    for user in users:
        eligible, reason = check_audience_eligibility(
            user,
            campaign,
            today=today,
        )

        if eligible:
            eligible_users.append(user)
        else:
            rejected[reason] = rejected.get(reason, 0) + 1

    return eligible_users, rejected