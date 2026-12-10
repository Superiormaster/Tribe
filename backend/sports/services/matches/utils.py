from __future__ import annotations

from datetime import datetime, date
from decimal import Decimal, InvalidOperation
from typing import Any

from django.utils import timezone

from sports.models import Match, Team
from sports.services.provider import ProviderResponse


class MatchUtilsMixin:

    @staticmethod
    def _get_team(
        provider_id: int | None,
    ) -> Team | None:

        if not provider_id:
            return None

        return Team.objects.filter(
            provider_id=provider_id
        ).first()

    @staticmethod
    def _get_player(
        provider_id: int | None,
    ):

        if not provider_id:
            return None

        from sports.models import Player

        return Player.objects.filter(
            provider_id=provider_id
        ).first()

    @staticmethod
    def _map_match_status(
        status_short: str | None,
    ) -> str:
        mapping = {
            "TBD": Match.Status.TBD,
            "NS": Match.Status.NOT_STARTED,

            "1H": Match.Status.FIRST_HALF,
            "HT": Match.Status.HALF_TIME,
            "2H": Match.Status.SECOND_HALF,

            "ET": Match.Status.EXTRA_TIME,
            "BT": Match.Status.BREAK,
            "P": Match.Status.PENALTY,

            "FT": Match.Status.FINISHED,
            "AET": Match.Status.FINISHED,
            "PEN": Match.Status.FINISHED,

            "PST": Match.Status.POSTPONED,
            "SUSP": Match.Status.SUSPENDED,
            "CANC": Match.Status.CANCELLED,
            "ABD": Match.Status.ABANDONED,
        }

        return mapping.get(
            status_short,
            Match.Status.TBD,
        )

    @staticmethod
    def _competition_season_provider_id(
        competition_id: int,
        season: int,
    ) -> int:
        """
        Build a deterministic local provider ID for a
        competition/season combination.
        """

        return int(
            f"{competition_id}{season}"
        )

    @staticmethod
    def _detect_match_type(
        league_data: dict[str, Any],
    ) -> str:

        round_name = (
            str(
                league_data.get("round") or ""
            )
            .lower()
        )

        if "final" in round_name:
            return Match.MatchType.FINAL

        if "semi" in round_name:
            return Match.MatchType.SEMI_FINAL

        if "play" in round_name:
            return Match.MatchType.PLAYOFF

        if "friendly" in round_name:
            return Match.MatchType.FRIENDLY

        return Match.MatchType.REGULAR

    @staticmethod
    def _extract_rows(
        response: ProviderResponse,
    ) -> list[dict[str, Any]]:
        """
        Normalize provider responses.
        """

        data = response.data

        if isinstance(
            data,
            dict,
        ):

            rows = data.get(
                "response"
            )

            if isinstance(
                rows,
                list,
            ):
                return [
                    row
                    for row in rows
                    if isinstance(
                        row,
                        dict,
                    )
                ]

            rows = data.get(
                "data"
            )

            if isinstance(
                rows,
                list,
            ):
                return [
                    row
                    for row in rows
                    if isinstance(
                        row,
                        dict,
                    )
                ]

            if data.get(
                "fixture"
            ):
                return [data]

            if data.get(
                "events"
            ):
                return [
                    {
                        "events": data[
                            "events"
                        ]
                    }
                ]

        if isinstance(
            data,
            list,
        ):
            return [
                row
                for row in data
                if isinstance(
                    row,
                    dict,
                )
            ]

        return []

    @staticmethod
    def _build_event_key(
        data: dict[str, Any],
    ) -> str | None:
        """
        Some providers don't expose a stable event ID.

        We therefore build a deterministic key from the
        important event attributes.
        """

        provider_id = data.get(
            "id"
        )

        if provider_id is not None:
            return str(
                provider_id
            )

        time_data = (
            data.get("time")
            or {}
        )

        team_data = (
            data.get("team")
            or {}
        )

        player_data = (
            data.get("player")
            or {}
        )

        return "|".join(
            [
                str(
                    time_data.get(
                        "elapsed",
                        ""
                    )
                ),
                str(
                    time_data.get(
                        "extra",
                        ""
                    )
                ),
                str(
                    team_data.get(
                        "id",
                        ""
                    )
                ),
                str(
                    player_data.get(
                        "id",
                        ""
                    )
                ),
                str(
                    data.get(
                        "type",
                        ""
                    )
                ),
                str(
                    data.get(
                        "detail",
                        ""
                    )
                ),
            ]
        )

    @staticmethod
    def _to_decimal(value):
        if value is None:
            return None

        if isinstance(value, str):
            value = value.strip()

            if not value:
                return None

            value = value.replace("%", "")
            value = value.replace(",", "")

        try:
            return Decimal(str(value))
        except (TypeError, ValueError, InvalidOperation):
            return None

    @staticmethod
    def _normalize_stat_name(name):
        if not name:
            return ""

        name = str(name).strip().lower()

        replacements = {
            "shots on goal": "shots_on_goal",
            "shots off goal": "shots_off_goal",
            "total shots": "total_shots",
            "blocked shots": "blocked_shots",
            "shots insidebox": "shots_insidebox",
            "shots inside box": "shots_insidebox",
            "shots outsidebox": "shots_outsidebox",
            "shots outside box": "shots_outsidebox",

            "big chances": "big_chances",
            "big chances missed": "big_chances_missed",

            "total passes": "total_passes",
            "passes accurate": "passes_accurate",
            "passes %": "passes_pct",
            "passes percentage": "passes_pct",

            "ball possession": "ball_possession",

            "key passes": "key_passes",
            "crosses": "crosses",
            "crosses accurate": "crosses_accurate",

            "tackles": "tackles",
            "interceptions": "interceptions",
            "total clearance": "total_clearance",
            "clearances": "total_clearance",

            "fouls": "fouls",
            "yellow cards": "yellow_cards",
            "red cards": "red_cards",

            "offsides": "offsides",
            "corner kicks": "corner_kicks",
            "free kicks": "free_kicks",

            "goalkeeper saves": "goalkeeper_saves",

            "goals conceded": "goals_conceded",

            "penalty kicks": "penalty_kicks",
            "penalties scored": "penalties_scored",

            "expected goals": "expected_goals",
            "expected goals (xg)": "expected_goals",
        }

        return replacements.get(
            name,
            name.replace(" ", "_").replace("%", "pct")
        )

    @staticmethod
    def _normalize_stat_value(
        value: Any,
    ) -> Any:

        if value is None:
            return None

        if isinstance(
            value,
            (int, float),
        ):
            return value

        value = str(
            value
        ).strip()

        if value.endswith("%"):
            return value

        try:
            return int(value)
        except ValueError:
            pass

        try:
            return float(value)
        except ValueError:
            return value

    @staticmethod
    def _clean_string(
        value: Any,
    ) -> str | None:

        if value is None:
            return None

        value = str(
            value
        ).strip()

        return value or None

    @staticmethod
    def _to_int(
        value: Any,
    ) -> int | None:

        if value is None:
            return None

        try:
            return int(
                value
            )
        except (
            TypeError,
            ValueError,
        ):
            return None

    @staticmethod
    def _format_date(
        value: str | date,
    ) -> str:

        if isinstance(
            value,
            date,
        ):
            return value.isoformat()

        return str(
            value
        )

    @staticmethod
    def _parse_datetime(
        value: Any,
    ) -> datetime | None:

        if not value:
            return None

        if isinstance(
            value,
            datetime,
        ):
            if timezone.is_naive(
                value
            ):
                return timezone.make_aware(
                    value
                )

            return value

        value = str(
            value
        ).strip()

        try:
            parsed = datetime.fromisoformat(
                value.replace(
                    "Z",
                    "+00:00",
                )
            )

            if timezone.is_naive(
                parsed
            ):
                parsed = timezone.make_aware(
                    parsed
                )

            return parsed

        except ValueError:
            return None