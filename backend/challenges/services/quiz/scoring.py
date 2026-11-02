from decimal import Decimal


ZERO = Decimal("0")


def calculate_question_score(
    *,
    question,
    option,
    response_time_ms=None,
):
    if not option.is_correct:
        return ZERO

    points = Decimal(question.points)

    # Base quiz scoring.
    # Time bonuses can be added later through scoring_config.
    return points