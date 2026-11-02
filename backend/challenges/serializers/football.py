from rest_framework import serializers

from challenges.models import (
    FootballPrediction,
    FootballPredictionAnswer,
)
from challenges.services.football.service import (
    FootballChallengeError,
    FootballChallengeService
)


class FootballPredictionSerializer(
    serializers.ModelSerializer
):
    class Meta:
        model = FootballPrediction

        fields = [
            "id",
            "challenge",
            "home_team",
            "away_team",
            "external_match_id",
            "kickoff_at",
            "allow_result",
            "allow_exact_score",
            "allow_both_teams_score",
            "allow_total_goals",
        ]

        read_only_fields = [
            "id",
            "challenge",
            "external_match_id",
        ]

class FootballPredictionAnswerSerializer(
    serializers.ModelSerializer
):
    class Meta:
        model = FootballPredictionAnswer

        fields = [
            "id",
            "prediction",
            "predicted_result",
            "predicted_home_score",
            "predicted_away_score",
            "predicted_total_goals",
            "submitted_at",
        ]

        read_only_fields = [
            "id",
            "submitted_at",
        ]

    def validate(self, attrs):
        prediction = attrs.get("prediction")

        predicted_result = attrs.get(
            "predicted_result"
        )

        home_score = attrs.get(
            "predicted_home_score"
        )

        away_score = attrs.get(
            "predicted_away_score"
        )

        if (
            prediction
            and not prediction.allow_result
            and predicted_result is not None
        ):
            raise serializers.ValidationError({
                "predicted_result": (
                    "Result prediction is not allowed "
                    "for this match."
                )
            })

        if (
            prediction
            and not prediction.allow_exact_score
            and (
                home_score is not None
                or away_score is not None
            )
        ):
            raise serializers.ValidationError({
                "predicted_home_score": (
                    "Exact score prediction is not "
                    "allowed for this match."
                )
            })

        if (
            home_score is not None
            and away_score is None
        ):
            raise serializers.ValidationError({
                "predicted_away_score": (
                    "Away score is required."
                )
            })

        if (
            away_score is not None
            and home_score is None
        ):
            raise serializers.ValidationError({
                "predicted_home_score": (
                    "Home score is required."
                )
            })

        return attrs

VALID_SELECTIONS = {
    "result",
    "exact_score",
    "total_goals",
    "both_teams_score",
}

