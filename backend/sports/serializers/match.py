from rest_framework import serializers

from sports.models import (
    Match,
    MatchEvent,
    MatchLineup,
    MatchLineupPlayer,
    MatchTeamStatistics,
)

from .team import TeamListSerializer
from .competition import CompetitionListSerializer
from .player import PlayerListSerializer


class MatchEventSerializer(serializers.ModelSerializer):
    player = PlayerListSerializer(read_only=True)
    assist_player = PlayerListSerializer(read_only=True)
    team = TeamListSerializer(read_only=True)

    is_goal = serializers.SerializerMethodField()
    is_card = serializers.SerializerMethodField()
    is_substitution = serializers.SerializerMethodField()
    is_var = serializers.SerializerMethodField()

    display_minute = serializers.ReadOnlyField()

    class Meta:
        model = MatchEvent

        fields = [
            "id",
            "provider_id",
            "provider_key",

            "minute",
            "extra_minute",
            "display_minute",

            "event_type",
            "detail",
            "comments",

            "team",
            "player",
            "assist_player",

            "goal_type",
            "is_goal",
            "is_penalty_goal",
            "is_own_goal",

            "card_type",
            "is_card",

            "player_in",
            "player_out",
            "is_substitution",

            "var_type",
            "is_var",

            "provider_data",
        ]

    def get_is_goal(self, obj):
        return obj.event_type == MatchEvent.EventType.GOAL

    def get_is_card(self, obj):
        return obj.event_type == MatchEvent.EventType.CARD

    def get_is_substitution(self, obj):
        return (
            obj.event_type
            == MatchEvent.EventType.SUBSTITUTION
        )

    def get_is_var(self, obj):
        return obj.event_type == MatchEvent.EventType.VAR


class MatchStatisticSerializer(serializers.ModelSerializer):
    team = TeamListSerializer(read_only=True)

    class Meta:
        model = MatchTeamStatistics

        fields = [
            "id",
            "provider_id",
            "team",

            "shots_total",
            "shots_on_target",
            "shots_off_target",
            "shots_blocked",
            "shots_inside_box",
            "shots_outside_box",

            "big_chances",
            "big_chances_missed",

            "possession",

            "passes_total",
            "passes_accurate",
            "pass_accuracy",

            "key_passes",
            "crosses",
            "crosses_accurate",

            "tackles",
            "interceptions",
            "clearances",
            "blocked_shots",

            "fouls",
            "yellow_cards",
            "red_cards",

            "offsides",
            "corners",
            "free_kicks",

            "penalties",
            "penalties_scored",

            "goalkeeper_saves",
            "goals_conceded",

            "expected_goals",

            "last_provider_sync",
            "provider_data",
        ]


class MatchLineupPlayerSerializer(serializers.ModelSerializer):
    player = PlayerListSerializer(read_only=True)

    class Meta:
        model = MatchLineupPlayer

        fields = [
            "id",
            "player",
            "player_provider_id",

            "number",
            "position",
            "position_detail",
            "grid_position",

            "starter",
            "substitute",
            "captain",

            "minutes_played",
            "rating",

            "substituted_in_minute",
            "substituted_out_minute",

            "injured",
            "offsides",

            "shots_total",
            "shots_on_target",

            "goals",
            "assists",

            "passes",
            "key_passes",

            "tackles",
            "grid",
            "interceptions",
            "clearances",

            "fouls_committed",
            "fouls_drawn",

            "yellow_cards",
            "red_cards",

            "provider_data",
        ]


class MatchLineupSerializer(serializers.ModelSerializer):
    team = TeamListSerializer(read_only=True)

    players = MatchLineupPlayerSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = MatchLineup

        fields = [
            "id",
            "provider_id",

            "team",

            "formation",

            "coach_name",
            "coach_provider_id",

            "confirmed",

            "players",

            "provider_data",
        ]


class MatchListSerializer(serializers.ModelSerializer):
    homeTeam = TeamListSerializer(
        source="home_team",
        read_only=True,
    )

    awayTeam = TeamListSerializer(
        source="away_team",
        read_only=True,
    )

    competition = CompetitionListSerializer(
        read_only=True,
    )

    score = serializers.SerializerMethodField()

    live_clock = serializers.SerializerMethodField()

    class Meta:
        model = Match

        fields = [
            "id",
            "provider_id",

            "homeTeam",
            "awayTeam",
            "competition",

            "kickoff_at",
            "timezone",

            "status",
            "status_short",
            "status_long",

            "elapsed_minutes",
            "elapsed_extra",

            "last_provider_sync",

            "live_clock",

            "home_score",
            "away_score",

            "home_half_score",
            "away_half_score",

            "home_extra_score",
            "away_extra_score",

            "home_penalty_score",
            "away_penalty_score",

            "score",

            "is_live",
            "is_finished",
            "is_postponed",
        ]

    def get_score(self, obj):
        return {
            "home": obj.home_score,
            "away": obj.away_score,
        }

    def get_live_clock(self, obj):
        running_statuses = {
            Match.Status.FIRST_HALF,
            Match.Status.SECOND_HALF,
            Match.Status.EXTRA_TIME,
        }

        running = (
            obj.is_live
            and obj.status in running_statuses
        )

        return {
            "running": running,
            "minute": obj.elapsed_minutes,
            "extra": obj.elapsed_extra,
            "synced_at": obj.last_provider_sync,
        }


class MatchSerializer(MatchListSerializer):
    events = MatchEventSerializer(
        many=True,
        read_only=True,
    )

    statistics = MatchStatisticSerializer(
        source="team_statistics",
        many=True,
        read_only=True,
    )

    lineups = MatchLineupSerializer(
        many=True,
        read_only=True,
    )

    class Meta(MatchListSerializer.Meta):
        fields = MatchListSerializer.Meta.fields + [
            "match_type",
            "round_name",
            "group_name",

            "venue_name",
            "venue_city",
            "referee",

            "events",
            "statistics",
            "lineups",
        ]