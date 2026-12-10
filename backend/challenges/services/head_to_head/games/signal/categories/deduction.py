"""
Signal Deduction Puzzle Collection.

Category:
    deduction

Purpose:
    Test a player's ability to combine clues,
    eliminate impossible possibilities, and reach
    a logically supported conclusion.

Difficulty levels:
    easy
    medium
    hard

Puzzle IDs:
    SIG-DED-E-XXXX
    SIG-DED-M-XXXX
    SIG-DED-H-XXXX
"""

from copy import deepcopy


DEDUCTION_PUZZLES = [

    # ==================================================
    # EASY PUZZLES
    # ==================================================

    {
        "id": "SIG-DED-E-0001",
        "category": "deduction",
        "difficulty": "easy",
        "prompt": (
            "Ada, Ben, and Chika are standing in a line. "
            "Ada is ahead of Ben. Ben is ahead of Chika. "
            "Who is standing first?"
        ),
        "examples": [
            {"person_1": "Ada", "person_2": "Ben"},
            {"person_2": "Ben", "person_3": "Chika"},
        ],
        "answer": "Ada",
        "answer_type": "text",
        "signals": [
            {
                "question": "Is Ada ahead of Ben?",
                "answer": True,
            },
            {
                "question": "Is Ben ahead of Chika?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-E-0002",
        "category": "deduction",
        "difficulty": "easy",
        "prompt": (
            "Three boxes are red, blue, and green. "
            "The red box is heavier than the blue box. "
            "The green box is heavier than the red box. "
            "Which box is heaviest?"
        ),
        "examples": [
            {"comparison_1": "red > blue"},
            {"comparison_2": "green > red"},
        ],
        "answer": "green",
        "answer_type": "text",
        "signals": [
            {
                "question": "Is the green box heavier than the red box?",
                "answer": True,
            },
            {
                "question": "Is the red box heavier than the blue box?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-E-0003",
        "category": "deduction",
        "difficulty": "easy",
        "prompt": (
            "Four friends — Tunde, Mary, John, and Zainab — "
            "each own a different pet: a dog, cat, fish, or bird. "
            "Mary owns the cat. John owns the fish. "
            "Zainab does not own the dog. Tunde does not own "
            "the cat or fish. Which pet does Tunde own?"
        ),
        "examples": [
            {"Mary": "cat"},
            {"John": "fish"},
            {"Zainab": "not dog"},
            {"Tunde": "not cat or fish"},
        ],
        "answer": "dog",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are all four pets different?",
                "answer": True,
            },
            {
                "question": "Can Zainab own the dog?",
                "answer": False,
            },
        ],
    },

    {
        "id": "SIG-DED-E-0004",
        "category": "deduction",
        "difficulty": "easy",
        "prompt": (
            "Amina is older than Bisi. "
            "Bisi is older than Chidi. "
            "Who is the youngest?"
        ),
        "examples": [
            {"older_person": "Amina", "younger_person": "Bisi"},
            {"older_person": "Bisi", "younger_person": "Chidi"},
        ],
        "answer": "Chidi",
        "answer_type": "text",
        "signals": [
            {
                "question": "Is Bisi older than Chidi?",
                "answer": True,
            },
            {
                "question": "Is Amina older than Bisi?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-E-0005",
        "category": "deduction",
        "difficulty": "easy",
        "prompt": (
            "Three runners finish a race in different positions. "
            "Kola finishes before Musa. "
            "Musa finishes before Zainab. "
            "Who finishes last?"
        ),
        "examples": [
            {"finishes_before": "Kola > Musa"},
            {"finishes_before": "Musa > Zainab"},
        ],
        "answer": "Zainab",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does Musa finish before Zainab?",
                "answer": True,
            },
            {
                "question": "Does Kola finish before Musa?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # MEDIUM PUZZLES
    # ==================================================

    {
        "id": "SIG-DED-M-0001",
        "category": "deduction",
        "difficulty": "medium",
        "prompt": (
            "Four people — Ada, Bayo, Chika, and David — "
            "are standing in a line. Ada is ahead of Bayo. "
            "Chika is behind Bayo but ahead of David. "
            "Who is standing last?"
        ),
        "examples": [
            {"position_rule_1": "Ada > Bayo"},
            {"position_rule_2": "Bayo > Chika > David"},
        ],
        "answer": "David",
        "answer_type": "text",
        "signals": [
            {
                "question": "Is Chika ahead of David?",
                "answer": True,
            },
            {
                "question": "Is Bayo ahead of Chika?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-M-0002",
        "category": "deduction",
        "difficulty": "medium",
        "prompt": (
            "Three different books — History, Science, and Art — "
            "occupy positions 1, 2, and 3 on a shelf, with "
            "exactly one book in each position. The History book "
            "is not first. The Art book is after the History book. "
            "Which book must be first?"
        ),
        "examples": [
            {"position_rule_1": "History is not first"},
            {"position_rule_2": "Art is after History"},
        ],
        "answer": "science",
        "answer_type": "text",
        "signals": [
            {
                "question": "Is the History book in the first position?",
                "answer": False,
            },
            {
                "question": "Must the Art book appear after the History book?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-M-0003",
        "category": "deduction",
        "difficulty": "medium",
        "prompt": (
            "Four students — Femi, Grace, Helen, and Isaac — "
            "each choose exactly one different subject: Mathematics, "
            "English, Biology, and History. Every subject is chosen "
            "by exactly one student. Femi chooses Mathematics. "
            "Grace chooses English. Helen does not choose Biology. "
            "Which subject must Isaac choose?"
        ),
        "examples": [
            {"Femi": "Mathematics"},
            {"Grace": "English"},
            {"Helen": "not Biology"},
        ],
        "answer": "biology",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are all four students assigned different subjects?",
                "answer": True,
            },
            {
                "question": "Does Helen choose a subject other than Biology?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-M-0004",
        "category": "deduction",
        "difficulty": "medium",
        "prompt": (
            "Three containers — A, B, and C — hold three different "
            "items: a ball, a coin, and a key. Each container holds "
            "exactly one item, and each item is used exactly once. "
            "Container A does not hold the ball. Container B holds "
            "the key. What does Container C hold?"
        ),
        "examples": [
            {"container_A": "not ball"},
            {"container_B": "key"},
        ],
        "answer": "ball",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does Container B hold the key?",
                "answer": True,
            },
            {
                "question": "Can Container A hold the ball?",
                "answer": False,
            },
        ],
    },

    {
        "id": "SIG-DED-M-0005",
        "category": "deduction",
        "difficulty": "medium",
        "prompt": (
            "Four houses are numbered 1, 2, 3, and 4. "
            "Each house has a different color: blue, red, green, "
            "or yellow. The yellow house is number 1. "
            "The green house is number 4. The blue house is "
            "immediately before the red house. What number "
            "is the red house?"
        ),
        "examples": [
            {"yellow_house": 1},
            {"green_house": 4},
            {"blue_house": "immediately before red house"},
        ],
        "answer": "3",
        "answer_type": "number",
        "signals": [
            {
                "question": "Is the yellow house number 1?",
                "answer": True,
            },
            {
                "question": "Must the blue house be immediately before the red house?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # HARD PUZZLES
    # ==================================================

    {
        "id": "SIG-DED-H-0001",
        "category": "deduction",
        "difficulty": "hard",
        "prompt": (
            "Five people — Ada, Bayo, Chika, Dami, and Emeka — "
            "finish a race in different positions. Ada finishes "
            "before Chika. Bayo finishes after Dami but before "
            "Emeka. Chika finishes after Emeka. Who finishes last?"
        ),
        "examples": [
            {"rule_1": "Ada before Chika"},
            {"rule_2": "Dami before Bayo before Emeka"},
            {"rule_3": "Emeka before Chika"},
        ],
        "answer": "Chika",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does Chika finish after Emeka?",
                "answer": True,
            },
            {
                "question": "Does Emeka finish after Bayo?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-H-0002",
        "category": "deduction",
        "difficulty": "hard",
        "prompt": (
            "Four people — Kemi, Lara, Musa, and Noah — "
            "each own a different pet: a cat, dog, bird, or fish. "
            "Kemi does not own the cat or fish. Lara owns the dog. "
            "Musa does not own the bird. Noah owns neither the "
            "cat nor the dog. Which pet does Kemi own?"
        ),
        "examples": [
            {"Kemi": "not cat or fish"},
            {"Lara": "dog"},
            {"Musa": "not bird"},
            {"Noah": "not cat or dog"},
        ],
        "answer": "bird",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does Lara own the dog?",
                "answer": True,
            },
            {
                "question": "Can Kemi own the cat or fish?",
                "answer": False,
            },
        ],
    },

    {
        "id": "SIG-DED-H-0003",
        "category": "deduction",
        "difficulty": "hard",
        "prompt": (
            "Five different boxes — black, white, red, blue, "
            "and green — occupy positions 1 through 5 in a row, "
            "with exactly one box in each position. The black box "
            "is somewhere before the white box. The red box is "
            "immediately after the black box. The blue box is "
            "position 5. The green box is before the black box. "
            "Which box must occupy position 1?"
        ),
        "examples": [
            {"rule_1": "Green before Black"},
            {"rule_2": "Black immediately before Red"},
            {"rule_3": "Black before White"},
            {"rule_4": "Blue is position 5"},
        ],
        "answer": "green",
        "answer_type": "text",
        "signals": [
            {
                "question": "Must green appear before black?",
                "answer": True,
            },
            {
                "question": "Must blue occupy position 5?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-H-0004",
        "category": "deduction",
        "difficulty": "hard",
        "prompt": (
            "Four different meetings — A, B, C, and D — are "
            "scheduled in four consecutive time slots, with "
            "exactly one meeting per slot. Meeting A is before C. "
            "Meeting B is immediately after A. Meeting D is "
            "after C. Which meeting is scheduled first?"
        ),
        "examples": [
            {"rule_1": "A before C"},
            {"rule_2": "B immediately after A"},
            {"rule_3": "D after C"},
        ],
        "answer": "A",
        "answer_type": "text",
        "signals": [
            {
                "question": "Must B immediately follow A?",
                "answer": True,
            },
            {
                "question": "Must D occur after C?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-DED-H-0005",
        "category": "deduction",
        "difficulty": "hard",
        "prompt": (
            "Five different people — A, B, C, D, and E — "
            "stand in a line, occupying positions 1 through 5. "
            "A is before C. B is after A but before D. "
            "E is after D. C is before E. Who must occupy "
            "position 1?"
        ),
        "examples": [
            {"rule_1": "A before C"},
            {"rule_2": "A before B before D"},
            {"rule_3": "D before E"},
            {"rule_4": "C before E"},
        ],
        "answer": "A",
        "answer_type": "text",
        "signals": [
            {
                "question": "Must A be before B?",
                "answer": True,
            },
            {
                "question": "Must D be before E?",
                "answer": True,
            },
        ],
    },
]


# ======================================================
# CATEGORY ACCESS
# ======================================================

def get_deduction_puzzles():
    """
    Return the complete deduction collection.

    A deep copy prevents external code from modifying
    the original puzzle definitions.
    """

    return deepcopy(DEDUCTION_PUZZLES)


def get_deduction_puzzles_by_difficulty(difficulty):
    """
    Return deduction puzzles for one difficulty.
    """

    if difficulty not in ("easy", "medium", "hard"):
        raise ValueError(
            f"Unsupported deduction difficulty: {difficulty}"
        )

    return deepcopy([
        puzzle
        for puzzle in DEDUCTION_PUZZLES
        if puzzle["difficulty"] == difficulty
    ])


def get_deduction_puzzle_count():
    """
    Return the total number of deduction puzzles.
    """

    return len(DEDUCTION_PUZZLES)