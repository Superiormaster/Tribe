from __future__ import annotations

from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.utils import timezone

from sports.models import Match


SPORTS_TIMEZONE = ZoneInfo("Africa/Lagos")


class HistoricalMatchScanner:

    @staticmethod
    def get_date_range():

        today = timezone.now().astimezone(
            SPORTS_TIMEZONE
        ).date()

        yesterday = today - timedelta(days=1)

        return yesterday, today

    @classmethod
    def get_matches(cls):

        yesterday, today = cls.get_date_range()

        start_datetime = timezone.make_aware(
            datetime.combine(
                yesterday,
                time.min,
            ),
            SPORTS_TIMEZONE,
        )

        end_datetime = timezone.make_aware(
            datetime.combine(
                today + timedelta(days=1),
                time.min,
            ),
            SPORTS_TIMEZONE,
        )

        return (
            Match.objects
            .filter(
                competition__is_popular=True,
                kickoff_at__gte=start_datetime,
                kickoff_at__lt=end_datetime,
                is_finished=True,
                status=Match.Status.FINISHED,
            )
            .select_related(
                "competition",
                "home_team",
                "away_team",
            )
            .order_by("kickoff_at")
        )