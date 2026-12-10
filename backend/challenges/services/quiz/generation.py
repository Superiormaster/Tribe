import json

from django.db import transaction
from django.utils import timezone

from ai.client import openai_chat

from challenges.models import (
    Challenge,
    ChallengeGeneration,
    ChallengeQuestion,
    ChallengeOption,
)

from .validators import validate_generated_quiz, get_question_time_limit


QUIZ_TYPES = {
    Challenge.TYPE_TRIVIA,
    Challenge.TYPE_NEWS,
    Challenge.TYPE_ENTERTAINMENT,
    Challenge.TYPE_TECH,
    Challenge.TYPE_FINANCE,
    Challenge.TYPE_GENERAL,
}


DEFAULT_QUESTION_COUNT = 10
DEFAULT_POINTS_PER_QUESTION = 10


QUIZ_SYSTEM_PROMPT = """
You are the content-generation engine for a multiple-choice quiz platform.

Your task is to generate accurate, clear, self-contained multiple-choice
questions.

Return ONLY valid JSON.

Do not return Markdown.
Do not return explanations outside the JSON.
Do not return code fences.

Required JSON structure:

{
    "questions": [
        {
            "question": "Question text",
            "options": [
                {
                    "text": "Option A",
                    "is_correct": true
                },
                {
                    "text": "Option B",
                    "is_correct": false
                },
                {
                    "text": "Option C",
                    "is_correct": false
                },
                {
                    "text": "Option D",
                    "is_correct": false
                }
            ]
        }
    ]
}

Rules:

1. Every question must have exactly four options.
2. Every question must have exactly one correct option.
3. Options must be plausible and belong to the same subject domain.
4. Do not use "all of the above".
5. Do not use "none of the above".
6. Do not create duplicate options.
7. Do not create ambiguous questions.
8. Do not make the correct answer obvious because it is longer,
   more detailed, or differently written from the other options.
9. Do not invent facts.
10. Questions must be objectively answerable.
11. Do not use subjective questions such as "Which is the best?"
12. Do not reveal the answer inside the question.
13. Do not repeat the same question.
14. Do not repeat the same knowledge point unnecessarily.
15. When source material is supplied, use ONLY that source material
    for source-specific questions.
"""


def is_quiz_type(challenge_type):
    return challenge_type in QUIZ_TYPES


def get_question_count(challenge):
    config = challenge.content_config or {}

    value = config.get(
        "question_count",
        DEFAULT_QUESTION_COUNT,
    )

    try:
        value = int(value)
    except (TypeError, ValueError):
        raise ValueError("question_count must be an integer.")

    if value < 1:
        raise ValueError("question_count must be at least 1.")

    if value > 50:
        raise ValueError("question_count cannot exceed 50.")

    return value


def get_points_per_question(challenge):
    config = challenge.scoring_config or {}

    value = config.get(
        "points_per_question",
        DEFAULT_POINTS_PER_QUESTION,
    )

    try:
        value = int(value)
    except (TypeError, ValueError):
        raise ValueError(
            "scoring_config.points_per_question must be an integer."
        )

    if value < 0:
        raise ValueError(
            "points_per_question cannot be negative."
        )

    return value


def get_topic(challenge):
    config = challenge.content_config or {}

    topic = config.get("topic")

    if topic:
        return str(topic).strip()

    if challenge.title:
        return challenge.title.strip()

    return "General Knowledge"


def get_source(challenge):
    config = challenge.content_config or {}

    return config.get("source", "ai")


def get_source_text(challenge):
    config = challenge.content_config or {}

    source_text = config.get("source_text")

    if not source_text:
        return None

    source_text = str(source_text).strip()

    return source_text or None


def validate_quiz_generation_config(challenge):
    if not is_quiz_type(challenge.challenge_type):
        raise ValueError(
            "This challenge type is not handled by the quiz engine."
        )

    config = challenge.content_config or {}

    engine = config.get("engine", "quiz")

    if engine != "quiz":
        raise ValueError(
            "Challenge content_config.engine must be 'quiz'."
        )

    get_question_count(challenge)
    get_points_per_question(challenge)

    challenge_type = challenge.challenge_type

    if challenge_type == Challenge.TYPE_FINANCE:
        topic = get_topic(challenge)

        if not topic:
            raise ValueError(
                "Finance quizzes require a topic."
            )

    return True

