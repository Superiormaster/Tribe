from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
from rest_framework.views import APIView

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeQuestion,
    ChallengeOption,
    ChallengeAnswer,
    ChallengeResult,
)

from challenges.serializers import (
    ChallengeQuestionSerializer, 
    ChallengeAnswerResultSerializer,
    QuizCreateSerializer,
)
from challenges.services.quiz.engine import (
    QuizEngine,
)
from challenges.services.quiz.settlement import (
    settle_quiz_challenge,
)

from challenges.services.quiz.validators import (
    QUIZ_TYPES,
    validate_quiz_challenge,
)


QUIZ_TYPE_DATA = [
    {
        "type": Challenge.TYPE_TRIVIA,
        "label": "Trivia",
        "description": (
            "Test your knowledge across history, science, "
            "geography, culture and more."
        ),
        "icon": "🧠",
    },
    {
        "type": Challenge.TYPE_NEWS,
        "label": "News",
        "description": (
            "Test your knowledge of recent news and events."
        ),
        "icon": "📰",
    },
    {
        "type": Challenge.TYPE_ENTERTAINMENT,
        "label": "Entertainment",
        "description": (
            "Movies, music, television and popular culture."
        ),
        "icon": "🎬",
    },
    {
        "type": Challenge.TYPE_TECH,
        "label": "Technology",
        "description": (
            "Programming, AI, software, hardware and technology."
        ),
        "icon": "💻",
    },
    {
        "type": Challenge.TYPE_FINANCE,
        "label": "Finance",
        "description": (
            "Test your financial literacy and knowledge."
        ),
        "icon": "💰",
    },
    {
        "type": Challenge.TYPE_GENERAL,
        "label": "General Knowledge",
        "description": (
            "A broad mix of factual general knowledge."
        ),
        "icon": "🌍",
    },
]


class QuizTypesView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request):
        return Response({
            "types": QUIZ_TYPE_DATA,
        })

