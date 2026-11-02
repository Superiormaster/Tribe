"""Payload normalization and validation helpers."""

from decimal import Decimal, InvalidOperation
from .config import DEFAULT_CURRENCY

ZERO = Decimal("0")


def normalize_text(value):
    if value is None:
        return ""
    return " ".join(str(value).strip().casefold().split())


def normalize_platform(value):
    value = normalize_text(value)
    aliases = {
        "superior-news": "superior-news",
        "superior_news": "superior-news",
        "superior news": "superior-news",
        "superiornews": "superior-news",
        "superior news platform": "superior-news",
        "tribe": "tribe",
    }
    return aliases.get(value, value)


def normalize_currency(value, default=DEFAULT_CURRENCY):
    value = normalize_text(value)
    return value.upper() if value else default


def to_decimal(value):
    if value is None or isinstance(value, bool):
        return None
    try:
        number = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return None
    if not number.is_finite() or number < ZERO:
        return None
    return number


def money(value):
    if value is None:
        return None
    return format(value.quantize(Decimal("0.01")), "f")


def get_campaign_id(campaign):
    if not isinstance(campaign, dict):
        return None
    value = campaign.get("campaign_id") or campaign.get("id")
    if value is None:
        return None
    value = str(value).strip()
    return value or None


def get_budget(campaign):
    if not isinstance(campaign, dict):
        return None
    return to_decimal(campaign.get("budget"))


def get_currency(campaign):
    if not isinstance(campaign, dict):
        return DEFAULT_CURRENCY
    return normalize_currency(
        campaign.get("budget_currency") or campaign.get("currency")
    )