def get_type_instructions(challenge):
    challenge_type = challenge.challenge_type
    topic = get_topic(challenge)
    source = get_source(challenge)

    if challenge_type == Challenge.TYPE_TRIVIA:
        return f"""
QUIZ TYPE: TRIVIA

Generate factual trivia questions about:

{topic}

Use established, objectively verifiable knowledge.
Avoid highly time-sensitive facts unless the supplied source material
explicitly establishes them.
"""

    if challenge_type == Challenge.TYPE_NEWS:
        return f"""
QUIZ TYPE: NEWS

Generate factual questions about current affairs, major news,
important events, public institutions, politics, business, sports,
technology, entertainment, and other significant news topics.

Focus on objectively verifiable information.

Topic:
{topic}

Do not create subjective questions.
Do not invent events, people, statements, or facts.
"""

    if challenge_type == Challenge.TYPE_ENTERTAINMENT:
        return f"""
QUIZ TYPE: ENTERTAINMENT

Generate factual entertainment questions about:

{topic}

Possible areas include:
- music
- movies
- television
- actors
- artists
- albums
- characters
- awards
- entertainment history
- popular culture

Questions must have objectively verifiable answers.
Avoid subjective questions such as "Who is the best?"
"""

    if challenge_type == Challenge.TYPE_TECH:
        return f"""
QUIZ TYPE: TECHNOLOGY

Generate factual technology questions about:

{topic}

Possible areas include:
- programming
- software
- hardware
- artificial intelligence
- databases
- networking
- cybersecurity
- web development
- mobile development
- computing history
- technology concepts

Questions must test actual knowledge rather than opinions.
Do not invent API behavior, software features, specifications,
or version information.
"""

    if challenge_type == Challenge.TYPE_FINANCE:
        return f"""
QUIZ TYPE: PERSONAL FINANCE / FINANCE EDUCATION

Generate educational, factual questions about:

{topic}

Suitable areas include:
- budgeting
- saving
- personal finance
- banking
- financial terminology
- investing concepts
- interest
- inflation
- risk
- credit
- taxes
- financial literacy

This is an educational quiz.

Do NOT provide personalized financial advice.
Do NOT tell the learner what asset, stock, cryptocurrency,
bank, loan, or investment they should choose.
Do NOT make predictions about financial markets.

Prefer stable financial concepts unless source material is supplied.
"""

    if challenge_type == Challenge.TYPE_GENERAL:
        return f"""
QUIZ TYPE: GENERAL KNOWLEDGE

Generate factual general-knowledge questions about:

{topic}

Use objectively verifiable knowledge from areas such as:
- history
- geography
- science
- culture
- society
- basic economics
- literature
- technology
- world knowledge

Keep questions suitable for a general audience.
"""

    raise ValueError(
        f"Unsupported quiz type: {challenge_type}"
    )


def build_generation_instructions(*, challenge):
    question_count = get_question_count(challenge)
    difficulty = challenge.difficulty
    topic = get_topic(challenge)
    source_text = get_source_text(challenge)

    instructions = f"""
Generate exactly {question_count} multiple-choice questions.

Difficulty:
{difficulty}

Topic:
{topic}

"""

    instructions += get_type_instructions(challenge)

    if challenge.description:
        instructions += f"""

Challenge description:

{challenge.description}
"""

    if source_text:
        instructions += f"""

SOURCE MATERIAL

Use the following source material as the authoritative material
for this quiz:

--- SOURCE START ---

{source_text}

--- SOURCE END ---

Do not introduce facts that are not supported by this source when
the question depends on the source.
"""

    instructions += """

Before returning the JSON, internally verify every question:

- exactly four options
- exactly one correct option
- no duplicate options
- no duplicate questions
- objectively verifiable answer
- plausible distractors
- no answer leakage
- no ambiguity
- correct answer is supported by the permitted knowledge/source

Return only the JSON object.
"""

    return instructions