class QuizDetailView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request, challenge_id):
        try:
            challenge = (
                Challenge.objects
                .prefetch_related(
                    "questions__options",
                )
                .get(
                    id=challenge_id,
                )
            )
        except Challenge.DoesNotExist:
            return Response(
                {
                    "detail": (
                        "Quiz not found."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            validate_quiz_challenge(
                challenge
            )
        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        entry = (
            ChallengeEntry.objects
            .filter(
                challenge=challenge,
                user=request.user,
            )
            .first()
        )

        if entry is None:
            return Response(
                {
                    "detail": (
                        "You have not entered this quiz."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        questions = (
            challenge.questions
            .all()
            .order_by("order")
        )

        return Response({
            "challenge": {
                "id": challenge.id,
                "title": challenge.title,
                "description": challenge.description,
                "challenge_type": (
                    challenge.challenge_type
                ),
                "difficulty": challenge.difficulty,
                "status": challenge.status,
                "starts_at": (
                    challenge.starts_at.isoformat()
                    if challenge.starts_at
                    else None
                ),
                "ends_at": (
                    challenge.ends_at.isoformat()
                    if challenge.ends_at
                    else None
                ),
            },

            "entry": {
                "id": entry.id,
                "score": str(entry.score),
                "total_answers": (
                    entry.total_answers
                ),
                "correct_answers": (
                    entry.correct_answers
                ),
                "status": entry.status,
            },

            "questions": (
                ChallengeQuestionSerializer(
                    questions,
                    many=True,
                ).data
            ),
        })

class QuizTimeoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        entry_id = request.data.get("entry_id")
        question_id = request.data.get("question_id")

        if not entry_id or not question_id:
            return Response(
                {
                    "detail": (
                        "entry_id and question_id "
                        "are required."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            entry = (
                ChallengeEntry.objects
                .select_related("challenge")
                .get(
                    id=entry_id,
                    user=request.user,
                )
            )

            challenge = entry.challenge

            question = ChallengeQuestion.objects.get(
                id=question_id,
                challenge=challenge,
            )

        except ChallengeEntry.DoesNotExist:
            return Response(
                {"detail": "Quiz entry not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        except ChallengeQuestion.DoesNotExist:
            return Response(
                {"detail": "Question not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Check whether the overall quiz deadline has passed.
        overall_expired = bool(
            challenge.ends_at
            and timezone.now() >= challenge.ends_at
        )

        if overall_expired:
            try:
                # Automatically time out all unanswered
                # questions and settle the quiz.
                QuizEngine.expire_quiz(
                    challenge_id=challenge.id,
                )

            except ValueError as exc:
                return Response(
                    {"detail": str(exc)},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            entry.refresh_from_db()

            answer = ChallengeAnswer.objects.filter(
                entry=entry,
                question=question,
            ).first()

            if answer is None:
                return Response(
                    {
                        "detail": (
                            "Quiz expiry could not record "
                            "the question timeout."
                        )
                    },
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            total_questions = (
                ChallengeQuestion.objects
                .filter(challenge=challenge)
                .count()
            )

            answered = (
                ChallengeAnswer.objects
                .filter(entry=entry)
                .count()
            )

            return Response(
                {
                    "answer": (
                        ChallengeAnswerResultSerializer(
                            answer
                        ).data
                    ),

                    "entry": {
                        "id": entry.id,
                        "score": str(entry.score),
                        "total_answers": entry.total_answers,
                        "correct_answers": (
                            entry.correct_answers
                        ),
                        "status": entry.status,
                    },

                    "question_attempt": None,

                    "progress": {
                        "answered": answered,
                        "total": total_questions,
                        "completed": True,
                    },

                    "next_question_id": None,

                    "timed_out": True,

                    "quiz_ended": True,
                },
                status=status.HTTP_200_OK,
            )

        # Normal individual question timeout.
        try:
            answer = QuizEngine.timeout_question(
                user=request.user,
                entry_id=entry_id,
                question_id=question_id,
            )

        except ChallengeEntry.DoesNotExist:
            return Response(
                {"detail": "Quiz entry not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        except ChallengeQuestion.DoesNotExist:
            return Response(
                {"detail": "Question not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        entry = answer.entry
        challenge = entry.challenge

        total_questions = (
            ChallengeQuestion.objects
            .filter(challenge=challenge)
            .count()
        )

        answered = (
            ChallengeAnswer.objects
            .filter(entry=entry)
            .count()
        )

        completed = answered >= total_questions

        # Check again because the overall deadline could
        # have passed while processing the question timeout.
        if (
            challenge.ends_at
            and timezone.now() >= challenge.ends_at
            and not completed
        ):
            QuizEngine.expire_quiz(
                challenge_id=challenge.id,
            )

            entry.refresh_from_db()

            answered = (
                ChallengeAnswer.objects
                .filter(entry=entry)
                .count()
            )

            return Response(
                {
                    "answer": (
                        ChallengeAnswerResultSerializer(
                            answer
                        ).data
                    ),

                    "entry": {
                        "id": entry.id,
                        "score": str(entry.score),
                        "total_answers": entry.total_answers,
                        "correct_answers": (
                            entry.correct_answers
                        ),
                        "status": entry.status,
                    },

                    "question_attempt": None,

                    "progress": {
                        "answered": answered,
                        "total": total_questions,
                        "completed": True,
                    },

                    "next_question_id": None,

                    "timed_out": True,

                    "quiz_ended": True,
                },
                status=status.HTTP_200_OK,
            )

        next_question = (
            ChallengeQuestion.objects
            .filter(challenge=challenge)
            .exclude(answers__entry=entry)
            .order_by("order")
            .first()
        )

        next_attempt = None

        if next_question is not None:
            try:
                next_attempt = (
                    QuizEngine.get_or_start_question_attempt(
                        entry_id=entry.id,
                        question_id=next_question.id,
                    )
                )

            except ValueError:
                # The overall deadline may have passed
                # between the previous check and this call.
                if (
                    challenge.ends_at
                    and timezone.now() >= challenge.ends_at
                ):
                    QuizEngine.expire_quiz(
                        challenge_id=challenge.id,
                    )

                    entry.refresh_from_db()

                    answered = (
                        ChallengeAnswer.objects
                        .filter(entry=entry)
                        .count()
                    )

                    return Response(
                        {
                            "answer": (
                                ChallengeAnswerResultSerializer(
                                    answer
                                ).data
                            ),
                            "entry": {
                                "id": entry.id,
                                "score": str(entry.score),
                                "total_answers": entry.total_answers,
                                "correct_answers": (
                                    entry.correct_answers
                                ),
                                "status": entry.status,
                            },
                            "question_attempt": None,
                            "progress": {
                                "answered": answered,
                                "total": total_questions,
                                "completed": True,
                            },
                            "next_question_id": None,
                            "timed_out": True,
                            "quiz_ended": True,
                        },
                        status=status.HTTP_200_OK,
                    )

                raise

        return Response(
            {
                "answer": (
                    ChallengeAnswerResultSerializer(
                        answer
                    ).data
                ),

                "entry": {
                    "id": entry.id,
                    "score": str(entry.score),
                    "total_answers": entry.total_answers,
                    "correct_answers": (
                        entry.correct_answers
                    ),
                    "status": entry.status,
                },

                "question_attempt": (
                    {
                        "question_id": next_attempt.question_id,
                        "started_at": (
                            next_attempt.started_at.isoformat()
                        ),
                        "deadline_at": (
                            next_attempt.deadline_at.isoformat()
                        ),
                        "remaining_seconds": max(
                            0,
                            int(
                                (
                                    next_attempt.deadline_at
                                    - timezone.now()
                                ).total_seconds()
                                + 0.999999
                            ),
                        ),
                    }
                    if next_attempt
                    else None
                ),

                "progress": {
                    "answered": answered,
                    "total": total_questions,
                    "completed": completed,
                },

                "next_question_id": (
                    next_question.id
                    if next_question
                    else None
                ),

                "timed_out": True,

                "quiz_ended": False,
            },
            status=status.HTTP_200_OK,
        )

class QuizStartView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def post(self, request, challenge_id):
      try:
          entry, attempt = QuizEngine.start(
              user=request.user,
              challenge_id=challenge_id,
          )
  
          if attempt is None:
              return Response({
                  "quiz_ended": True,
                  "entry": {
                      "id": entry.id,
                      "score": str(entry.score),
                      "total_answers": entry.total_answers,
                      "correct_answers": entry.correct_answers,
                      "status": entry.status,
                  },
                  "question_attempt": None,
              })
  
          now = timezone.now()
  
          remaining_seconds = max(
              0,
              int(
                  (
                      attempt.deadline_at - now
                  ).total_seconds()
                  + 0.999999
              ),
          )
  
          return Response({
              "entry": {
                  "id": entry.id,
                  "score": str(entry.score),
                  "total_answers": entry.total_answers,
                  "correct_answers": entry.correct_answers,
                  "status": entry.status,
              },
              "question_attempt": {
                  "question_id": attempt.question_id,
                  "started_at": attempt.started_at.isoformat(),
                  "deadline_at": attempt.deadline_at.isoformat(),
                  "remaining_seconds": remaining_seconds,
              },
          })
  
      except Challenge.DoesNotExist:
          return Response(
              {"detail": "Quiz not found."},
              status=status.HTTP_404_NOT_FOUND,
          )
  
      except ValueError as exc:
          return Response(
              {"detail": str(exc)},
              status=status.HTTP_400_BAD_REQUEST,
          )

class QuizAnswerView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def post(self, request):
        entry_id = request.data.get(
            "entry_id"
        )

        question_id = request.data.get(
            "question_id"
        )

        option_id = request.data.get(
            "option_id"
        )

        response_time_ms = request.data.get(
            "response_time_ms"
        )

        if not entry_id:
            return Response(
                {
                    "detail": "entry_id is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not question_id:
            return Response(
                {
                    "detail": "question_id is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not option_id:
            return Response(
                {
                    "detail": "option_id is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            answer = QuizEngine.submit_answer(
                user=request.user,
                entry_id=entry_id,
                question_id=question_id,
                option_id=option_id,
                response_time_ms=response_time_ms,
            )

        except ChallengeEntry.DoesNotExist:
            return Response(
                {
                    "detail": "Quiz entry not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        except (
            ChallengeQuestion.DoesNotExist,
            ChallengeOption.DoesNotExist,
        ):
            return Response(
                {
                    "detail": "Question or option not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        challenge = answer.entry.challenge

        total_questions = (
            ChallengeQuestion.objects
            .filter(
                challenge=challenge
            )
            .count()
        )

        answered = (
            ChallengeAnswer.objects
            .filter(
                entry=answer.entry
            )
            .count()
        )

        completed = (
            answered >= total_questions
        )

        answered_question_ids = (
            ChallengeAnswer.objects
            .filter(
                entry=answer.entry
            )
            .values_list(
                "question_id",
                flat=True,
            )
        )

        next_question = None

        if not completed:
            next_question = (
                ChallengeQuestion.objects
                .filter(
                    challenge=challenge,
                )
                .exclude(
                    id__in=answered_question_ids
                )
                .order_by("order")
                .first()
            )

        next_attempt = None

        if next_question is not None:
            next_attempt = (
                QuizEngine.get_or_start_question_attempt(
                    entry_id=answer.entry_id,
                    question_id=next_question.id,
                )
            )

        return Response(
            {
                "answer": (
                    ChallengeAnswerResultSerializer(
                        answer
                    ).data
                ),

                "entry": {
                    "id": answer.entry_id,
                    "score": str(
                        answer.entry.score
                    ),
                    "total_answers": (
                        answer.entry.total_answers
                    ),
                    "correct_answers": (
                        answer.entry.correct_answers
                    ),
                },
  
                "question_attempt": (
                    {
                        "question_id": next_attempt.question_id,
                        "started_at": next_attempt.started_at.isoformat(),
                        "deadline_at": next_attempt.deadline_at.isoformat(),
                        "remaining_seconds": max(
                            0,
                            int(
                                (
                                    next_attempt.deadline_at
                                    - timezone.now()
                                ).total_seconds()
                                + 0.999999
                            ),
                        ),
                    }
                    if next_attempt
                    else None
                ),

                "progress": {
                    "answered": answered,
                    "total": total_questions,
                    "completed": (
                        answered >= total_questions
                    ),
                },

                "next_question_id": (
                    next_question.id
                    if next_question
                    else None
                ),
            },
            status=status.HTTP_200_OK,
        )

class QuizResultView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request, challenge_id):
        try:
            challenge = Challenge.objects.get(
                id=challenge_id,
            )
        except Challenge.DoesNotExist:
            return Response(
                {
                    "detail": "Quiz not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        entry = (
            ChallengeEntry.objects
            .filter(
                challenge=challenge,
                user=request.user,
            )
            .first()
        )
  
        result = ChallengeResult.objects.filter(
            entry=entry,
        ).first()

        if entry is None:
            return Response(
                {
                    "detail": (
                        "You have not entered this quiz."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        total_questions = (
            ChallengeQuestion.objects
            .filter(
                challenge=challenge,
            )
            .count()
        )

        answered = (
            ChallengeAnswer.objects
            .filter(
                entry=entry,
            )
            .count()
        )

        return Response({
            "challenge": {
                "id": challenge.id,
                "title": challenge.title,
                "challenge_type": (
                    challenge.challenge_type
                ),
                "difficulty": challenge.difficulty,
                "status": challenge.status,
            },

            "entry": {
                "id": entry.id,
                "score": str(entry.score),
                "total_answers": (
                    entry.total_answers
                ),
                "correct_answers": (
                    entry.correct_answers
                ),
                "status": entry.status,
            },
  
            "reputation_points": (
                result.reputation_points
                if result
                else 0
            ),

            "statistics": {
                "answered": entry.total_answers,
                "total_questions": total_questions,
                "correct_answers": entry.correct_answers,
                "incorrect_answers": (
                    entry.total_answers - entry.correct_answers
                ),
                "percentage": (
                    round(
                        (entry.correct_answers / total_questions) * 100,
                        2,
                    )
                    if total_questions > 0
                    else 0
                ),
                "completed": (
                    entry.total_answers >= total_questions
                ),
            }
        })

class QuizCreateView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def post(self, request):
        serializer = QuizCreateSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        data = serializer.validated_data

        try:
            challenge, generation, entry = (
                QuizEngine.create(
                    user=request.user,
                    challenge_type=data[
                        "challenge_type"
                    ],
                    topic=data.get(
                        "topic",
                        "",
                    ),
                    description=data.get(
                        "description",
                        "",
                    ),
                    question_count=data.get(
                        "question_count",
                        10,
                    ),
                    difficulty=data.get(
                        "difficulty",
                        Challenge.DIFFICULTY_MEDIUM,
                    ),
                )
            )

        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        questions = (
            challenge.questions
            .prefetch_related("options")
            .all()
            .order_by("order")
        )

        return Response(
            {
                "challenge": {
                    "id": challenge.id,
                    "title": challenge.title,
                    "description": challenge.description,
                    "challenge_type": (
                        challenge.challenge_type
                    ),
                    "difficulty": challenge.difficulty,
                    "status": challenge.status,
                    "starts_at": (
                        challenge.starts_at.isoformat()
                        if challenge.starts_at
                        else None
                    ),
                    "ends_at": (
                        challenge.ends_at.isoformat()
                        if challenge.ends_at
                        else None
                    ),
                    "duration_seconds": (
                        challenge.duration_seconds
                    ),
                    "question_count": questions.count(),
                },

                "entry": {
                    "id": entry.id,
                    "score": str(entry.score),
                    "total_answers": (
                        entry.total_answers
                    ),
                    "correct_answers": (
                        entry.correct_answers
                    ),
                    "status": entry.status,
                },

                "questions": (
                    ChallengeQuestionSerializer(
                        questions,
                        many=True,
                    ).data
                ),
            },
            status=status.HTTP_201_CREATED,
        )
