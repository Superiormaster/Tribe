"""
Signal Puzzle Categories.

Contains the six approved puzzle categories:

1. Sequence
2. Transformation
3. Relationship
4. Classification
5. Constraint
6. Deduction

Each category exposes:
    - Its complete puzzle collection.
    - A difficulty-filtered collection.
    - Its total puzzle count.
"""

from .sequence import (
    SEQUENCE_PUZZLES,
    get_sequence_puzzles,
    get_sequence_puzzles_by_difficulty,
    get_sequence_puzzle_count,
)

from .transformation import (
    TRANSFORMATION_PUZZLES,
    get_transformation_puzzles,
    get_transformation_puzzles_by_difficulty,
    get_transformation_puzzle_count,
)

from .relationship import (
    RELATIONSHIP_PUZZLES,
    get_relationship_puzzles,
    get_relationship_puzzles_by_difficulty,
    get_relationship_puzzle_count,
)

from .classification import (
    CLASSIFICATION_PUZZLES,
    get_classification_puzzles,
    get_classification_puzzles_by_difficulty,
    get_classification_puzzle_count,
)

from .constraint import (
    CONSTRAINT_PUZZLES,
    get_constraint_puzzles,
    get_constraint_puzzles_by_difficulty,
    get_constraint_puzzle_count,
)

from .deduction import (
    DEDUCTION_PUZZLES,
    get_deduction_puzzles,
    get_deduction_puzzles_by_difficulty,
    get_deduction_puzzle_count,
)


# ======================================================
# ALL CATEGORY COLLECTIONS
# ======================================================

CATEGORY_COLLECTIONS = {
    "sequence": SEQUENCE_PUZZLES,
    "transformation": TRANSFORMATION_PUZZLES,
    "relationship": RELATIONSHIP_PUZZLES,
    "classification": CLASSIFICATION_PUZZLES,
    "constraint": CONSTRAINT_PUZZLES,
    "deduction": DEDUCTION_PUZZLES,
}


# ======================================================
# CATEGORY COUNTS
# ======================================================

def get_all_category_counts():
    """
    Return the number of puzzles in each category.
    """

    return {
        category: len(puzzles)
        for category, puzzles in CATEGORY_COLLECTIONS.items()
    }


# ======================================================
# DIFFICULTY COUNTS
# ======================================================

def get_all_difficulty_counts():
    """
    Return the number of puzzles at each difficulty.
    """

    difficulties = {
        "easy": 0,
        "medium": 0,
        "hard": 0,
    }

    for puzzles in CATEGORY_COLLECTIONS.values():
        for puzzle in puzzles:
            difficulties[puzzle["difficulty"]] += 1

    return difficulties


# ======================================================
# TOTAL COLLECTION COUNT
# ======================================================

def get_total_puzzle_count():
    """
    Return the total number of puzzles across all
    six categories.
    """

    return sum(
        len(puzzles)
        for puzzles in CATEGORY_COLLECTIONS.values()
    )