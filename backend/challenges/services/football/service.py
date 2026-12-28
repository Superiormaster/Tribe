from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Any

from django.conf import settings
from django.utils import timezone
from django.utils.text import slugify
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError

from challenges.services.entry import (
    enter_challenge,
)

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeResult,
    ChallengeSeason,
    ChallengeStats,
    FootballPrediction,
    FootballPredictionAnswer,
)
from sports.models import Match

from .config import (
    FOOTBALL_SELECTION_RULES,
    FOOTBALL_SELECTION_ORDER,
    FOOTBALL_PARTICIPATION_MODES,
    FOOTBALL_REWARD_LIMITS,
    get_selection_rule,
    get_participation_mode,
    get_entry_limits,
    get_reward_limits,
    get_effective_multiplier,
    calculate_trbc_reward,
    calculate_max_points,
    get_public_football_rules,
)

class FootballChallengeError(Exception):
    pass


class FootballChallengeService:

    @staticmethod
    def _make_slug_candidate(
        title: str,
        counter: int = 1,
    ) -> str:
        base_slug = slugify(title)
    
        if not base_slug:
            base_slug = "football-challenge"
    
        if counter == 1:
            return base_slug
    
        return f"{base_slug}-{counter}"

    @staticmethod
    def get_available_matches(
        *,
        fixture_date: date | None = None,
        competition_id: int | None = None,
    ):
        now = timezone.now()
    
        queryset = (
            Match.objects
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .filter(
                kickoff_at__gt=now,
                competition__is_popular=True,
                is_finished=False,
                is_live=False,
                status__in=[
                    Match.Status.TBD,
                    Match.Status.NOT_STARTED,
                ],
            )
            .order_by("kickoff_at", "id")
        )
    
        # Only restrict to one date when the caller explicitly
        # requests a particular date.
        if fixture_date is not None:
            queryset = queryset.filter(
                kickoff_at__date=fixture_date
            )
    
        if competition_id is not None:
            queryset = queryset.filter(
                competition__provider_id=competition_id
            )
    
        return queryset

    @staticmethod
    def get_match(match_id):

        try:
            return (
                Match.objects
                .select_related(
                    "home_team",
                    "away_team",
                    "competition",
                    "season",
                )
                .get(id=match_id)
            )

        except Match.DoesNotExist:
            raise FootballChallengeError(
                "Football match not found."
            )

    @staticmethod
    def get_available_selections(*, match):
        selections = []
    
        for selection_type in FOOTBALL_SELECTION_ORDER:
            rule = get_selection_rule(selection_type)
    
            selections.append({
                "type": selection_type,
                "label": rule["label"],
                "description": rule["description"],
                "points": str(rule["points"]),
                "bonus_points": str(
                    rule.get("bonus_points", Decimal("0"))
                ),
                "base_multiplier": str(
                    rule["base_multiplier"]
                ),
                "effective_multiplier": str(
                    get_effective_multiplier(selection_type)
                ),
                "available": True,
            })
    
        return selections

    @classmethod
    def preview(
        cls,
        *,
        match_id,
        selections,
        participation_mode="free",
        entry_amount=None,
        predicted_result=None,
        predicted_home_score=None,
        predicted_away_score=None,
        predicted_total_goals=None,
        predicted_both_teams_score=None,
    ):
        match = cls.get_match(match_id)
    
        cls.validate_match_for_creation(match)
    
        selections = cls.normalize_selections(
            selections
        )
    
        cls.validate_selections(
            selections
        )
    
        entry_amount = cls.validate_participation(
            participation_mode=participation_mode,
            entry_amount=entry_amount,
        )
    
        cls.validate_prediction_values(
            selections=selections,
            predicted_result=predicted_result,
            predicted_home_score=predicted_home_score,
            predicted_away_score=predicted_away_score,
            predicted_total_goals=predicted_total_goals,
            predicted_both_teams_score=predicted_both_teams_score,
        )
    
        selection_data = []

        for selection in selections:
            rule = get_selection_rule(selection)

            multiplier = get_effective_multiplier(
                selection
            )

            selection_data.append({
                "type": selection,
                "label": rule["label"],
                "description": rule["description"],
                "points": str(rule["points"]),
                "bonus_points": str(
                    rule.get(
                        "bonus_points",
                        Decimal("0"),
                    )
                ),
                "base_multiplier": str(
                    rule["base_multiplier"]
                ),
                "effective_multiplier": str(
                    multiplier
                ),
            })

        # -------------------------------------------------
        # ONE COMBINED REWARD FOR THE ENTIRE ENTRY
        # -------------------------------------------------

        if participation_mode == "trbc":
            try:
                reward_calculation = calculate_trbc_reward(
                    entry_amount=entry_amount,
                    selection_type=selections,
                )
            except ValueError as exc:
                raise FootballChallengeError(
                    str(exc)
                ) from exc

            potential_reward = (
                reward_calculation["potential_reward"]
            )

            potential_gain = (
                reward_calculation["potential_gain"]
            )

            combined_multiplier = (
                reward_calculation["combined_multiplier"]
            )

            reward_was_capped = (
                reward_calculation["reward_was_capped"]
            )

        else:
            potential_reward = Decimal("0.00")
            potential_gain = Decimal("0.00")
            combined_multiplier = Decimal("0.00")
            reward_was_capped = False

        reward_preview = {
            "entry_amount": str(entry_amount),
            "currency": "TRBC",
            "selection_count": len(selections),
            "combined_multiplier": str(
                combined_multiplier
            ),
            "potential_reward": str(
                potential_reward
            ),
            "potential_gain": str(
                potential_gain
            ),
            "reward_was_capped": reward_was_capped,
            "requires_all_selected_predictions_correct": (
                participation_mode == "trbc"
            ),
            "reward_is_guaranteed": False,
            "reward_condition": (
                "All selected predictions must be correct."
                if participation_mode == "trbc"
                else "Free participation does not earn TRBC."
            ),
        }
  
        if participation_mode == "free":
            potential_reward = Decimal("0.00")
    
        return {
            "currency": "TRBC",
    
            "match": cls.serialize_match(match),
    
            "participation": {
                "mode": participation_mode,
                "label": get_participation_mode(
                    participation_mode
                )["label"],
                "entry_amount": str(entry_amount),
                "earns_trbc": (
                    participation_mode == "trbc"
                ),
            },
    
            "selections": selection_data,
    
            "prediction": {
                "result": predicted_result,
                "home_score": predicted_home_score,
                "away_score": predicted_away_score,
                "total_goals": predicted_total_goals,
                "both_teams_score": (
                    predicted_both_teams_score
                ),
            },
    
            "reward_preview": reward_preview,
    
            "entry_limits": {
                "min": str(
                    FOOTBALL_REWARD_LIMITS["min_entry"]
                ),
                "max": str(
                    FOOTBALL_REWARD_LIMITS["max_entry"]
                ),
            },
    
            "reward_limits": {
                "min": str(
                    FOOTBALL_REWARD_LIMITS["min_reward"]
                ),
                "max": str(
                    FOOTBALL_REWARD_LIMITS["max_reward"]
                ),
            },
    
            "maximum_points": str(
                calculate_max_points(selections)
            ),
    
            "trbc_reward_requires_all_correct": True,
        }

    @staticmethod
    def validate_prediction_values(
        *,
        selections,
        predicted_result=None,
        predicted_home_score=None,
        predicted_away_score=None,
        predicted_total_goals=None,
        predicted_both_teams_score=None,
    ):
        if "result" in selections:
            if predicted_result not in {
                "home",
                "draw",
                "away",
            }:
                raise FootballChallengeError(
                    "Choose a valid match result."
                )
    
        elif predicted_result is not None:
            raise FootballChallengeError(
                "Match result prediction is not enabled."
            )
    
        if "exact_score" in selections:
            if (
                predicted_home_score is None
                or predicted_away_score is None
            ):
                raise FootballChallengeError(
                    "Both home and away scores are required."
                )
    
            if (
                predicted_home_score < 0
                or predicted_away_score < 0
            ):
                raise FootballChallengeError(
                    "Scores cannot be negative."
                )
    
            if (
                predicted_home_score > 30
                or predicted_away_score > 30
            ):
                raise FootballChallengeError(
                    "The predicted score is too high."
                )
    
        elif (
            predicted_home_score is not None
            or predicted_away_score is not None
        ):
            raise FootballChallengeError(
                "Exact score prediction is not enabled."
            )
    
        if "total_goals" in selections:
            if predicted_total_goals is None:
                raise FootballChallengeError(
                    "A total-goals prediction is required."
                )
    
            if predicted_total_goals < 0:
                raise FootballChallengeError(
                    "Total goals cannot be negative."
                )
    
            if predicted_total_goals > 30:
                raise FootballChallengeError(
                    "The predicted total goals is too high."
                )
    
        elif predicted_total_goals is not None:
            raise FootballChallengeError(
                "Total goals prediction is not enabled."
            )
    
        if "both_teams_score" in selections:
            if predicted_both_teams_score is None:
                raise FootballChallengeError(
                    "Choose whether both teams will score."
                )
    
        elif predicted_both_teams_score is not None:
            raise FootballChallengeError(
                "Both-teams-to-score prediction is not enabled."
            )

    @staticmethod
    def validate_participation(
        *,
        participation_mode,
        entry_amount=None,
    ):
        mode_config = get_participation_mode(
            participation_mode
        )
    
        if mode_config is None:
            raise FootballChallengeError(
                "Choose a valid participation mode."
            )
    
        if participation_mode == "free":
            if entry_amount not in (None, "", 0, Decimal("0")):
                raise FootballChallengeError(
                    "Free participation does not require an entry amount."
                )
    
            return Decimal("0")
    
        if participation_mode != "trbc":
            raise FootballChallengeError(
                "Unsupported participation mode."
            )
    
        if entry_amount is None:
            raise FootballChallengeError(
                "An entry amount is required for TRBC participation."
            )
    
        try:
            amount = Decimal(str(entry_amount))
        except Exception:
            raise FootballChallengeError(
                "Enter a valid TRBC amount."
            )
    
        if not amount.is_finite():
            raise FootballChallengeError(
                "Enter a valid TRBC amount."
            )
    
        limits = get_entry_limits()
    
        if not (
            limits["min_entry"]
            <= amount
            <= limits["max_entry"]
        ):
            raise FootballChallengeError(
                f"TRBC entry must be between "
                f"{limits['min_entry']} and "
                f"{limits['max_entry']} TRBC."
            )
    
        if amount.as_tuple().exponent < -8:
            raise FootballChallengeError(
                "TRBC entry supports at most 8 decimal places."
            )
    
        return amount

    @classmethod
    @transaction.atomic
    def create_challenge(
        cls,
        *,
        user,
        title,
        match_id,
        selections,
        predicted_result=None,
        predicted_home_score=None,
        predicted_away_score=None,
        predicted_total_goals=None,
        predicted_both_teams_score=None,
        max_participants=None,
        min_participants=1,
        starts_at=None,
        ends_at=None,
        description="",
        participation_mode="free",
        entry_amount=None,
        difficulty=Challenge.DIFFICULTY_MEDIUM,
    ):

        match = (
            Match.objects
            .select_for_update(of=("self",))
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .get(id=match_id)
        )

        cls.validate_match_for_creation(
            match
        )

        entry_amount = cls.validate_participation(
            participation_mode=participation_mode,
            entry_amount=entry_amount,
        )

        selections = cls.normalize_selections(
            selections
        )

        cls.validate_selections(
            selections
        )

        maximum_points = calculate_max_points(
            selections
        )

        if max_participants is not None:

            if max_participants < 1:
                raise FootballChallengeError(
                    "Maximum participants must be at least 1."
                )

            if (
                min_participants
                and min_participants > max_participants
            ):
                raise FootballChallengeError(
                    "Minimum participants cannot exceed maximum participants."
                )

        now = timezone.now()

        if starts_at is None:
            starts_at = now

        if ends_at is None:
            ends_at = match.kickoff_at

        if ends_at <= starts_at:
            raise FootballChallengeError(
                "Challenge end time must be after its start time."
            )

        slug_counter = 1

        while True:
            slug = cls._make_slug_candidate(
                title,
                slug_counter,
            )

            try:
                with transaction.atomic():
                    challenge = Challenge.objects.create(
                        title=title,
                        slug=slug,
                        description=description,
                        challenge_type=Challenge.TYPE_FOOTBALL,
                        difficulty=difficulty,
                        status=Challenge.STATUS_UPCOMING,

                        entry_fee=entry_amount,
                        prize_pool=Decimal("0"),
                        awards_reputation=True,

                        max_participants=max_participants,
                        min_participants=min_participants,

                        starts_at=starts_at,
                        ends_at=ends_at,

                        created_by=user,

                        external_provider="sports",
                        external_id=str(match.provider_id),

                        scoring_config={
                            "selection_types": selections,
                            "maximum_points": str(
                                maximum_points
                            ),
                            "selection_rules": {
                                selection: {
                                    "points": str(
                                        FOOTBALL_SELECTION_RULES[
                                            selection
                                        ]["points"]
                                    ),
                                    "bonus_points": str(
                                        FOOTBALL_SELECTION_RULES[
                                            selection
                                        ].get(
                                            "bonus_points",
                                            Decimal("0"),
                                        )
                                    ),
                                    "base_multiplier": str(
                                        FOOTBALL_SELECTION_RULES[
                                            selection
                                        ]["base_multiplier"]
                                    ),
                                }
                                for selection in selections
                            },
                            "trbc_reward_requires_all_correct": True,
                        },

                        metadata={
                            "football": True,
                            "match_id": match.id,
                            "provider_match_id": match.provider_id,
                            "participation_mode": participation_mode,
                            "entry_amount": str(entry_amount),
                        },
                    )

                # Successfully created the challenge.
                break

            except IntegrityError as exc:
                if "slug" not in str(exc).lower():
                    raise

                slug_counter += 1

                if slug_counter > 100:
                    raise FootballChallengeError(
                        "Unable to generate a unique challenge slug."
                    ) from exc

        prediction = (
            FootballPrediction.objects.create(
                challenge=challenge,
                match=match,

                allow_result=(
                    "result" in selections
                ),

                allow_exact_score=(
                    "exact_score" in selections
                ),

                allow_both_teams_score=(
                    "both_teams_score" in selections
                ),

                allow_total_goals=(
                    "total_goals" in selections
                ),

                metadata={
                    "selection_types": selections,
                    "maximum_points": str(
                        maximum_points
                    ),
                },
            )
        )

        if participation_mode == "trbc":
    
            entry = enter_challenge(
                user=user,
                challenge_id=challenge.id,
                entry_fee=entry_amount,
            )
        
        else:
      
            entry = ChallengeEntry.objects.create(
                challenge=challenge,
                user=user,
                entry_fee=Decimal("0"),
                status=ChallengeEntry.STATUS_ACTIVE,
                metadata={
                    "participation_mode": "free",
                },
            )
  
        entry_metadata = dict(entry.metadata or {})
        entry_metadata["participation_mode"] = participation_mode
        entry.metadata = entry_metadata
        
        entry.save(
            update_fields=[
                "metadata",
                "updated_at",
            ]
        )
        
        if participation_mode == "trbc":
        
            challenge.prize_pool = Decimal("0")
        
            challenge.save(
                update_fields=[
                    "prize_pool",
                    "updated_at",
                ]
            )
  
        answer = cls.submit_prediction(
            user=user,
            challenge_id=challenge.id,
            predicted_result=predicted_result,
            predicted_home_score=predicted_home_score,
            predicted_away_score=predicted_away_score,
            predicted_total_goals=predicted_total_goals,
            predicted_both_teams_score=predicted_both_teams_score,
        )

        return challenge, prediction, entry, answer

    @classmethod
    @transaction.atomic
    def delete_completed_challenge(
        cls,
        *,
        user,
        challenge_id,
    ):
        try:
            challenge = (
                Challenge.objects
                .select_for_update()
                .get(
                    id=challenge_id,
                    created_by=user,
                    challenge_type=Challenge.TYPE_FOOTBALL,
                )
            )

        except Challenge.DoesNotExist:
            raise FootballChallengeError(
                "Football bet not found or you are not authorized to delete it."
            )

        prediction = (
            FootballPrediction.objects
            .select_for_update()
            .select_related("match")
            .filter(challenge=challenge)
            .first()
        )

        if prediction is None or prediction.match is None:
            raise FootballChallengeError(
                "The football match linked to this bet was not found."
            )

        match = prediction.match

        # Require a successful provider sync.
        if match.last_provider_sync is None:
            raise FootballChallengeError(
                "This match has not been synced yet."
            )

        # Require a completed match.
        if not (
            match.is_finished
            or match.status == Match.Status.FINISHED
        ):
            raise FootballChallengeError(
                "You can only delete a bet after its match has finished."
            )

        # Require final scores.
        if (
            match.home_score is None
            or match.away_score is None
        ):
            raise FootballChallengeError(
                "Final match scores are not available yet."
            )

        # Require completed settlement.
        if challenge.status != Challenge.STATUS_COMPLETED:
            raise FootballChallengeError(
                "This bet has not completed settlement yet."
            )

        # Delete dependent prediction answers first because
        # FootballPredictionAnswer.prediction uses PROTECT.
        answers = FootballPredictionAnswer.objects.filter(
            prediction__challenge=challenge,
        )

        answers.delete()

        # Delete challenge entries and their dependent records.
        entries = ChallengeEntry.objects.filter(
            challenge=challenge,
        )

        entries.delete()

        # Delete the challenge. FootballPrediction uses CASCADE.
        challenge.delete()

        return {
            "success": True,
            "message": "Completed football bet deleted successfully.",
            "challenge_id": challenge_id,
        }

    @classmethod
    @transaction.atomic
    def sync_challenge_status(
        cls,
        challenge,
    ):
        """
        Synchronize a football challenge's status
        from its associated match.

        Lifecycle:

            upcoming -> live -> completed
        """

        prediction = (
            challenge
            .football_predictions
            .select_related("match")
            .first()
        )

        if prediction is None:
            return challenge

        match = prediction.match

        # Never change cancelled challenges here.
        if challenge.status == Challenge.STATUS_CANCELLED:
            return challenge

        # Match finished
        if (
            match.is_finished
            or match.status == Match.Status.FINISHED
        ):

            from challenges.services.football.settlement import (
                settle_football_challenge,
            )
        
            return settle_football_challenge(
                challenge_id=challenge.id,
            )

        # Match has started but is not finished
        if (
            match.is_live
            or match.status
            in {
                Match.Status.FIRST_HALF,
                Match.Status.HALF_TIME,
                Match.Status.SECOND_HALF,
                Match.Status.EXTRA_TIME,
                Match.Status.BREAK,
                Match.Status.PENALTY,
            }
        ):
            if challenge.status != Challenge.STATUS_LIVE:
                challenge.status = (
                    Challenge.STATUS_LIVE
                )

                challenge.save(
                    update_fields=[
                        "status",
                        "updated_at",
                    ]
                )

            return challenge

        # Kickoff time has passed but provider has not
        # marked the match live yet.
        if (
            match.kickoff_at
            and timezone.now() >= match.kickoff_at
        ):
            if challenge.status != Challenge.STATUS_LIVE:
                challenge.status = (
                    Challenge.STATUS_LIVE
                )

                challenge.save(
                    update_fields=[
                        "status",
                        "updated_at",
                    ]
                )

            return challenge

        # Match has not started.
        if challenge.status != Challenge.STATUS_UPCOMING:
            challenge.status = (
                Challenge.STATUS_UPCOMING
            )

            challenge.save(
                update_fields=[
                    "status",
                    "updated_at",
                ]
            )

        return challenge

    @staticmethod
    def evaluate_prediction_answer(answer, match):
        """
        Evaluate every selected prediction against the final score.
    
        Correct selections earn their configured points.
    
        all_correct is True only when every selected prediction
        is correct. It is False when any selected prediction is
        incorrect.
    
        If the final score is unavailable, the answer cannot
        be evaluated.
        """
    
        if (
            match.home_score is None
            or match.away_score is None
        ):
            return {
                "result": None,
                "exact_score": None,
                "total_goals": None,
                "both_teams_score": None,
                "points": Decimal("0"),
                "all_correct": False,
                "evaluated": False,
            }
    
        actual_home = match.home_score
        actual_away = match.away_score
        actual_total = actual_home + actual_away
    
        if actual_home > actual_away:
            actual_result = "home"
        elif actual_home < actual_away:
            actual_result = "away"
        else:
            actual_result = "draw"
    
        actual_btts = actual_home > 0 and actual_away > 0
    
        selection_types = answer.metadata.get(
            "selection_types",
            [],
        )
    
        if not selection_types:
            selection_types = answer.prediction.metadata.get(
                "selection_types",
                [],
            )
    
        results = {
            "result": None,
            "exact_score": None,
            "total_goals": None,
            "both_teams_score": None,
            "points": Decimal("0"),
            "all_correct": False,
            "evaluated": True,
        }
    
        selected_outcomes = []
    
        # Match Result
        if "result" in selection_types:
            won = answer.predicted_result == actual_result
    
            results["result"] = won
            selected_outcomes.append(won)
    
            if won:
                results["points"] += (
                    FOOTBALL_SELECTION_RULES["result"]["points"]
                )
    
        # Exact Score
        if "exact_score" in selection_types:
            won = (
                answer.predicted_home_score == actual_home
                and answer.predicted_away_score == actual_away
            )
    
            results["exact_score"] = won
            selected_outcomes.append(won)
    
            if won:
                rule = FOOTBALL_SELECTION_RULES["exact_score"]
    
                results["points"] += rule["points"]
                results["points"] += rule.get(
                    "bonus_points",
                    Decimal("0"),
                )
    
        # Total Goals
        if "total_goals" in selection_types:
            predicted_total = answer.metadata.get(
                "predicted_total_goals"
            )
    
            won = (
                predicted_total is not None
                and int(predicted_total) == actual_total
            )
    
            results["total_goals"] = won
            selected_outcomes.append(won)
    
            if won:
                results["points"] += (
                    FOOTBALL_SELECTION_RULES["total_goals"]["points"]
                )
    
        # Both Teams To Score
        if "both_teams_score" in selection_types:
            predicted_btts = answer.metadata.get(
                "predicted_both_teams_score"
            )
    
            won = (
                isinstance(predicted_btts, bool)
                and predicted_btts == actual_btts
            )
    
            results["both_teams_score"] = won
            selected_outcomes.append(won)
    
            if won:
                results["points"] += (
                    FOOTBALL_SELECTION_RULES[
                        "both_teams_score"
                    ]["points"]
                )
    
        results["all_correct"] = (
            bool(selected_outcomes)
            and all(selected_outcomes)
        )
    
        return results

    @classmethod
    @transaction.atomic
    def submit_prediction(
        cls,
        *,
        user,
        challenge_id,
        predicted_result=None,
        predicted_home_score=None,
        predicted_away_score=None,
        predicted_both_teams_score=None,
        predicted_total_goals=None,
        metadata=None,
    ):
        try:
            challenge = (
                Challenge.objects
                .select_for_update()
                .get(
                    id=challenge_id,
                    challenge_type=Challenge.TYPE_FOOTBALL,
                )
            )
    
        except Challenge.DoesNotExist:
            raise FootballChallengeError(
                "Football challenge not found."
            )
    
        now = timezone.now()
    
        if challenge.status not in [
            Challenge.STATUS_UPCOMING,
            Challenge.STATUS_LIVE,
        ]:
            raise FootballChallengeError(
                "Predictions are no longer accepted."
            )
    
        if challenge.ends_at is None:
            raise FootballChallengeError(
                "This challenge has no prediction deadline."
            )
    
        if now >= challenge.ends_at:
            raise FootballChallengeError(
                "The prediction period has ended."
            )
    
        try:
            entry = (
                ChallengeEntry.objects
                .select_for_update()
                .get(
                    challenge=challenge,
                    user=user,
                    status=ChallengeEntry.STATUS_ACTIVE,
                )
            )
    
        except ChallengeEntry.DoesNotExist:
            raise FootballChallengeError(
                "You must enter the challenge first."
            )
    
        try:
            prediction = (
                FootballPrediction.objects
                .select_for_update()
                .get(
                    challenge=challenge
                )
            )
    
        except FootballPrediction.DoesNotExist:
            raise FootballChallengeError(
                "Football prediction configuration not found."
            )
    
        enabled_selections = set(
            prediction.metadata.get(
                "selection_types",
                [],
            )
        )
        
        selection_types = [
            selection
            for selection in FOOTBALL_SELECTION_ORDER
            if selection in enabled_selections
        ]
    
        if not enabled_selections:
            raise FootballChallengeError(
                "This challenge has no prediction types configured."
            )
    
        has_result = (
            predicted_result is not None
        )
    
        if prediction.allow_result:
    
            if not has_result:
                raise FootballChallengeError(
                    "A match result prediction is required."
                )
    
            valid_results = {
                FootballPredictionAnswer.RESULT_HOME,
                FootballPredictionAnswer.RESULT_DRAW,
                FootballPredictionAnswer.RESULT_AWAY,
            }
    
            if predicted_result not in valid_results:
                raise FootballChallengeError(
                    "Invalid match result."
                )
    
        elif has_result:
    
            raise FootballChallengeError(
                "Match result prediction is not enabled."
            )
    
        has_exact_score = (
            predicted_home_score is not None
            or predicted_away_score is not None
        )
    
        if prediction.allow_exact_score:
    
            if (
                predicted_home_score is None
                or predicted_away_score is None
            ):
                raise FootballChallengeError(
                    "Both home and away scores are required."
                )
    
            if predicted_home_score < 0:
                raise FootballChallengeError(
                    "Home score cannot be negative."
                )
    
            if predicted_away_score < 0:
                raise FootballChallengeError(
                    "Away score cannot be negative."
                )
    
        elif has_exact_score:
    
            raise FootballChallengeError(
                "Exact score prediction is not enabled."
            )
    
        has_both_teams_score = (
            predicted_both_teams_score is not None
        )
    
        if prediction.allow_both_teams_score:
        
            if not has_both_teams_score:
                raise FootballChallengeError(
                    "Choose whether both teams will score."
                )
        
            if not isinstance(
                predicted_both_teams_score,
                bool,
            ):
                raise FootballChallengeError(
                    "Both-teams-to-score prediction must be true or false."
                )
        
        elif has_both_teams_score:
        
            raise FootballChallengeError(
                "Both-teams-to-score prediction is not enabled."
            )
    
        has_total_goals = (
            predicted_total_goals is not None
        )
    
        if prediction.allow_total_goals:
    
            if not has_total_goals:
                raise FootballChallengeError(
                    "A total goals prediction is required."
                )
    
            if predicted_total_goals < 0:
                raise FootballChallengeError(
                    "Total goals cannot be negative."
                )
    
        elif has_total_goals:
    
            raise FootballChallengeError(
                "Total goals prediction is not enabled."
            )
    
        answer_metadata = dict(
            metadata or {}
        )
    
        if (
            prediction.allow_exact_score
            and prediction.allow_total_goals
            and predicted_home_score is not None
            and predicted_away_score is not None
            and predicted_total_goals is not None
        ):
            expected_total = (
                predicted_home_score
                + predicted_away_score
            )
        
            if predicted_total_goals != expected_total:
                raise FootballChallengeError(
                    "Total goals must equal the "
                    "combined home and away score."
                )
    
        if has_both_teams_score:
          answer_metadata[
              "predicted_both_teams_score"
          ] = predicted_both_teams_score
    
        if has_total_goals:
    
            answer_metadata[
                "predicted_total_goals"
            ] = predicted_total_goals
    
        # Keep a snapshot of the   enabled selections.
        answer_metadata[
            "selection_types"
        ] = selection_types
    
        answer, created = (
            FootballPredictionAnswer.objects
            .select_for_update()
            .get_or_create(
                entry=entry,
                prediction=prediction,
                defaults={
                    "predicted_result": (
                        predicted_result
                    ),
                    "predicted_home_score": (
                        predicted_home_score
                    ),
                    "predicted_away_score": (
                        predicted_away_score
                    ),
                    "metadata": answer_metadata,
                },
            )
        )
    
        if not created:
    
            answer.predicted_result = (
                predicted_result
            )
    
            answer.predicted_home_score = (
                predicted_home_score
            )
    
            answer.predicted_away_score = (
                predicted_away_score
            )
    
            answer.metadata = (
                answer_metadata
            )
    
            answer.save(
                update_fields=[
                    "predicted_result",
                    "predicted_home_score",
                    "predicted_away_score",
                    "metadata",
                    "updated_at",
                ]
            )
    
        entry.total_answers = 1
    
        entry.save(
            update_fields=[
                "total_answers",
                "updated_at",
            ]
        )
    
        return answer

    @classmethod
    def get_challenge(
        cls,
        challenge_id,
    ):

        try:
            challenge = (
                Challenge.objects
                .select_related("created_by")
                .prefetch_related(
                    "football_predictions__match__home_team",
                    "football_predictions__match__away_team",
                    "entries",
                )
                .get(
                    id=challenge_id,
                    challenge_type=Challenge.TYPE_FOOTBALL,
                )
            )

        except Challenge.DoesNotExist:

            raise FootballChallengeError(
                "Football challenge not found."
            )

        return challenge

    @staticmethod
    def normalize_selections(
        selections,
    ):

        if not isinstance(
            selections,
            list,
        ):
            raise FootballChallengeError(
                "Selections must be a list."
            )

        # Remove duplicates while preserving order.
        normalized = list(
            dict.fromkeys(
                str(item).strip()
                for item in selections
                if item
            )
        )

        return normalized

    @staticmethod
    def validate_selections(
        selections,
    ):

        if not selections:
            raise FootballChallengeError(
                "Select at least one prediction type."
            )

        invalid = [
            item
            for item in selections
            if item not in FOOTBALL_SELECTION_RULES
        ]

        if invalid:
            raise FootballChallengeError(
                f"Unsupported prediction type: {invalid[0]}"
            )

    @staticmethod
    def validate_match_for_creation(match):
    
        if not match.home_team_id:
            raise FootballChallengeError(
                "Match has no home team."
            )
    
        if not match.away_team_id:
            raise FootballChallengeError(
                "Match has no away team."
            )
    
        blocked_statuses = {
            Match.Status.FINISHED,
            Match.Status.POSTPONED,
            Match.Status.SUSPENDED,
            Match.Status.CANCELLED,
            Match.Status.ABANDONED,
            Match.Status.FIRST_HALF,
            Match.Status.HALF_TIME,
            Match.Status.SECOND_HALF,
            Match.Status.EXTRA_TIME,
            Match.Status.BREAK,
            Match.Status.PENALTY,
        }
    
        if match.status in blocked_statuses:
            if match.status == Match.Status.FINISHED:
                message = "This match has already finished."
            elif match.status == Match.Status.POSTPONED:
                message = "This match has been postponed."
            elif match.status == Match.Status.SUSPENDED:
                message = "This match has been suspended."
            elif match.status == Match.Status.CANCELLED:
                message = "This match has been cancelled."
            elif match.status == Match.Status.ABANDONED:
                message = "This match has been abandoned."
            else:
                message = "This match has already started."
    
            raise FootballChallengeError(message)
    
        if match.kickoff_at <= timezone.now():
            raise FootballChallengeError(
                "This match has already started."
            )

    @classmethod
    def serialize_user_prediction_result(
        cls,
        answer,
        match,
    ):
        evaluated = cls.evaluate_prediction_answer(
            answer=answer,
            match=match,
        )

        return {
            "id": answer.id,

            "prediction_id": (
                answer.prediction_id
            ),

            "selection_types": answer.metadata.get(
                "selection_types",
                [],
            ),

            "predicted_result": (
                answer.predicted_result
            ),

            "predicted_home_score": (
                answer.predicted_home_score
            ),

            "predicted_away_score": (
                answer.predicted_away_score
            ),

            "predicted_total_goals": (
                answer.metadata.get(
                    "predicted_total_goals"
                )
            ),

            "predicted_both_teams_score": (
                answer.metadata.get(
                    "predicted_both_teams_score"
                )
            ),

            "result": evaluated,

            "points_awarded": str(
                evaluated["points"]
            ),

            "submitted_at": (
                answer.submitted_at.isoformat()
                if answer.submitted_at
                else None
            ),
        }

    @staticmethod
    def serialize_match(match):

        return {
            "id": match.id,

            "provider_id": (
                str(match.provider_id)
                if match.provider_id is not None
                else None
            ),

            "competition": (
                {
                    "id": match.competition.id,
                    "provider_id": (
                        str(
                            match.competition.provider_id
                        )
                        if match.competition.provider_id
                        is not None
                        else None
                    ),
                    "name": match.competition.name,
                }
                if match.competition
                else None
            ),

            "season": (
                {
                    "id": match.season.id,
                    "year": match.season.season,
                }
                if match.season
                else None
            ),

            "home_team": {
                "id": match.home_team.id,
                "name": match.home_team.name,
            },

            "away_team": {
                "id": match.away_team.id,
                "name": match.away_team.name,
            },

            "kickoff_at": (
                match.kickoff_at.isoformat()
                if match.kickoff_at
                else None
            ),

            "status": match.status,

            "is_live": match.is_live,

            "is_finished": match.is_finished,

            "home_score": match.home_score,

            "away_score": match.away_score,

            "score": (
                match.score_display
            ),

            "home_half_score": (
                match.home_half_score
            ),

            "away_half_score": (
                match.away_half_score
            ),
        }