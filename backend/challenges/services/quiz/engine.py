from django.db import transaction
from django.utils import timezone
from datetime import timedelta

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeAnswer,
    ChallengeQuestion,
    ChallengeOption,
    QuizQuestionAttempt,
)

from .scoring import calculate_question_score
from .generation import generate_and_save_quiz
from .validators import (
    validate_quiz_challenge,
    is_quiz_type,
    get_quiz_duration,
    get_question_time_limit,
)
from decimal import Decimal

from django.utils.text import slugify

from challenges.services.entry import (
    enter_challenge,
)
from .settlement import (
    settle_quiz_challenge,
)


class QuizEngine:

    @staticmethod
    @transaction.atomic
    def get_or_start_question_attempt(
        *,
        entry_id,
        question_id,
    ):
        entry = (
            ChallengeEntry.objects
            .select_for_update()
            .select_related("challenge", "user")
            .get(id=entry_id)
        )
    
        challenge = entry.challenge
    
        if entry.status != ChallengeEntry.STATUS_ACTIVE:
            raise ValueError(
                "This quiz entry is not active."
            )
    
        question = (
            ChallengeQuestion.objects
            .select_related("challenge")
            .get(
                id=question_id,
                challenge=challenge,
            )
        )
    
        existing_answer = ChallengeAnswer.objects.filter(
            entry=entry,
            question=question,
        ).first()
    
        if existing_answer:
            raise ValueError(
                "This question has already been answered."
            )
    
        now = timezone.now()
    
        if (
            challenge.ends_at
            and now >= challenge.ends_at
        ):
            raise ValueError(
                "The quiz deadline has passed."
            )
    
        question_count = ChallengeQuestion.objects.filter(
            challenge=challenge
        ).count()
  
        time_limit = (
            question.time_limit_seconds
            or get_question_time_limit(
                challenge,
                question_count=question_count,
            )
        )
  
        proposed_deadline = (
            now + timedelta(seconds=time_limit)
        )
  
        deadline = proposed_deadline
  
        if (
            challenge.ends_at
            and challenge.ends_at < deadline
        ):
            deadline = challenge.ends_at
    
        attempt, created = (
            QuizQuestionAttempt.objects.get_or_create(
                entry=entry,
                question=question,
                defaults={
                    "started_at": now,
                    "deadline_at": deadline,
                },
            )
        )
    
        if not created and attempt.answered_at:
            raise ValueError(
                "This question has already been completed."
            )
    
        return attempt

    @staticmethod
    @transaction.atomic
    def create(
        *,
        user,
        challenge_type,
        topic="",
        description="",
        question_count=10,
        difficulty=Challenge.DIFFICULTY_MEDIUM,
    ):
        if not is_quiz_type(
            challenge_type
        ):
            raise ValueError(
                "Unsupported quiz type."
            )
    
        if difficulty not in dict(
            Challenge.DIFFICULTY_CHOICES
        ):
            raise ValueError(
                "Unsupported quiz difficulty."
            )
    
        now = timezone.now()
    
        topic = (
            topic or ""
        ).strip()
    
        description = (
            description or ""
        ).strip()
    
        if not topic:
            topic = "General Knowledge"
    
        title_map = {
            Challenge.TYPE_TRIVIA: "Trivia Quiz",
            Challenge.TYPE_NEWS: "News Quiz",
            Challenge.TYPE_ENTERTAINMENT: (
                "Entertainment Quiz"
            ),
            Challenge.TYPE_TECH: "Technology Quiz",
            Challenge.TYPE_FINANCE: "Finance Quiz",
            Challenge.TYPE_GENERAL: (
                "General Knowledge Quiz"
            ),
        }
    
        title = title_map.get(
            challenge_type,
            "Quiz",
        )
  
        duration_seconds = get_quiz_duration(
            difficulty
        )
  
        ends_at = now + timedelta(
            seconds=duration_seconds
        )
  
        challenge = Challenge.objects.create(
            title=title,
            slug=slugify(
                f"{title}-{user.id}-{now.timestamp()}"
            ),
            description=description,
            challenge_type=challenge_type,
            difficulty=difficulty,
            status=Challenge.STATUS_LIVE,
    
            entry_fee=Decimal("0"),
            prize_pool=Decimal("0"),
    
            max_participants=1,
            min_participants=1,
    
            starts_at=now,
            ends_at=ends_at,
            duration_seconds=duration_seconds,
    
            created_by=user,
    
            external_provider="",
            external_id="",
    
            content_config={
                "engine": "quiz",
                "topic": topic,
                "question_count": question_count,
            },
    
            scoring_config={
                "points_per_question": 10,
            },
    
            metadata={
                "solo": True,
                "generated": True,
            },
            awards_reputation=True,
        )
    
        generation = generate_and_save_quiz(
            challenge=challenge,
        )
    
        entry = enter_challenge(
            user=user,
            challenge_id=challenge.id,
        )
    
        return (
            challenge,
            generation,
            entry,
        )

    @staticmethod
    @transaction.atomic
    def start(*, user, challenge_id):
        challenge = (
            Challenge.objects
            .select_for_update()
            .prefetch_related("questions__options")
            .get(id=challenge_id)
        )

        validate_quiz_challenge(challenge)

        if challenge.status not in (
            Challenge.STATUS_UPCOMING,
            Challenge.STATUS_LIVE,
        ):
            raise ValueError(
                "This quiz is not available."
            )

        now = timezone.now()

        if (
            challenge.starts_at
            and now < challenge.starts_at
        ):
            raise ValueError(
                "This quiz has not started yet."
            )

        if (
            challenge.ends_at
            and now >= challenge.ends_at
        ):
            QuizEngine.expire_quiz(
                challenge_id=challenge.id,
            )
        
            entry = ChallengeEntry.objects.get(
                challenge=challenge,
                user=user,
            )
        
            return entry, None

        entry = (
            ChallengeEntry.objects
            .filter(
                challenge=challenge,
                user=user,
            )
            .first()
        )
  
        if entry is None:
            entry = enter_challenge(
                user=user,
                challenge_id=challenge.id,
            )
        elif entry.status != ChallengeEntry.STATUS_ACTIVE:
            raise ValueError(
                "Your quiz entry is no longer active."
            )
  
        questions = (
            ChallengeQuestion.objects
            .filter(challenge=challenge)
            .exclude(
                answers__entry=entry,
            )
            .order_by("order")
        )
  
        next_question = questions.first()
  
        if next_question is None:
            raise ValueError(
                "There are no unanswered questions remaining."
            )
  
        attempt = QuizEngine.get_or_start_question_attempt(
            entry_id=entry.id,
            question_id=next_question.id,
        )
  
        return entry, attempt

    @staticmethod
    @transaction.atomic
    def expire_quiz(*, challenge_id):
        challenge = (
            Challenge.objects
            .select_for_update()
            .get(id=challenge_id)
        )
    
        if not is_quiz_type(challenge.challenge_type):
            raise ValueError(
                "This challenge is not handled by the quiz engine."
            )
    
        if challenge.status == Challenge.STATUS_COMPLETED:
            return challenge
    
        if challenge.status == Challenge.STATUS_CANCELLED:
            raise ValueError(
                "Cancelled quizzes cannot be expired."
            )
    
        now = timezone.now()
    
        if not challenge.ends_at or now < challenge.ends_at:
            raise ValueError(
                "This quiz has not reached its deadline."
            )
    
        entries = list(
            ChallengeEntry.objects
            .select_for_update()
            .filter(
                challenge=challenge,
                status=ChallengeEntry.STATUS_ACTIVE,
            )
        )
    
        questions = list(
            ChallengeQuestion.objects
            .filter(challenge=challenge)
            .order_by("order")
        )
    
        for entry in entries:
    
            answered_ids = set(
                ChallengeAnswer.objects
                .filter(entry=entry)
                .values_list("question_id", flat=True)
            )
    
            unanswered = [
                question
                for question in questions
                if question.id not in answered_ids
            ]
    
            for question in unanswered:
    
                ChallengeAnswer.objects.create(
                    entry=entry,
                    question=question,
                    selected_option=None,
                    answer_text="",
                    is_correct=False,
                    points_awarded=Decimal("0"),
                    response_time_ms=None,
                    answered_at=now,
                    metadata={
                        "timed_out": True,
                        "reason": "quiz_deadline_expired",
                    },
                )
    
                QuizQuestionAttempt.objects.filter(
                    entry=entry,
                    question=question,
                    answered_at__isnull=True,
                ).update(
                    answered_at=now
                )
    
            entry.total_answers = (
                ChallengeAnswer.objects
                .filter(entry=entry)
                .count()
            )
    
            entry.save(
                update_fields=[
                    "total_answers",
                    "updated_at",
                ]
            )
    
        settle_quiz_challenge(
            challenge_id=challenge.id,
            completed=True,
        )
    
        return challenge

    @staticmethod
    @transaction.atomic
    def submit_answer(
        *,
        user,
        entry_id,
        question_id,
        option_id,
        response_time_ms=None,
    ):
        entry = (
            ChallengeEntry.objects
            .select_for_update()
            .select_related("challenge")
            .get(
                id=entry_id,
                user=user,
            )
        )
    
        if entry.status != ChallengeEntry.STATUS_ACTIVE:
            raise ValueError(
                "This quiz entry is no longer active."
            )
    
        challenge = entry.challenge
    
        if not is_quiz_type(
            challenge.challenge_type
        ):
            raise ValueError(
                "This challenge is not handled by the quiz engine."
            )
    
        if challenge.status not in (
            Challenge.STATUS_UPCOMING,
            Challenge.STATUS_LIVE,
        ):
            raise ValueError(
                "This quiz is not accepting answers."
            )
    
        now = timezone.now()
    
        if (
            challenge.starts_at
            and now < challenge.starts_at
        ):
            raise ValueError(
                "This quiz has not started yet."
            )
    
        if (
            challenge.ends_at
            and now >= challenge.ends_at
        ):
            raise ValueError(
                "This quiz has ended."
            )
    
        question = (
            ChallengeQuestion.objects
            .get(
                id=question_id,
                challenge=challenge,
            )
        )
    
        attempt = (
            QuizQuestionAttempt.objects
            .select_for_update()
            .filter(
                entry=entry,
                question=question,
            )
            .first()
        )
    
        if attempt is None:
            raise ValueError(
                "This question has not been started."
            )
    
        if attempt.answered_at:
            raise ValueError(
                "This question has already been completed."
            )
    
        if now >= attempt.deadline_at:
            raise ValueError(
                "This question's timer has expired. "
                "Submit the timeout instead."
            )
    
        option = (
            ChallengeOption.objects
            .get(
                id=option_id,
                question=question,
            )
        )
    
        if ChallengeAnswer.objects.filter(
            entry=entry,
            question=question,
        ).exists():
            raise ValueError(
                "You have already answered this question."
            )
    
        server_response_time_ms = max(
            0,
            int(
                (
                    now - attempt.started_at
                ).total_seconds() * 1000
            ),
        )
    
        points = calculate_question_score(
            question=question,
            option=option,
            response_time_ms=server_response_time_ms,
        )
    
        answer = ChallengeAnswer.objects.create(
            entry=entry,
            question=question,
            selected_option=option,
            is_correct=option.is_correct,
            points_awarded=points,
            response_time_ms=server_response_time_ms,
            answered_at=now,
        )
    
        attempt.answered_at = now
        attempt.save(
            update_fields=["answered_at"]
        )
    
        entry.score += points
        entry.total_answers += 1
    
        if option.is_correct:
            entry.correct_answers += 1
    
        entry.save(
            update_fields=[
                "score",
                "total_answers",
                "correct_answers",
                "updated_at",
            ]
        )
    
        total_questions = ChallengeQuestion.objects.filter(
            challenge=challenge,
        ).count()
  
        answered_count = ChallengeAnswer.objects.filter(
            entry=entry,
        ).count()
  
        completed = (
            total_questions > 0
            and answered_count >= total_questions
        )
  
        if completed:
            settle_quiz_challenge(
                challenge_id=challenge.id,
                completed=True,
            )
    
        return answer
  
    @staticmethod
    @transaction.atomic
    def timeout_question(
        *,
        user,
        entry_id,
        question_id,
    ):
        entry = (
            ChallengeEntry.objects
            .select_for_update()
            .select_related("challenge", "user")
            .get(
                id=entry_id,
                user=user,
            )
        )
    
        challenge = entry.challenge
    
        if entry.status != ChallengeEntry.STATUS_ACTIVE:
            raise ValueError(
                "This quiz entry is not active."
            )
    
        question = (
            ChallengeQuestion.objects
            .select_related("challenge")
            .get(
                id=question_id,
                challenge=challenge,
            )
        )
    
        existing_answer = (
            ChallengeAnswer.objects
            .filter(
                entry=entry,
                question=question,
            )
            .first()
        )
    
        if existing_answer:
            # Idempotent response: concurrent requests or retries
            # must not count the same question twice.
            return existing_answer
    
        attempt = (
            QuizQuestionAttempt.objects
            .select_for_update()
            .filter(
                entry=entry,
                question=question,
            )
            .first()
        )
    
        now = timezone.now()
    
        if attempt is None:
            # A timeout request must not invent a deadline.
            # The server must first have issued this question.
            raise ValueError(
                "No active timer exists for this question."
            )
    
        if attempt.answered_at:
            existing_answer = ChallengeAnswer.objects.filter(
                entry=entry,
                question=question,
            ).first()
    
            if existing_answer:
                return existing_answer
    
            raise ValueError(
                "This question has already been completed."
            )
    
        overall_deadline_passed = bool(
            challenge.ends_at
            and now >= challenge.ends_at
        )
    
        if (
            now < attempt.deadline_at
            and not overall_deadline_passed
        ):
            raise ValueError(
                "This question's timer has not expired."
            )
    
        answer = ChallengeAnswer.objects.create(
            entry=entry,
            question=question,
            selected_option=None,
            answer_text="",
            is_correct=False,
            points_awarded=Decimal("0"),
            response_time_ms=None,
            metadata={
                "timed_out": True,
            },
        )
    
        attempt.answered_at = now
        attempt.save(update_fields=["answered_at"])
    
        entry.total_answers += 1
        entry.save(
            update_fields=["total_answers"]
        )
    
        total_questions = ChallengeQuestion.objects.filter(
            challenge=challenge,
        ).count()
  
        answered_count = ChallengeAnswer.objects.filter(
            entry=entry,
        ).count()
  
        completed = (
            total_questions > 0
            and answered_count >= total_questions
        )
  
        if completed:
            settle_quiz_challenge(
                challenge_id=challenge.id,
                completed=True,
            )
    
        return answer