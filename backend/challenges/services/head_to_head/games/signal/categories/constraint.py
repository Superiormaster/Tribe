"""
Signal Constraint Puzzle Collection.

Category:
    constraint

Purpose:
    Test a player's ability to evaluate multiple
    conditions and identify the candidate satisfying
    all constraints.

Difficulty levels:
    easy
    medium
    hard

Puzzle IDs:
    SIG-CST-E-XXXX
    SIG-CST-M-XXXX
    SIG-CST-H-XXXX

Important:
    Every correct answer must appear among the
    displayed candidates.
"""

from copy import deepcopy


CONSTRAINT_PUZZLES = [

    # ==================================================
    # EASY PUZZLES
    # ==================================================

    {
        "id": "SIG-CST-E-0001",
        "category": "constraint",
        "difficulty": "easy",
        "prompt": "Which number is greater than 10, less than 20, and even? Candidates: 9, 12, 15, 22.",
        "examples": [
            {"candidate_1": 9, "candidate_2": 12},
            {"candidate_3": 15, "candidate_4": 22},
        ],
        "answer": "12",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be greater than 10?",
                "answer": True,
            },
            {
                "question": "Must the answer be even?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-E-0002",
        "category": "constraint",
        "difficulty": "easy",
        "prompt": "Which number is greater than 5, less than 15, and odd? Candidates: 4, 7, 10, 16.",
        "examples": [
            {"candidate_1": 4, "candidate_2": 7},
            {"candidate_3": 10, "candidate_4": 16},
        ],
        "answer": "7",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be greater than 5 and less than 15?",
                "answer": True,
            },
            {
                "question": "Must the answer be odd?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-E-0003",
        "category": "constraint",
        "difficulty": "easy",
        "prompt": "Which number is a multiple of 3 and greater than 10? Candidates: 8, 12, 14, 20.",
        "examples": [
            {"candidate_1": 8, "candidate_2": 12},
            {"candidate_3": 14, "candidate_4": 20},
        ],
        "answer": "12",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be divisible by 3?",
                "answer": True,
            },
            {
                "question": "Must the answer be greater than 10?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-E-0004",
        "category": "constraint",
        "difficulty": "easy",
        "prompt": "Which number is even, greater than 10, and less than 25? Candidates: 9, 14, 21, 27.",
        "examples": [
            {"candidate_1": 9, "candidate_2": 14},
            {"candidate_3": 21, "candidate_4": 27},
        ],
        "answer": "14",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be even?",
                "answer": True,
            },
            {
                "question": "Must the answer be between 10 and 25?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-E-0005",
        "category": "constraint",
        "difficulty": "easy",
        "prompt": "Which number is greater than 20, odd, and divisible by 5? Candidates: 18, 25, 30, 42.",
        "examples": [
            {"candidate_1": 18, "candidate_2": 25},
            {"candidate_3": 30, "candidate_4": 42},
        ],
        "answer": "25",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be greater than 20?",
                "answer": True,
            },
            {
                "question": "Must the answer be odd and divisible by 5?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # MEDIUM PUZZLES
    # ==================================================

    {
        "id": "SIG-CST-M-0001",
        "category": "constraint",
        "difficulty": "medium",
        "prompt": "Find the number that is greater than 20, divisible by 4, and less than 40. Candidates: 18, 24, 30, 42.",
        "examples": [
            {"candidate_1": 18, "candidate_2": 24},
            {"candidate_3": 30, "candidate_4": 42},
        ],
        "answer": "24",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be divisible by 4?",
                "answer": True,
            },
            {
                "question": "Must the answer be strictly between 20 and 40?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-M-0002",
        "category": "constraint",
        "difficulty": "medium",
        "prompt": "Which number is a perfect square, greater than 10, and less than 50? Candidates: 9, 16, 27, 52.",
        "examples": [
            {"candidate_1": 9, "candidate_2": 16},
            {"candidate_3": 27, "candidate_4": 52},
        ],
        "answer": "16",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be a perfect square?",
                "answer": True,
            },
            {
                "question": "Must the answer be greater than 10 and less than 50?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-M-0003",
        "category": "constraint",
        "difficulty": "medium",
        "prompt": "Which number is divisible by both 3 and 5, even, greater than 20, and less than 50? Candidates: 18, 25, 30, 45.",
        "examples": [
            {"candidate_1": 18, "candidate_2": 25},
            {"candidate_3": 30, "candidate_4": 45},
        ],
        "answer": "30",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be divisible by both 3 and 5?",
                "answer": True,
            },
            {
                "question": "Must the answer be even?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-M-0004",
        "category": "constraint",
        "difficulty": "medium",
        "prompt": "Which number is odd, a multiple of 7, and greater than 20? Candidates: 14, 21, 28, 36.",
        "examples": [
            {"candidate_1": 14, "candidate_2": 21},
            {"candidate_3": 28, "candidate_4": 36},
        ],
        "answer": "21",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be a multiple of 7?",
                "answer": True,
            },
            {
                "question": "Must the answer be odd and greater than 20?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-M-0005",
        "category": "constraint",
        "difficulty": "medium",
        "prompt": "Which number is greater than 30, divisible by 6, and less than 60? Candidates: 24, 36, 45, 66.",
        "examples": [
            {"candidate_1": 24, "candidate_2": 36},
            {"candidate_3": 45, "candidate_4": 66},
        ],
        "answer": "36",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be divisible by 6?",
                "answer": True,
            },
            {
                "question": "Must the answer be between 30 and 60?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # HARD PUZZLES
    # ==================================================

    {
        "id": "SIG-CST-H-0001",
        "category": "constraint",
        "difficulty": "hard",
        "prompt": "Find the number that is a perfect square, divisible by 3, even, greater than 20, and less than 100. Candidates: 16, 36, 49, 81.",
        "examples": [
            {"candidate_1": 16, "candidate_2": 36},
            {"candidate_3": 49, "candidate_4": 81},
        ],
        "answer": "36",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be a perfect square?",
                "answer": True,
            },
            {
                "question": "Must the answer be both even and divisible by 3?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-H-0002",
        "category": "constraint",
        "difficulty": "hard",
        "prompt": "Which number is divisible by 4, 6, and 9, greater than 30, and less than 80? Candidates: 24, 36, 48, 90.",
        "examples": [
            {"candidate_1": 24, "candidate_2": 36},
            {"candidate_3": 48, "candidate_4": 90},
        ],
        "answer": "36",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be divisible by 4, 6, and 9?",
                "answer": True,
            },
            {
                "question": "Must the answer be strictly between 30 and 80?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-H-0003",
        "category": "constraint",
        "difficulty": "hard",
        "prompt": "Find the number that is prime, greater than 30, less than 40, and leaves a remainder of 1 when divided by 6. Candidates: 31, 35, 43, 49.",
        "examples": [
            {"candidate_1": 31, "candidate_2": 35},
            {"candidate_3": 43, "candidate_4": 49},
        ],
        "answer": "31",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be prime?",
                "answer": True,
            },
            {
                "question": "Must the answer be less than 40 and leave a remainder of 1 when divided by 6?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-H-0004",
        "category": "constraint",
        "difficulty": "hard",
        "prompt": "Which number is a perfect cube, even, greater than 10, and less than 100? Candidates: 8, 16, 64, 125.",
        "examples": [
            {"candidate_1": 8, "candidate_2": 16},
            {"candidate_3": 64, "candidate_4": 125},
        ],
        "answer": "64",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be a perfect cube?",
                "answer": True,
            },
            {
                "question": "Must the answer be even and between 10 and 100?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CST-H-0005",
        "category": "constraint",
        "difficulty": "hard",
        "prompt": "Find the number that is divisible by 5, is a perfect square, is odd, is greater than 20, and is less than 200. Candidates: 25, 50, 100, 150.",
        "examples": [
            {"candidate_1": 25, "candidate_2": 50},
            {"candidate_3": 100, "candidate_4": 150},
        ],
        "answer": "25",
        "answer_type": "number",
        "signals": [
            {
                "question": "Must the answer be divisible by 5 and be a perfect square?",
                "answer": True,
            },
            {
                "question": "Must the answer be odd?",
                "answer": True,
            },
        ],
    },
]


# ======================================================
# CATEGORY ACCESS
# ======================================================

def get_constraint_puzzles():
    """
    Return the complete constraint collection.

    A deep copy prevents external code from modifying
    the original puzzle definitions.
    """

    return deepcopy(CONSTRAINT_PUZZLES)


def get_constraint_puzzles_by_difficulty(difficulty):
    """
    Return constraint puzzles for one difficulty.
    """

    if difficulty not in ("easy", "medium", "hard"):
        raise ValueError(
            f"Unsupported constraint difficulty: {difficulty}"
        )

    return deepcopy([
        puzzle
        for puzzle in CONSTRAINT_PUZZLES
        if puzzle["difficulty"] == difficulty
    ])


def get_constraint_puzzle_count():
    """
    Return the total number of constraint puzzles.
    """

    return len(CONSTRAINT_PUZZLES)