from challenges.models import (
    Challenge,
    ChallengeQuestion,
    ChallengeOption,
)
import math

QUIZ_TYPES = {
    Challenge.TYPE_TRIVIA,
    Challenge.TYPE_NEWS,
    Challenge.TYPE_ENTERTAINMENT,
    Challenge.TYPE_TECH,
    Challenge.TYPE_FINANCE,
    Challenge.TYPE_GENERAL,
}


def is_quiz_type(challenge_type):
    return challenge_type in QUIZ_TYPES

def validate_quiz_challenge(challenge):
    if not is_quiz_type(challenge.challenge_type):
        raise ValueError("Challenge is not handled by the quiz engine.")

    questions = list(
        ChallengeQuestion.objects
        .filter(challenge=challenge)
        .prefetch_related("options")
        .order_by("order")
    )

    if not questions:
        raise ValueError("Quiz has no questions.")

    for question in questions:
        validate_question(question)

    return True


def validate_question(question):
    options = list(question.options.all())

    if len(options) != 4:
        raise ValueError(
            f"Question {question.id} must have exactly 4 options."
        )

    correct_options = [
        option for option in options
        if option.is_correct
    ]

    if len(correct_options) != 1:
        raise ValueError(
            f"Question {question.id} must have exactly one correct option."
        )

    orders = [option.order for option in options]

    if len(set(orders)) != len(orders):
        raise ValueError(
            f"Question {question.id} has duplicate option orders."
        )

    return True

def validate_generated_quiz(data, *, expected_count):
    if not isinstance(data, dict):
        raise ValueError("Generated quiz must be an object.")

    questions = data.get("questions")

    if not isinstance(questions, list):
        raise ValueError("Generated quiz has no questions list.")

    if len(questions) != expected_count:
        raise ValueError(
            f"Expected {expected_count} questions, got {len(questions)}."
        )

    for question in questions:
        if not isinstance(question, dict):
            raise ValueError("Invalid question.")

        text = question.get("question")
        options = question.get("options")

        if not text:
            raise ValueError("Question text is missing.")

        if not isinstance(options, list) or len(options) != 4:
            raise ValueError(
                "Every question must have exactly four options."
            )

        correct_count = sum(
            1 for option in options
            if option.get("is_correct") is True
        )

        if correct_count != 1:
            raise ValueError(
                "Every question must have exactly one correct option."
            )

        for option in options:
            if not option.get("text"):
                raise ValueError("Option text is missing.")

    return True

QUIZ_TOTAL_TIME_LIMITS = {
    Challenge.DIFFICULTY_EASY: 300,
    Challenge.DIFFICULTY_MEDIUM: 450,
    Challenge.DIFFICULTY_HARD: 600,
}


def get_quiz_duration(difficulty):
    try:
        return QUIZ_TOTAL_TIME_LIMITS[difficulty]
    except KeyError:
        raise ValueError(
            f"Unsupported quiz difficulty: {difficulty}"
        )


def get_question_time_limit(challenge, question_count=None):

    if question_count is None:
        question_count = ChallengeQuestion.objects.filter(
            challenge=challenge
        ).count()

    if question_count <= 0:
        raise ValueError(
            "Quiz must contain at least one question."
        )

    total_duration = challenge.duration_seconds

    if not total_duration:
        total_duration = get_quiz_duration(
            challenge.difficulty
        )

    return math.ceil(
        total_duration / question_count
    )
