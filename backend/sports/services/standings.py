from __future__ import annotations

from typing import Any

from django.db import transaction

from sports.models import (
    Competition,
    CompetitionSeason,
    Standing,
    Team,
    TeamCompetition,
)

from sports.services.provider import (
    BaseSportsProvider,
    ProviderResponse,
    get_sports_provider,
)


class StandingServiceError(Exception):
    """Base exception for standings service errors."""


class StandingService:
    """
    Synchronizes competition standings from the sports provider.

    Provider
        ↓
    StandingService
        ↓
    PostgreSQL
        ↓
    Tribe API
        ↓
    LeagueTable.tsx
    """

    def __init__(
        self,
        provider: BaseSportsProvider | None = None,
    ):
        self.provider = provider or get_sports_provider()

    def sync_standings(
        self,
        *,
        competition_id: int,
        season: int,
    ) -> list[Standing]:
        """
        Synchronize standings for a competition and season.

        Example:

            sync_standings(
                competition_id=39,
                season=2026,
            )
        """

        competition = Competition.objects.filter(
            provider_id=competition_id
        ).first()

        if not competition:
            raise StandingServiceError(
                f"Competition {competition_id} "
                "does not exist locally."
            )

        competition_season = (
            CompetitionSeason.objects.filter(
                competition=competition,
                season=season,
            ).first()
        )

        if not competition_season:
            raise StandingServiceError(
                f"Season {season} does not exist "
                f"for competition {competition_id}."
            )

        response = self.provider.get_standings(
            league=competition_id,
            season=season,
        )

        rows = self._extract_rows(
            response
        )

        standings: list[Standing] = []

        for row in rows:
            synced = self._sync_group(
                competition=competition,
                season=competition_season,
                row=row,
            )

            standings.extend(
                synced
            )

        return standings

    @transaction.atomic
    def _sync_group(
        self,
        *,
        competition: Competition,
        season: CompetitionSeason,
        row: dict[str, Any],
    ) -> list[Standing]:
        """
        A provider may return:

        [
            {
                "league": {...},
                "standings": [
                    [...]
                ]
            }
        ]

        There can also be multiple groups:

            Group A
            Group B

        or multiple phases.
        """

        standings_data = row.get(
            "standings"
        )

        if not isinstance(
            standings_data,
            list,
        ):
            return []

        results: list[Standing] = []

        groups: list[list[dict[str, Any]]] = []

        if standings_data:

            if all(
                isinstance(
                    item,
                    dict,
                )
                for item in standings_data
            ):
                groups.append(
                    standings_data
                )

            else:

                for group in standings_data:

                    if isinstance(
                        group,
                        list,
                    ):
                        groups.append(
                            [
                                item
                                for item in group
                                if isinstance(
                                    item,
                                    dict,
                                )
                            ]
                        )

        for group_name, group in enumerate(
            groups,
            start=1,
        ):

            group_name = self._extract_group_name(
                group
            )

            for item in group:

                standing = (
                    self._sync_standing(
                        competition=competition,
                        season=season,
                        data=item,
                        group_name=group_name,
                    )
                )

                if standing:
                    results.append(
                        standing
                    )

        return results

    @transaction.atomic
    def _sync_standing(
        self,
        *,
        competition: Competition,
        season: CompetitionSeason,
        data: dict[str, Any],
        group_name: str | None,
    ) -> Standing | None:
        """
        Synchronize one team's position.
    
        Saves:
        - Main league statistics
        - Home statistics
        - Away statistics
        - Form
        - Qualification/relegation description
        - Complete original provider response
    
        Also links the team to its competition and season.
        """
    
        team_data = data.get("team") or {}
    
        if not isinstance(team_data, dict):
            return None
    
        provider_team_id = self._to_int(
            team_data.get("id")
        )
    
        if not provider_team_id:
            return None
    
        team = Team.objects.filter(
            provider_id=provider_team_id
        ).first()
    
        if not team:
            return None
    
        rank = self._to_int(
            data.get("rank")
        )
    
        if not rank:
            return None
    
        all_stats = data.get("all") or {}
        home_stats = data.get("home") or {}
        away_stats = data.get("away") or {}
    
        if not isinstance(all_stats, dict):
            all_stats = {}
    
        if not isinstance(home_stats, dict):
            home_stats = {}
    
        if not isinstance(away_stats, dict):
            away_stats = {}
    
        all_goals = all_stats.get("goals") or {}
    
        if not isinstance(all_goals, dict):
            all_goals = {}
    
        description = self._clean_string(
            data.get("description")
        )
    
        form = self._clean_string(
            data.get("form")
        )
    
        played = self._to_int(
            all_stats.get("played")
        )
    
        wins = self._to_int(
            all_stats.get("win")
        )
    
        draws = self._to_int(
            all_stats.get("draw")
        )
    
        losses = self._to_int(
            all_stats.get("lose")
        )
    
        goals_for = self._to_int(
            all_goals.get("for")
        )
    
        goals_against = self._to_int(
            all_goals.get("against")
        )
    
        goal_difference = None
    
        if (
            goals_for is not None
            and goals_against is not None
        ):
            goal_difference = (
                goals_for - goals_against
            )
    
        points = self._to_int(
            data.get("points")
        )
    
        # Explicitly link the team to this competition and season.
        TeamCompetition.objects.update_or_create(
            team=team,
            competition=competition,
            season=season,
            defaults={
                "group_name": group_name,
                "is_active": True,
                "provider_data": data,
            },
        )
    
        defaults = {
            "rank": rank,
            "team": team,
    
            "played": played or 0,
            "wins": wins or 0,
            "draws": draws or 0,
            "losses": losses or 0,
    
            "goals_for": goals_for or 0,
            "goals_against": goals_against or 0,
    
            "goal_difference": (
                goal_difference or 0
            ),
    
            "points": points or 0,
    
            "form": form,
    
            # Your model uses status, not description.
            "status": description,
    
            # Preserve the complete original API-Football
            # standing object, including home and away stats.
            "provider_data": data,
        }
    
        standing, _ = Standing.objects.update_or_create(
            competition=competition,
            season=season,
            team=team,
            group_name=group_name,
            defaults=defaults,
        )
    
        return standing

    def get_standings(
        self,
        *,
        competition_id: int,
        season: int,
        group_name: str | None,
    ):
        """
        Read standings from PostgreSQL.

        This method DOES NOT call the external API.

        This is what your API view should normally use.
        """

        queryset = (
            Standing.objects
            .filter(
                competition__provider_id=(
                    competition_id
                ),
                season__season=season,
            )
            .select_related(
                "team",
                "competition",
                "season",
            )
            .order_by(
                "group_name",
                "rank",
            )
        )

        if group_name is not None:
            queryset = queryset.filter(
                group_name=group_name
            )

        return queryset

    def get_team_position(
        self,
        *,
        competition_id: int,
        season: int,
        team_id: int,
    ) -> Standing | None:
        """
        Return one team's current position.
        """

        return (
            Standing.objects
            .filter(
                competition__provider_id=(
                    competition_id
                ),
                season__season=season,
                team__provider_id=team_id,
            )
            .select_related(
                "team",
                "competition",
                "season",
            )
            .order_by(
                "group_name",
                "rank",
            )
            .first()
        )

    def cleanup_old_groups(
        self,
        *,
        competition_id: int,
        season: int,
    ) -> int:
        """
        Remove standings that no longer appear
        in the current provider response.

        Normally you won't need to call this every time.
        It can be used during a full synchronization.
        """

        queryset = Standing.objects.filter(
            competition__provider_id=(
                competition_id
            ),
            season__season=season,
        )

        count = queryset.count()

        queryset.delete()

        return count

    @staticmethod
    def _extract_rows(response):
        data = response.data
    
        if not isinstance(data, dict):
            return []
    
        rows = data.get("response")
    
        if not isinstance(rows, list):
            return []
    
        extracted = []
    
        for row in rows:
            if not isinstance(row, dict):
                continue
    
            league_data = row.get("league")
    
            if isinstance(league_data, dict):
                standings = league_data.get("standings")
    
                if isinstance(standings, list):
                    extracted.append({
                        "league": league_data,
                        "standings": standings,
                    })
    
            # Also support an already-normalized response.
            elif isinstance(row.get("standings"), list):
                extracted.append(row)
    
        return extracted

    @staticmethod
    def _extract_group_name(
        group: list[dict[str, Any]],
    ) -> str | None:

        for item in group:

            group_data = item.get(
                "group"
            )

            if isinstance(
                group_data,
                str,
            ):
                return group_data

            if isinstance(
                group_data,
                dict,
            ):

                name = (
                    group_data.get(
                        "name"
                    )
                )

                if name:
                    return str(
                        name
                    )

        return None

    @staticmethod
    def _extract_goal_value(
        data: dict[str, Any],
        key: str,
    ) -> int | None:

        goals = data.get(
            "goals"
        )

        if not isinstance(
            goals,
            dict,
        ):
            return None

        return StandingService._to_int(
            goals.get(key)
        )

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

def sync_standings(
    *,
    competition_id: int,
    season: int,
) -> list[Standing]:
    """
    Synchronize a competition table.
    """

    service = StandingService()

    return service.sync_standings(
        competition_id=competition_id,
        season=season,
    )


def get_standings(
    *,
    competition_id: int,
    season: int,
    group_name: str | None,
):
    """
    Read the cached/database version of the table.
    """

    service = StandingService()

    return service.get_standings(
        competition_id=competition_id,
        season=season,
        group_name=group_name,
    )


def get_team_position(
    *,
    competition_id: int,
    season: int,
    team_id: int,
) -> Standing | None:
    """
    Get a team's current league position.
    """

    service = StandingService()

    return service.get_team_position(
        competition_id=competition_id,
        season=season,
        team_id=team_id,
    )