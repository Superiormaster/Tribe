"""
Signal Transformation Puzzle Collection.

Category:
    transformation

Purpose:
    Test a player's ability to identify operations
    and apply transformation rules.

Difficulty levels:
    easy
    medium
    hard

Puzzle IDs:
    SIG-TRN-E-XXXX
    SIG-TRN-M-XXXX
    SIG-TRN-H-XXXX
"""

from copy import deepcopy


TRANSFORMATION_PUZZLES = [

    # ==================================================
    # EASY PUZZLES
    # ==================================================

    {
        "id": "SIG-TRN-E-0001",
        "category": "transformation",
        "difficulty": "easy",
        "prompt": "A machine changes 3 into 7 and 5 into 9. What does it change 8 into?",
        "examples": [
            {"input": 3, "output": 7},
            {"input": 5, "output": 9},
        ],
        "answer": "12",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine add 4 to every input?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-E-0002",
        "category": "transformation",
        "difficulty": "easy",
        "prompt": "A machine changes 2 into 6 and 4 into 12. What does it change 7 into?",
        "examples": [
            {"input": 2, "output": 6},
            {"input": 4, "output": 12},
        ],
        "answer": "21",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine multiply every input by 3?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-E-0003",
        "category": "transformation",
        "difficulty": "easy",
        "prompt": "A machine changes 10 into 7 and 15 into 12. What does it change 20 into?",
        "examples": [
            {"input": 10, "output": 7},
            {"input": 15, "output": 12},
        ],
        "answer": "17",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine subtract 3 from every input?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-E-0004",
        "category": "transformation",
        "difficulty": "easy",
        "prompt": "A machine changes 2 into 4 and 5 into 25. What does it change 8 into?",
        "examples": [
            {"input": 2, "output": 4},
            {"input": 5, "output": 25},
        ],
        "answer": "64",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine multiply each input by itself?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-E-0005",
        "category": "transformation",
        "difficulty": "easy",
        "prompt": "A machine changes 4 into 9 and 7 into 12. What does it change 11 into?",
        "examples": [
            {"input": 4, "output": 9},
            {"input": 7, "output": 12},
        ],
        "answer": "16",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine add 5 to every input?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # MEDIUM PUZZLES
    # ==================================================

    {
        "id": "SIG-TRN-M-0001",
        "category": "transformation",
        "difficulty": "medium",
        "prompt": "A machine changes 2 into 7 and 4 into 19. What does it change 6 into?",
        "examples": [
            {"input": 2, "output": 7},
            {"input": 4, "output": 19},
        ],
        "answer": "37",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine square the input and then add 3?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-M-0002",
        "category": "transformation",
        "difficulty": "medium",
        "prompt": "A machine changes 2 into 5 and 4 into 17. What does it change 7 into?",
        "examples": [
            {"input": 2, "output": 5},
            {"input": 4, "output": 17},
        ],
        "answer": "50",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine square the input and then add 1?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-M-0003",
        "category": "transformation",
        "difficulty": "medium",
        "prompt": "A machine changes 3 into 8 and 5 into 24. What does it change 7 into?",
        "examples": [
            {"input": 3, "output": 8},
            {"input": 5, "output": 24},
        ],
        "answer": "48",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine square the input and then subtract 1?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-M-0004",
        "category": "transformation",
        "difficulty": "medium",
        "prompt": "A machine changes 2 into 6 and 3 into 12. What does it change 5 into?",
        "examples": [
            {"input": 2, "output": 6},
            {"input": 3, "output": 12},
        ],
        "answer": "30",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine multiply the input by the next integer?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-M-0005",
        "category": "transformation",
        "difficulty": "medium",
        "prompt": "A machine changes 2 into 8 and 4 into 64. What does it change 5 into?",
        "examples": [
            {"input": 2, "output": 8},
            {"input": 4, "output": 64},
        ],
        "answer": "125",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine raise each input to the power of 3?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # HARD PUZZLES
    # ==================================================

    {
        "id": "SIG-TRN-H-0001",
        "category": "transformation",
        "difficulty": "hard",
        "prompt": "A machine changes 2 into 11 and 3 into 30. What does it change 5 into?",
        "examples": [
            {"input": 2, "output": 11},
            {"input": 3, "output": 30},
        ],
        "answer": "128",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine cube the input and then add 3?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-H-0002",
        "category": "transformation",
        "difficulty": "hard",
        "prompt": "A machine changes 2 into 9 and 3 into 28. What does it change 5 into?",
        "examples": [
            {"input": 2, "output": 9},
            {"input": 3, "output": 28},
        ],
        "answer": "126",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine cube the input and then add 1?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-H-0003",
        "category": "transformation",
        "difficulty": "hard",
        "prompt": "A machine changes 2 into 14 and 3 into 24. What does it change 5 into?",
        "examples": [
            {"input": 2, "output": 14},
            {"input": 3, "output": 24},
        ],
        "answer": "56",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine square the input, multiply the result by 2, and then add 6?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-H-0004",
        "category": "transformation",
        "difficulty": "hard",
        "prompt": "A machine changes 2 into 18 and 3 into 37. What does it change 4 into?",
        "examples": [
            {"input": 2, "output": 18},
            {"input": 3, "output": 37},
        ],
        "answer": "74",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine cube the input and then add 10?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-TRN-H-0005",
        "category": "transformation",
        "difficulty": "hard",
        "prompt": "A machine changes 2 into 20 and 3 into 45. What does it change 5 into?",
        "examples": [
            {"input": 2, "output": 20},
            {"input": 3, "output": 45},
        ],
        "answer": "125",
        "answer_type": "number",
        "signals": [
            {
                "question": "Does the machine multiply the square of the input by 5?",
                "answer": True,
            },
        ],
    },
]


# ======================================================
# CATEGORY ACCESS
# ======================================================

def get_transformation_puzzles():
    """
    Return the complete transformation collection.

    A deep copy prevents external code from modifying
    the original puzzle definitions.
    """

    return deepcopy(TRANSFORMATION_PUZZLES)


def get_transformation_puzzles_by_difficulty(difficulty):
    """
    Return transformation puzzles for one difficulty.
    """

    if difficulty not in ("easy", "medium", "hard"):
        raise ValueError(
            f"Unsupported transformation difficulty: {difficulty}"
        )

    return deepcopy([
        puzzle
        for puzzle in TRANSFORMATION_PUZZLES
        if puzzle["difficulty"] == difficulty
    ])


def get_transformation_puzzle_count():
    """
    Return the total number of transformation puzzles.
    """

    return len(TRANSFORMATION_PUZZLES)