class FootballChallengePreviewSerializer(
    serializers.Serializer
):
    match_id = serializers.IntegerField()

    selections = serializers.ListField(
        child=serializers.CharField(),
        allow_empty=False,
    )

    participation_mode = serializers.ChoiceField(
        choices=[
            ("free", "Free"),
            ("trbc", "TRBC"),
        ],
        default="free",
    )

    entry_amount = serializers.DecimalField(
        max_digits=24,
        decimal_places=8,
        required=False,
        allow_null=True,
    )

    predicted_result = serializers.ChoiceField(
        choices=[
            "home",
            "draw",
            "away",
        ],
        required=False,
        allow_null=True,
    )

    predicted_home_score = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_away_score = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_total_goals = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_both_teams_score = serializers.BooleanField(
        required=False,
        allow_null=True,
    )

    def validate_selections(self, value):
        value = list(dict.fromkeys(value))

        invalid = [
            item
            for item in value
            if item not in VALID_SELECTIONS
        ]

        if invalid:
            raise serializers.ValidationError(
                f"Unsupported prediction: {invalid[0]}"
            )

        return value

    def validate(self, attrs):
        selections = set(
            attrs.get("selections", [])
        )

        if not selections:
            raise serializers.ValidationError({
                "selections": (
                    "Select at least one prediction type."
                )
            })

        participation_mode = attrs.get(
            "participation_mode",
            "free",
        )

        entry_amount = attrs.get("entry_amount")

        # Validate the participation mode and entry amount.
        try:
            FootballChallengeService.validate_participation(
                participation_mode=participation_mode,
                entry_amount=entry_amount,
            )
        except FootballChallengeError as exc:
            raise serializers.ValidationError({
                "entry_amount": str(exc)
            })

        home = attrs.get(
            "predicted_home_score"
        )

        away = attrs.get(
            "predicted_away_score"
        )

        total = attrs.get(
            "predicted_total_goals"
        )

        # Exact score.
        if "exact_score" in selections:
            if home is None or away is None:
                raise serializers.ValidationError({
                    "predicted_home_score": (
                        "Both home and away scores are required."
                    )
                })

        elif home is not None or away is not None:
            raise serializers.ValidationError({
                "predicted_home_score": (
                    "Exact score prediction was supplied "
                    "but exact score selection is disabled."
                )
            })

        # Total goals.
        if "total_goals" in selections:
            if total is None:
                raise serializers.ValidationError({
                    "predicted_total_goals": (
                        "A total-goals prediction is required."
                    )
                })

        elif total is not None:
            raise serializers.ValidationError({
                "predicted_total_goals": (
                    "Total-goals prediction was supplied "
                    "but total goals selection is disabled."
                )
            })

        # Match result.
        if "result" in selections:
            if attrs.get("predicted_result") is None:
                raise serializers.ValidationError({
                    "predicted_result": (
                        "A match result prediction is required."
                    )
                })

        elif attrs.get("predicted_result") is not None:
            raise serializers.ValidationError({
                "predicted_result": (
                    "Result prediction is disabled."
                )
            })

        # Both teams to score.
        if "both_teams_score" in selections:
            if (
                attrs.get(
                    "predicted_both_teams_score"
                ) is None
            ):
                raise serializers.ValidationError({
                    "predicted_both_teams_score": (
                        "Choose Yes or No."
                    )
                })

        elif attrs.get(
            "predicted_both_teams_score"
        ) is not None:
            raise serializers.ValidationError({
                "predicted_both_teams_score": (
                    "Both-teams-to-score prediction "
                    "is disabled."
                )
            })

        # Exact score and total goals must agree.
        if (
            "exact_score" in selections
            and "total_goals" in selections
            and home is not None
            and away is not None
            and total is not None
        ):
            expected_total = home + away

            if total != expected_total:
                raise serializers.ValidationError({
                    "predicted_total_goals": (
                        f"Total goals must be {expected_total} "
                        f"for a {home}-{away} prediction."
                    )
                })

        return attrs

