"""Campaign duration, daily budget pacing, and delivery caps."""

from datetime import date, datetime
from decimal import Decimal, ROUND_DOWN
from zoneinfo import ZoneInfo

from .normalization import money, to_decimal
from .config import CAMPAIGN_TIMEZONE

ZERO = Decimal("0")
ONE_THOUSAND = Decimal("1000")

CAMPAIGN_TZ = ZoneInfo(CAMPAIGN_TIMEZONE)


def _parse_date(value):
    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if not isinstance(value, str) or not value.strip():
        return None

    value = value.strip()

    try:
        if value.endswith("Z"):
            value = value[:-1] + "+00:00"

        return datetime.fromisoformat(value).date()

    except ValueError:
        try:
            return date.fromisoformat(value[:10])
        except ValueError:
            return None


def campaign_duration_days(start_date, end_date):
    """Calculate inclusive campaign duration in calendar days."""

    start = _parse_date(start_date)
    end = _parse_date(end_date)

    if start is None or end is None or end < start:
        return None

    return (end - start).days + 1


def nigeria_today():
    """Return today's date in Nigeria's Africa/Lagos timezone."""

    return datetime.now(CAMPAIGN_TZ).date()