def parse_generation_response(response):
    if isinstance(response, dict):
        return response

    if not isinstance(response, str):
        raise ValueError(
            "AI returned an unsupported response type."
        )

    text = response.strip()

    if not text:
        raise ValueError(
            "AI returned an empty response."
        )

    # Handle accidental ```json ... ``` responses.
    if text.startswith("```"):
        lines = text.splitlines()

        if lines and lines[0].startswith("```"):
            lines = lines[1:]

        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]

        text = "\n".join(lines).strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        raise ValueError(
            "AI returned invalid JSON."
        ) from exc


def generate_quiz(*, challenge):
    """
    Generate and validate quiz content.

    This function does NOT save questions to the database.
    It only performs:

        config validation
        -> prompt construction
        -> AI generation
        -> JSON parsing
        -> content validation
    """

    validate_quiz_generation_config(challenge)

    instructions = build_generation_instructions(
        challenge=challenge,
    )

    response = openai_chat(
        prompt=instructions,
        system=QUIZ_SYSTEM_PROMPT,
    )

    data = parse_generation_response(response)

    validate_generated_quiz(
        data,
        expected_count=get_question_count(challenge),
    )

    return data


@transaction.atomic
def save_generated_quiz(*, challenge, data):
    """
    Persist validated AI-generated questions and options.

    AI must already have been validated before this function is called.
    """

    validate_quiz_generation_config(challenge)

    validate_generated_quiz(
        data,
        expected_count=get_question_count(challenge),
    )

    time_limit_seconds = get_question_time_limit(
        challenge,
        question_count=len(data["questions"]),
    )

    points_per_question = get_points_per_question(
        challenge
    )

    # Do not leave half-generated quizzes in the database.
    ChallengeQuestion.objects.filter(
        challenge=challenge,
    ).delete()

    created_questions = []

    for question_index, question_data in enumerate(
        data["questions"],
        start=1,
    ):
        question = ChallengeQuestion.objects.create(
            challenge=challenge,
            question=question_data["question"].strip(),
            order=question_index,
            time_limit_seconds=time_limit_seconds,
            points=points_per_question,
        )

        options = []

        for option_index, option_data in enumerate(
            question_data["options"],
            start=1,
        ):
            option = ChallengeOption.objects.create(
                question=question,
                text=option_data["text"].strip(),
                order=option_index,
                is_correct=bool(
                    option_data["is_correct"]
                ),
            )

            options.append(option)

        created_questions.append(
            {
                "question": question,
                "options": options,
            }
        )

    return created_questions


def generate_and_save_quiz(*, challenge):
    validate_quiz_generation_config(challenge)

    generation, _ = ChallengeGeneration.objects.get_or_create(
        challenge=challenge,
        defaults={
            "provider": "openai",
            "status": ChallengeGeneration.STATUS_PENDING,
        },
    )

    instructions = build_generation_instructions(
        challenge=challenge,
    )

    generation.status = ChallengeGeneration.STATUS_GENERATING
    generation.prompt = instructions
    generation.error_message = ""

    generation.save(
        update_fields=[
            "status",
            "prompt",
            "error_message",
            "updated_at",
        ]
    )

    try:
        response = openai_chat(
            prompt=instructions,
            system=QUIZ_SYSTEM_PROMPT,
        )

        data = parse_generation_response(response)

        validate_generated_quiz(
            data,
            expected_count=get_question_count(challenge),
        )

        with transaction.atomic():
            questions = save_generated_quiz(
                challenge=challenge,
                data=data,
            )

            generation.generated_data = data
            generation.status = ChallengeGeneration.STATUS_APPROVED
            generation.generated_at = timezone.now()
            generation.error_message = ""

            generation.save(
                update_fields=[
                    "generated_data",
                    "status",
                    "generated_at",
                    "error_message",
                    "updated_at",
                ]
            )

        return {
            "generation": generation,
            "questions": questions,
            "data": data,
        }

    except Exception as exc:
        generation.status = ChallengeGeneration.STATUS_FAILED
        generation.error_message = str(exc)

        generation.save(
            update_fields=[
                "status",
                "error_message",
                "updated_at",
            ]
        )

        raise