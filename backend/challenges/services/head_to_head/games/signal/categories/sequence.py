"""
Signal Sequence Puzzle Collection.

Category:
    sequence

Purpose:
    Test a player's ability to identify numerical
    patterns and determine the next value.

Difficulty levels:
    easy
    medium
    hard

Puzzle IDs:
    SIG-SEQ-E-XXXX
    SIG-SEQ-M-XXXX
    SIG-SEQ-H-XXXX
"""


SEQUENCE_PUZZLES = [

    # ==================================================
    # EASY PUZZLES
    # ==================================================

    {
        "id": "SIG-SEQ-E-0001",
        "category": "sequence",
        "difficulty": "easy",
        "prompt": "What number comes next? 2, 4, 6, 8, ?",
        "examples": [
            {"position_1": 2, "position_2": 4},
            {"position_3": 6, "position_4": 8},
        ],
        "answer": "10",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the sequence increase by the same amount each time?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-E-0002",
        "category": "sequence",
        "difficulty": "easy",
        "prompt": "What number comes next? 5, 10, 15, 20, ?",
        "examples": [
            {"position_1": 5, "position_2": 10},
            {"position_3": 15, "position_4": 20},
        ],
        "answer": "25",
        "answer_type": "number",
        "signals": [
            {
                "question": "Is the difference between consecutive numbers 5?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-E-0003",
        "category": "sequence",
        "difficulty": "easy",
        "prompt": "What number comes next? 30, 27, 24, 21, ?",
        "examples": [
            {"position_1": 30, "position_2": 27},
            {"position_3": 24, "position_4": 21},
        ],
        "answer": "18",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does each step subtract 3?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-E-0004",
        "category": "sequence",
        "difficulty": "easy",
        "prompt": "What number comes next? 3, 6, 9, 12, ?",
        "examples": [
            {"position_1": 3, "position_2": 6},
            {"position_3": 9, "position_4": 12},
        ],
        "answer": "15",
        "answer_type": "number",
        "signals": [
            {
                "question": "Are the numbers consecutive multiples of 3?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-E-0005",
        "category": "sequence",
        "difficulty": "easy",
        "prompt": "What number comes next? 1, 2, 4, 8, ?",
        "examples": [
            {"position_1": 1, "position_2": 2},
            {"position_3": 4, "position_4": 8},
        ],
        "answer": "16",
        "answer_type": "number",
        "signals": [
            {
                "question": "Is each number twice the previous number?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # MEDIUM PUZZLES
    # ==================================================

    {
        "id": "SIG-SEQ-M-0001",
        "category": "sequence",
        "difficulty": "medium",
        "prompt": "What number comes next? 2, 5, 10, 17, 26, ?",
        "examples": [
            {"position_1": 2, "position_2": 5},
            {"position_3": 10, "position_4": 17},
            {"position_5": 26},
        ],
        "answer": "37",
        "answer_type": "number",
        "signals": [
            {
                "question": "Are the differences between consecutive terms increasing?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-M-0002",
        "category": "sequence",
        "difficulty": "medium",
        "prompt": "What number comes next? 1, 4, 9, 16, 25, ?",
        "examples": [
            {"position_1": 1, "position_2": 4},
            {"position_3": 9, "position_4": 16},
            {"position_5": 25},
        ],
        "answer": "36",
        "answer_type": "number",
        "signals": [
            {
                "question": "Are these consecutive perfect squares?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-M-0003",
        "category": "sequence",
        "difficulty": "medium",
        "prompt": "What number comes next? 3, 6, 12, 24, 48, ?",
        "examples": [
            {"position_1": 3, "position_2": 6},
            {"position_3": 12, "position_4": 24},
            {"position_5": 48},
        ],
        "answer": "96",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does each term double the previous term?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-M-0004",
        "category": "sequence",
        "difficulty": "medium",
        "prompt": "What number comes next? 100, 96, 88, 76, 60, ?",
        "examples": [
            {"position_1": 100, "position_2": 96},
            {"position_3": 88, "position_4": 76},
            {"position_5": 60},
        ],
        "answer": "40",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the amount subtracted increase by 4 each time?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-M-0005",
        "category": "sequence",
        "difficulty": "medium",
        "prompt": "What number comes next? 2, 6, 12, 20, 30, ?",
        "examples": [
            {"position_1": 2, "position_2": 6},
            {"position_3": 12, "position_4": 20},
            {"position_5": 30},
        ],
        "answer": "42",
        "answer_type": "number",
        "signals": [
            {
                "question": "Can each term be represented as a number multiplied by the next integer?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # HARD PUZZLES
    # ==================================================

    {
        "id": "SIG-SEQ-H-0001",
        "category": "sequence",
        "difficulty": "hard",
        "prompt": "What number comes next? 2, 3, 8, 27, 112, ?",
        "examples": [
            {"position_1": 2, "position_2": 3},
            {"position_3": 8, "position_4": 27},
            {"position_5": 112},
        ],
        "answer": "565",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does each step multiply by an increasing integer and then add an increasing integer?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-H-0002",
        "category": "sequence",
        "difficulty": "hard",
        "prompt": "What number comes next? 1, 2, 6, 15, 31, 56, ?",
        "examples": [
            {"position_1": 1, "position_2": 2},
            {"position_3": 6, "position_4": 15},
            {"position_5": 31, "position_6": 56},
        ],
        "answer": "92",
        "answer_type": "number",
        "signals": [
            {
                "question": "Are the consecutive differences 1, 4, 9, 16, and 25?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-H-0003",
        "category": "sequence",
        "difficulty": "hard",
        "prompt": "What number comes next? 4, 7, 13, 25, 49, ?",
        "examples": [
            {"position_1": 4, "position_2": 7},
            {"position_3": 13, "position_4": 25},
            {"position_5": 49},
        ],
        "answer": "97",
        "answer_type": "number",
        "signals": [
            {
                "question": "Is each new term twice the previous term minus 1?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-H-0004",
        "category": "sequence",
        "difficulty": "hard",
        "prompt": "What number comes next? 2, 5, 14, 41, 122, ?",
        "examples": [
            {"position_1": 2, "position_2": 5},
            {"position_3": 14, "position_4": 41},
            {"position_5": 122},
        ],
        "answer": "365",
        "answer_type": "number",
        "signals": [
            {
                "question": "Is each new term three times the previous term minus 1?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-SEQ-H-0005",
        "category": "sequence",
        "difficulty": "hard",
        "prompt": "What number comes next? 1, 3, 7, 15, 31, 63, ?",
        "examples": [
            {"position_1": 1, "position_2": 3},
            {"position_3": 7, "position_4": 15},
            {"position_5": 31, "position_6": 63},
        ],
        "answer": "127",
        "answer_type": "number",
        "signals": [
            {
                "question": "Is each term twice the previous term plus 1?",
                "answer": True,
            },
        ],
    },
]


# ======================================================
# CATEGORY ACCESS
# ======================================================

def get_sequence_puzzles():
    """
    Return the complete sequence collection.

    A copy is returned so callers cannot accidentally
    modify the original puzzle definitions.
    """

    from copy import deepcopy

    return deepcopy(SEQUENCE_PUZZLES)


def get_sequence_puzzles_by_difficulty(difficulty):
    """
    Return sequence puzzles for one difficulty.
    """

    if difficulty not in ("easy", "medium", "hard"):
        raise ValueError(
            f"Unsupported sequence difficulty: {difficulty}"
        )

    from copy import deepcopy

    return deepcopy([
        puzzle
        for puzzle in SEQUENCE_PUZZLES
        if puzzle["difficulty"] == difficulty
    ])


def get_sequence_puzzle_count():
    """
    Return the total number of sequence puzzles.
    """

    return len(SEQUENCE_PUZZLES)