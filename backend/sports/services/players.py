from __future__ import annotations

from datetime import date
from typing import Any

from django.db import transaction

from sports.models import (
    CompetitionSeason,
    Player,
    PlayerSeasonStatistic,
    PlayerTeam,
    Team,
    TeamCompetition,
    TopScorer,
)

from sports.services.provider import (
    BaseSportsProvider,
    ProviderResponse,
    get_sports_provider,
)
from sports.services.competitions import (
    sync_competition_season,
)
import logging

logger = logging.getLogger(__name__)


class PlayerServiceError(Exception):
    """Base exception for player service errors."""


class PlayerService:
    """
    Synchronizes players and player statistics between
    API-Football and Tribe's PostgreSQL database.
    """

    def __init__(
        self,
        provider: BaseSportsProvider | None = None,
    ):
        self.provider = (
            provider or get_sports_provider()
        )

    # ---------------------------------------------------------
    # PUBLIC SYNC METHODS
    # ---------------------------------------------------------

    def sync_players(
        self,
        *,
        team_id: int | None = None,
        competition_id: int | None = None,
        season: int | None = None,
        search: str | None = None,
        player_id: int | None = None,
        page: int | None = None,
    ) -> list[Player]:

        params: dict[str, Any] = {}

        if team_id:
            params["team"] = team_id

        if competition_id:
            params["league"] = competition_id

        if season:
            params["season"] = season

        if search:
            params["search"] = search

        if player_id:
            params["id"] = player_id

        if page:
            params["page"] = page

        response = self.provider.get_players(
            **params
        )

        rows = self._extract_rows(response)

        players: list[Player] = []

        for row in rows:
            player = self._sync_player(
                row,
                competition_id=competition_id,
                season=season,
                requested_team_id=team_id,
            )

            if player:
                players.append(player)

        return players

    def sync_player(
        self,
        player_id: int,
        *,
        season: int | None = None,
    ) -> Player | None:

        params: dict[str, Any] = {}

        if season:
            params["season"] = season

        response = self.provider.get_player(
            player_id,
            **params,
        )

        rows = self._extract_rows(response)

        if not rows:
            return None

        return self._sync_player(
            rows[0],
            season=season,
        )

    # ---------------------------------------------------------
    # PLAYER
    # ---------------------------------------------------------

    @transaction.atomic
    def _sync_player(
        self,
        data: dict[str, Any],
        *,
        competition_id: int | None = None,
        season: int | None = None,
        requested_team_id: int | None = None,
    ) -> Player | None:

        player_data = (
            data.get("player")
            or data
        )

        if not isinstance(
            player_data,
            dict,
        ):
            return None

        provider_id = self._to_int(
            player_data.get("id")
        )

        if not provider_id:
            return None

        name = self._clean_string(
            player_data.get("name")
        )

        if not name:
            return None

        first_name = self._clean_string(
            player_data.get("firstname")
            or player_data.get("first_name")
        )

        last_name = self._clean_string(
            player_data.get("lastname")
            or player_data.get("last_name")
        )

        common_name = self._clean_string(
            player_data.get("commonname")
            or player_data.get("common_name")
        )

        nationality = self._clean_string(
            player_data.get("nationality")
        )

        birth_data = (
            player_data.get("birth")
            or {}
        )

        if not isinstance(
            birth_data,
            dict,
        ):
            birth_data = {}

        birth_date = self._parse_date(
            birth_data.get("date")
        )

        birth_place = self._clean_string(
            birth_data.get("place")
        )

        birth_country = self._clean_string(
            birth_data.get("country")
        )

        height = self._clean_string(
            player_data.get("height")
        )

        weight = self._clean_string(
            player_data.get("weight")
        )

        position = self._clean_string(
            player_data.get("position")
        )

        number = self._to_int(
            player_data.get("number")
        )

        age = self._to_int(
            player_data.get("age")
        )

        photo = self._clean_string(
            player_data.get("photo")
            or player_data.get("photo_url")
        )

        injured = bool(
            player_data.get(
                "injured",
                False,
            )
        )

        defaults = {
            "name": name,
            "firstname": first_name,
            "lastname": last_name,
            "commonname": common_name,
            "age": age,
            "birth_date": birth_date,
            "birth_place": birth_place,
            "birth_country": birth_country,
            "nationality": nationality,
            "height": height,
            "weight": weight,
            "position": position,
            "number": number,
            "photo_url": photo,
            "injured": injured,
            "provider_data": data,
        }

        player, _ = Player.objects.update_or_create(
            provider_id=provider_id,
            defaults=defaults,
        )

        # -----------------------------------------------------
        # Save every statistics block returned by API-Football
        # -----------------------------------------------------

        statistics = data.get("statistics")

        if isinstance(
            statistics,
            list,
        ):

            for statistic in statistics:

                if not isinstance(
                    statistic,
                    dict,
                ):
                    continue

                self._sync_player_statistics(
                    player=player,
                    statistic=statistic,
                    requested_competition_id=competition_id,
                    requested_season=season,
                    requested_team_id=requested_team_id,
                )

        return player

    # ---------------------------------------------------------
    # PLAYER STATISTICS
    # ---------------------------------------------------------

    def _sync_player_statistics(
        self,
        *,
        player: Player,
        statistic: dict[str, Any],
        requested_competition_id: int | None,
        requested_season: int | None,
        requested_team_id: int | None,
    ) -> PlayerSeasonStatistic | None:
    
        league_data = statistic.get("league") or {}
        team_data = statistic.get("team") or {}
    
        if not isinstance(league_data, dict):
            league_data = {}
    
        if not isinstance(team_data, dict):
            team_data = {}
    
        competition_id = (
            self._to_int(league_data.get("id"))
            or requested_competition_id
        )
    
        season_year = (
            self._to_int(league_data.get("season"))
            or requested_season
        )
    
        provider_team_id = (
            self._to_int(team_data.get("id"))
            or requested_team_id
        )
    
        if not competition_id or not season_year:
            return None
    
        competition_season = (
            CompetitionSeason.objects
            .select_related("competition")
            .filter(
                competition__provider_id=competition_id,
                season=season_year,
            )
            .first()
        )
        
        if not competition_season:
            competition_season = sync_competition_season(
                competition_id,
                season_year,
            )
        
        if not competition_season:
            logger.warning(
                "Could not synchronize competition season.",
                extra={
                    "competition_id": competition_id,
                    "season": season_year,
                    "player_provider_id": player.provider_id,
                },
            )
            return None
    
        team = None
    
        if provider_team_id:
            team = (
                Team.objects
                .filter(provider_id=provider_team_id)
                .first()
            )
    
        games = statistic.get("games") or {}
        goals = statistic.get("goals") or {}
        shots = statistic.get("shots") or {}
        passes = statistic.get("passes") or {}
        tackles = statistic.get("tackles") or {}
        duels = statistic.get("duels") or {}
        dribbles = statistic.get("dribbles") or {}
        fouls = statistic.get("fouls") or {}
        cards = statistic.get("cards") or {}
        penalties = statistic.get("penalty") or {}
    
        if not isinstance(games, dict):
            games = {}
    
        if not isinstance(goals, dict):
            goals = {}
    
        if not isinstance(shots, dict):
            shots = {}
    
        if not isinstance(passes, dict):
            passes = {}
    
        if not isinstance(tackles, dict):
            tackles = {}
    
        if not isinstance(duels, dict):
            duels = {}
    
        if not isinstance(dribbles, dict):
            dribbles = {}
    
        if not isinstance(fouls, dict):
            fouls = {}
    
        if not isinstance(cards, dict):
            cards = {}
    
        if not isinstance(penalties, dict):
            penalties = {}
    
        appearances = self._to_int(
            games.get("appearences")
            or games.get("appearances")
        )
    
        minutes = self._to_int(
            games.get("minutes")
        )
    
        goals_total = self._to_int(
            goals.get("total")
        )
    
        assists = self._to_int(
            goals.get("assists")
        )
    
        shots_total = self._to_int(
            shots.get("total")
        )
    
        passes_total = self._to_int(
            passes.get("total")
        )
    
        tackles_total = self._to_int(
            tackles.get("total")
        )
    
        duels_total = self._to_int(
            duels.get("total")
        )
    
        dribbles_total = self._to_int(
            dribbles.get("attempts")
            or dribbles.get("total")
        )
    
        fouls_total = self._to_int(
            fouls.get("drawn")
        )
    
        if fouls_total is None:
            fouls_total = self._to_int(
                fouls.get("committed")
            )
    
        yellow_cards = self._to_int(
            cards.get("yellow")
        )
    
        red_cards = self._to_int(
            cards.get("red")
        )
    
        penalties_total = self._to_int(
            penalties.get("scored")
        )
    
        if penalties_total is None:
            penalties_total = self._to_int(
                penalties.get("total")
            )
    
        rating = self._to_decimal(
            games.get("rating")
        )
    
        defaults = {
            "team": team,
            "appearances": appearances,
            "minutes": minutes,
            "goals": goals_total,
            "assists": assists,
            "shots": shots_total,
            "passes": passes_total,
            "tackles": tackles_total,
            "duels": duels_total,
            "dribbles": dribbles_total,
            "fouls": fouls_total,
            "yellow_cards": yellow_cards,
            "red_cards": red_cards,
            "penalties": penalties_total,
            "rating": rating,
            "provider_data": statistic,
        }
    
        statistic_object, _ = (
            PlayerSeasonStatistic.objects
            .update_or_create(
                player=player,
                competition_season=competition_season,
                team=team,
                defaults=defaults,
            )
        )
    
        # Connect player to team and competition season.
        if team:
            self._sync_player_team(
                player=player,
                team=team,
                competition_season=competition_season,
                position=games.get("position"),
                shirt_number=self._to_int(
                    games.get("number")
                ),
            )
    
        return statistic_object

    # ---------------------------------------------------------
    # TOP ASSISTS
    # ---------------------------------------------------------

    def sync_top_assists(
        self,
        *,
        competition_id: int,
        season: int,
    ) -> list[Player]:
        """
        Synchronize competition top assists.

        Ensures every returned player is connected to:
            - Player
            - Team
            - CompetitionSeason
            - PlayerSeasonStatistic
            - PlayerTeam
            - TeamCompetition

        Top assists are stored in PlayerSeasonStatistic.
        """

        if not competition_id or not season:
            raise ValueError(
                "competition_id and season are required."
            )

        response = self.provider.get_top_assists(
            league=competition_id,
            season=season,
        )

        if not response.success:
            raise PlayerServiceError(
                "Top assists request failed."
            )

        data = response.data

        if not isinstance(data, dict):
            raise PlayerServiceError(
                "Invalid top assists response."
            )

        errors = data.get("errors")

        if errors:
            raise PlayerServiceError(
                f"API-Football top assists error: {errors}"
            )

        rows = self._extract_rows(response)

        if not rows:
            return []

        # Ensure the requested competition season exists.
        competition_season = (
            CompetitionSeason.objects
            .select_related("competition")
            .filter(
                competition__provider_id=competition_id,
                season=season,
            )
            .first()
        )

        if not competition_season:
            competition_season = sync_competition_season(
                competition_id,
                season,
            )

        if not competition_season:
            raise PlayerServiceError(
                "Could not synchronize competition season."
            )

        synced_players = []
        seen_player_ids = set()

        for index, row in enumerate(rows, start=1):

            try:
                player = self._sync_top_assist(
                    row=row,
                    competition_id=competition_id,
                    season=season,
                    competition_season=competition_season,
                )

                if not player:
                    continue

                # Avoid duplicate players in the returned list.
                if player.pk not in seen_player_ids:
                    synced_players.append(player)
                    seen_player_ids.add(player.pk)

            except Exception:
                logger.exception(
                    "Failed to synchronize top assist player.",
                    extra={
                        "competition_id": competition_id,
                        "season": season,
                        "rank": index,
                    },
                )

        return synced_players

    @transaction.atomic
    def _sync_top_assist(
        self,
        *,
        row: dict[str, Any],
        competition_id: int,
        season: int,
        competition_season: CompetitionSeason,
    ) -> Player | None:
        """
        Synchronize one top-assist player and their
        competition, team and season relationships.
        """

        player_data = row.get("player") or {}

        if not isinstance(player_data, dict):
            return None

        statistics = row.get("statistics") or []

        if not isinstance(statistics, list) or not statistics:
            return None

        valid_statistics = []

        # First ensure all relevant teams exist.
        # This is important because _sync_player_statistics()
        # only looks up existing teams.
        for statistic in statistics:

            if not isinstance(statistic, dict):
                continue

            league_data = statistic.get("league") or {}
            team_data = statistic.get("team") or {}

            if not isinstance(league_data, dict):
                league_data = {}

            if not isinstance(team_data, dict):
                team_data = {}

            provider_competition_id = (
                self._to_int(league_data.get("id"))
                or competition_id
            )

            provider_season = (
                self._to_int(league_data.get("season"))
                or season
            )

            # Never save statistics against the wrong season
            # or competition.
            if (
                provider_competition_id != competition_id
                or provider_season != season
            ):
                continue

            team = self._sync_top_scorer_team(
                team_data
            )

            if not team:
                logger.warning(
                    "Top assist player has no valid team.",
                    extra={
                        "player_provider_id": player_data.get("id"),
                        "competition_id": competition_id,
                        "season": season,
                    },
                )
                continue

            valid_statistics.append(
                (statistic, team, league_data, team_data)
            )

        if not valid_statistics:
            return None

        # Synchronize the player after ensuring the teams exist.
        player = self._sync_player(
            row,
            competition_id=competition_id,
            season=season,
        )

        if not player:
            return None

        for statistic, team, league_data, team_data in valid_statistics:

            games = statistic.get("games") or {}

            if not isinstance(games, dict):
                games = {}

            # Ensure the player-team relationship exists.
            self._sync_player_team(
                player=player,
                team=team,
                competition_season=competition_season,
                position=games.get("position"),
                shirt_number=self._to_int(
                    games.get("number")
                ),
            )

            # Ensure the team belongs to this competition season.
            TeamCompetition.objects.update_or_create(
                team=team,
                competition=competition_season.competition,
                season=competition_season,
                defaults={
                    "is_active": True,
                    "provider_data": {
                        "source": "api-football-topassists",
                        "team": team_data,
                        "league": league_data,
                    },
                },
            )

            # Confirm the statistics were saved with the
            # correct player, team and competition season.
            statistic_object = (
                PlayerSeasonStatistic.objects.filter(
                    player=player,
                    team=team,
                    competition_season=competition_season,
                )
                .first()
            )

            if not statistic_object:
                logger.warning(
                    "Top assist statistics were not saved.",
                    extra={
                        "player_id": player.pk,
                        "team_id": team.pk,
                        "competition_season_id": competition_season.pk,
                    },
                )

        return player

    # ---------------------------------------------------------
    # TOP SCORERS
    # ---------------------------------------------------------

    def sync_top_scorers(
        self,
        *,
        competition_id: int,
        season: int,
    ) -> list[TopScorer]:
        """
        Synchronize competition top scorers.

        Example:

            service.sync_top_scorers(
                competition_id=39,
                season=2024,
            )

        Every top scorer is connected to:
            - Player
            - Team
            - CompetitionSeason
            - PlayerSeasonStatistic
            - PlayerTeam
            - TeamCompetition
        """

        if not competition_id or not season:
            raise ValueError(
                "competition_id and season are required."
            )

        response = self.provider.get_top_scorers(
            league=competition_id,
            season=season,
        )

        if not response.success:
            raise PlayerServiceError(
                "Top scorers request failed."
            )

        data = response.data

        if not isinstance(data, dict):
            raise PlayerServiceError(
                "Invalid top scorers response."
            )

        errors = data.get("errors")

        if errors:
            raise PlayerServiceError(
                f"API-Football top scorers error: {errors}"
            )

        rows = self._extract_rows(response)

        if not rows:
            return []

        # Ensure the competition season exists.
        competition_season = (
            CompetitionSeason.objects
            .filter(
                competition__provider_id=competition_id,
                season=season,
            )
            .select_related("competition")
            .first()
        )

        if not competition_season:
            competition_season = sync_competition_season(
                competition_id,
                season,
            )

        if not competition_season:
            raise PlayerServiceError(
                "Could not synchronize competition season."
            )

        top_scorers = []

        for index, row in enumerate(rows, start=1):

            try:
                scorer = self._sync_top_scorer(
                    row=row,
                    rank=index,
                    competition_season=competition_season,
                    competition_id=competition_id,
                    season=season,
                )

                if scorer:
                    top_scorers.append(scorer)

            except Exception:
                logger.exception(
                    "Failed to synchronize top scorer.",
                    extra={
                        "competition_id": competition_id,
                        "season": season,
                        "rank": index,
                    },
                )

        return top_scorers

    @transaction.atomic
    def _sync_top_scorer(
        self,
        *,
        row: dict[str, Any],
        rank: int,
        competition_season: CompetitionSeason,
        competition_id: int,
        season: int,
    ) -> TopScorer | None:
        """
        Synchronize one top scorer and all related records.
        """

        player_data = row.get("player") or {}

        if not isinstance(player_data, dict):
            return None

        statistics = row.get("statistics") or []

        if not isinstance(statistics, list) or not statistics:
            return None

        # API-Football normally supplies the player's
        # statistics for the requested competition.
        synced_scorers = []

        for statistic in statistics:

            if not isinstance(statistic, dict):
                continue

            league_data = statistic.get("league") or {}
            team_data = statistic.get("team") or {}

            if not isinstance(league_data, dict):
                league_data = {}

            if not isinstance(team_data, dict):
                team_data = {}

            provider_competition_id = self._to_int(
                league_data.get("id")
            ) or competition_id

            provider_season = self._to_int(
                league_data.get("season")
            ) or season

            # Never connect a scorer to the wrong competition.
            if (
                provider_competition_id != competition_id
                or provider_season != season
            ):
                continue

            provider_team_id = self._to_int(
                team_data.get("id")
            )

            if not provider_team_id:
                logger.warning(
                    "Top scorer has no team provider ID.",
                    extra={
                        "player": player_data.get("id"),
                        "competition": competition_id,
                    },
                )
                continue

            team = self._sync_top_scorer_team(
                team_data
            )

            if not team:
                continue

            # Synchronize the player and their complete
            # statistics using the existing player service.
            player = self._sync_player(
                row,
                competition_id=competition_id,
                season=season,
                requested_team_id=provider_team_id,
            )

            if not player:
                continue

            # Ensure the player-team relationship exists.
            games = statistic.get("games") or {}

            if not isinstance(games, dict):
                games = {}

            self._sync_player_team(
                player=player,
                team=team,
                competition_season=competition_season,
                position=games.get("position"),
                shirt_number=self._to_int(
                    games.get("number")
                ),
            )

            # Explicitly connect the team to this competition
            # and season.
            TeamCompetition.objects.update_or_create(
                team=team,
                competition=competition_season.competition,
                season=competition_season,
                defaults={
                    "is_active": True,
                    "provider_data": {
                        "source": "api-football-topscorers",
                        "team": team_data,
                        "league": league_data,
                    },
                },
            )

            goals = statistic.get("goals") or {}

            if not isinstance(goals, dict):
                goals = {}

            appearances = self._to_int(
                games.get("appearences")
                if games.get("appearences") is not None
                else games.get("appearances")
            )

            minutes = self._to_int(
                games.get("minutes")
            )

            scorer_defaults = {
                "rank": rank,
                "goals": self._to_int(
                    goals.get("total")
                ) or 0,
                "assists": self._to_int(
                    goals.get("assists")
                ) or 0,
                "appearances": appearances,
                "minutes": minutes,
                "penalty_goals": self._to_int(
                    (statistic.get("penalty") or {}).get("scored")
                ),
                "rating": self._to_decimal(
                    games.get("rating")
                ),
                "provider_data": {
                    "player": player_data,
                    "team": team_data,
                    "league": league_data,
                    "statistics": statistic,
                    "full_response": row,
                },
            }

            scorer, _ = TopScorer.objects.update_or_create(
                player=player,
                team=team,
                competition_season=competition_season,
                defaults=scorer_defaults,
            )

            synced_scorers.append(scorer)

        return synced_scorers[0] if synced_scorers else None

    def _sync_top_scorer_team(
        self,
        team_data: dict[str, Any],
    ) -> Team | None:
        """
        Ensure the top scorer's team exists in Tribe.

        The API-Football top scorers response contains
        the team ID, name and logo.
        """

        provider_id = self._to_int(
            team_data.get("id")
        )

        name = self._clean_string(
            team_data.get("name")
        )

        if not provider_id or not name:
            return None

        team, _ = Team.objects.update_or_create(
            provider_id=provider_id,
            defaults={
                "name": name,
                "logo_url": self._clean_string(
                    team_data.get("logo")
                ),
                "provider_data": team_data,
                "is_active": True,
            },
        )

        return team

    # ---------------------------------------------------------
    # PLAYER TEAM
    # ---------------------------------------------------------

    @transaction.atomic
    def _sync_player_team(
        self,
        *,
        player: Player,
        team: Team,
        competition_season: CompetitionSeason,
        position: str | None = None,
        shirt_number: int | None = None,
    ) -> PlayerTeam:

        relationship, _ = (
            PlayerTeam.objects.update_or_create(
                player=player,
                team=team,
                season=competition_season,
                defaults={
                    "position": self._clean_string(
                        position
                    ),
                    "shirt_number": shirt_number,
                    "is_current": (
                        competition_season.is_current
                        if hasattr(
                            competition_season,
                            "is_current",
                        )
                        else True
                    ),
                },
            )
        )

        return relationship

    # ---------------------------------------------------------
    # HELPERS
    # ---------------------------------------------------------

    @staticmethod
    def _extract_team(
        data: dict[str, Any],
    ) -> int | None:

        statistics = data.get(
            "statistics"
        )

        if isinstance(
            statistics,
            list,
        ):

            for statistic in statistics:

                if not isinstance(
                    statistic,
                    dict,
                ):
                    continue

                team = statistic.get(
                    "team"
                )

                if isinstance(
                    team,
                    dict,
                ):
                    team_id = PlayerService._to_int(
                        team.get("id")
                    )

                    if team_id:
                        return team_id

        team = data.get("team")

        if isinstance(
            team,
            dict,
        ):
            return PlayerService._to_int(
                team.get("id")
            )

        player = data.get("player")

        if isinstance(
            player,
            dict,
        ):
            team = player.get("team")

            if isinstance(
                team,
                dict,
            ):
                return PlayerService._to_int(
                    team.get("id")
                )

        return None

    @staticmethod
    def _extract_rows(
        response: ProviderResponse,
    ) -> list[dict[str, Any]]:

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

            if data.get("player"):
                return [data]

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
            return int(value)

        except (
            TypeError,
            ValueError,
        ):
            return None

    @staticmethod
    def _to_decimal(
        value: Any,
    ):

        if value is None:
            return None

        try:
            from decimal import Decimal

            return Decimal(
                str(value)
            )

        except (
            TypeError,
            ValueError,
        ):
            return None

    @staticmethod
    def _parse_date(
        value: Any,
    ) -> date | None:

        if not value:
            return None

        if isinstance(
            value,
            date,
        ):
            return value

        value = str(
            value
        ).strip()

        try:
            return date.fromisoformat(
                value[:10]
            )

        except ValueError:
            return None


def sync_players(
    **kwargs,
) -> list[Player]:

    service = PlayerService()

    return service.sync_players(
        **kwargs
    )


def sync_player(
    player_id: int,
    **kwargs,
) -> Player | None:

    service = PlayerService()

    return service.sync_player(
        player_id,
        **kwargs,
    )

def sync_top_scorers(
    *,
    competition_id: int,
    season: int,
) -> list[TopScorer]:

    service = PlayerService()

    return service.sync_top_scorers(
        competition_id=competition_id,
        season=season,
    )

def sync_top_assists(
    *,
    competition_id: int,
    season: int,
) -> list[Player]:

    service = PlayerService()

    return service.sync_top_assists(
        competition_id=competition_id,
        season=season,
    )