class FootballChallengeCreateSerializer(
    serializers.Serializer
):
    title = serializers.CharField(
        max_length=200
    )

    description = serializers.CharField(
        required=False,
        allow_blank=True,
    )

    match_id = serializers.IntegerField()

    selections = serializers.ListField(
        child=serializers.CharField(),
        allow_empty=False,
    )

    max_participants = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=1,
    )

    min_participants = serializers.IntegerField(
        required=False,
        min_value=1,
        default=1,
    )

    starts_at = serializers.DateTimeField(
        required=False,
        allow_null=True,
    )

    ends_at = serializers.DateTimeField(
        required=False,
        allow_null=True,
    )

    difficulty = serializers.ChoiceField(
        choices=[
            "easy",
            "medium",
            "hard",
        ],
        required=False,
        default="medium",
    )

    predicted_result = serializers.ChoiceField(
        choices=[
            "home",
            "draw",
            "away",
        ],
        required=False,
        allow_null=True,
    )

    participation_mode = serializers.ChoiceField(
        choices=[
            ("free", "Free"),
            ("trbc", "TRBC"),
        ],
        default="free",
    )

    entry_amount = serializers.DecimalField(
        max_digits=24,
        decimal_places=8,
        required=False,
        allow_null=True,
    )

    predicted_home_score = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_away_score = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_total_goals = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_both_teams_score = serializers.BooleanField(
        required=False,
        allow_null=True,
    )

    def validate_selections(self, value):
        value = list(dict.fromkeys(value))

        invalid = [
            item
            for item in value
            if item not in VALID_SELECTIONS
        ]

        if invalid:
            raise serializers.ValidationError(
                f"Unsupported prediction: {invalid[0]}"
            )

        return value

    def validate(self, attrs):
        selections = set(
            attrs.get("selections", [])
        )

        result = attrs.get(
            "predicted_result"
        )

        home_score = attrs.get(
            "predicted_home_score"
        )

        away_score = attrs.get(
            "predicted_away_score"
        )

        total_goals = attrs.get(
            "predicted_total_goals"
        )

        both_teams_score = attrs.get(
            "predicted_both_teams_score"
        )

        # -------------------------------------------------
        # RESULT
        # -------------------------------------------------

        if "result" in selections:
            if result is None:
                raise serializers.ValidationError({
                    "predicted_result": (
                        "A match result prediction "
                        "is required."
                    )
                })

        elif result is not None:
            raise serializers.ValidationError({
                "predicted_result": (
                    "Result prediction was supplied "
                    "but result selection is disabled."
                )
            })

        # -------------------------------------------------
        # EXACT SCORE
        # -------------------------------------------------

        has_home_score = (
            home_score is not None
        )

        has_away_score = (
            away_score is not None
        )

        if "exact_score" in selections:

            if not has_home_score or not has_away_score:
                raise serializers.ValidationError({
                    "predicted_home_score": (
                        "Both home and away scores "
                        "are required."
                    )
                })

        elif has_home_score or has_away_score:
            raise serializers.ValidationError({
                "predicted_home_score": (
                    "Exact score prediction was supplied "
                    "but exact score selection is disabled."
                )
            })

        # -------------------------------------------------
        # TOTAL GOALS
        # -------------------------------------------------

        if "total_goals" in selections:

            if total_goals is None:
                raise serializers.ValidationError({
                    "predicted_total_goals": (
                        "A total-goals prediction "
                        "is required."
                    )
                })

        elif total_goals is not None:
            raise serializers.ValidationError({
                "predicted_total_goals": (
                    "Total-goals prediction was supplied "
                    "but total goals selection is disabled."
                )
            })

        # -------------------------------------------------
        # BOTH TEAMS TO SCORE
        # -------------------------------------------------

        if "both_teams_score" in selections:

            if both_teams_score is None:
                raise serializers.ValidationError({
                    "predicted_both_teams_score": (
                        "Choose Yes or No."
                    )
                })

        elif both_teams_score is not None:
            raise serializers.ValidationError({
                "predicted_both_teams_score": (
                    "BTTS prediction was supplied "
                    "but BTTS selection is disabled.")
                })

        # -------------------------------------------------
        # EXACT SCORE ↔ TOTAL GOALS
        # -------------------------------------------------

        if (
            "exact_score" in selections
            and "total_goals" in selections
            and home_score is not None
            and away_score is not None
            and total_goals is not None
        ):
            expected_total = (
                home_score + away_score
            )

            if total_goals != expected_total:
                raise serializers.ValidationError({
                    "predicted_total_goals": (
                        f"Total goals must be "
                        f"{expected_total} for a "
                        f"{home_score}-{away_score} "
                        f"prediction."
                    )
                })

        return attrs

class SubmitFootballPredictionSerializer(
    serializers.Serializer
):
    challenge_id = serializers.IntegerField()

    predicted_result = serializers.ChoiceField(
        choices=[
            "home",
            "draw",
            "away",
        ],
        required=False,
        allow_null=True,
    )

    predicted_home_score = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_away_score = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_total_goals = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0,
        max_value=30,
    )

    predicted_both_teams_score = serializers.BooleanField(
        required=False,
        allow_null=True,
    )

    metadata = serializers.JSONField(
        required=False,
        default=dict,
    )

    def validate(self, attrs):

        result = attrs.get(
            "predicted_result"
        )

        home_score = attrs.get(
            "predicted_home_score"
        )

        away_score = attrs.get(
            "predicted_away_score"
        )

        total_goals = attrs.get(
            "predicted_total_goals"
        )

        both_teams_score = attrs.get(
            "predicted_both_teams_score"
        )

        if (
            home_score is not None
            and away_score is None
        ):
            raise serializers.ValidationError({
                "predicted_away_score": (
                    "Away score is required."
                )
            })

        if (
            away_score is not None
            and home_score is None
        ):
            raise serializers.ValidationError({
                "predicted_home_score": (
                    "Home score is required."
                )
            })

        has_result = result is not None

        has_exact_score = (
            home_score is not None
            and away_score is not None
        )

        has_total_goals = (
            total_goals is not None
        )

        has_both_teams_score = (
            both_teams_score is not None
        )

        if not any([
            has_result,
            has_exact_score,
            has_total_goals,
            has_both_teams_score,
        ]):
            raise serializers.ValidationError(
                "Submit at least one prediction."
            )

        if (
            has_exact_score
            and has_total_goals
            and (
                home_score + away_score
                != total_goals
            )
        ):
            raise serializers.ValidationError({
                "predicted_total_goals": (
                    "Total goals must equal the "
                    "combined home and away score."
                )
            })

        return attrs