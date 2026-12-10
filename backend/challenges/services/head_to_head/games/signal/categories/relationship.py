"""
Signal Relationship Puzzle Collection.

Category:
    relationship

Purpose:
    Test a player's ability to identify relationships
    between objects, concepts, people, and processes.

Difficulty levels:
    easy
    medium
    hard

Puzzle IDs:
    SIG-REL-E-XXXX
    SIG-REL-M-XXXX
    SIG-REL-H-XXXX
"""

from copy import deepcopy


RELATIONSHIP_PUZZLES = [

    # ==================================================
    # EASY PUZZLES
    # ==================================================

    {
        "id": "SIG-REL-E-0001",
        "category": "relationship",
        "difficulty": "easy",
        "prompt": "Hot is to cold as day is to what?",
        "examples": [
            {"first": "hot", "related": "cold"},
        ],
        "answer": "night",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are hot and cold opposites?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-E-0002",
        "category": "relationship",
        "difficulty": "easy",
        "prompt": "Bird is to nest as bee is to what?",
        "examples": [
            {"animal": "bird", "home": "nest"},
        ],
        "answer": "hive",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does the relationship describe an animal and its home?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-E-0003",
        "category": "relationship",
        "difficulty": "easy",
        "prompt": "Hand is to glove as foot is to what?",
        "examples": [
            {"body_part": "hand", "worn_item": "glove"},
        ],
        "answer": "sock",
        "answer_type": "text",
        "signals": [
            {
                "question": "Is the second item something normally worn on the first body part?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-E-0004",
        "category": "relationship",
        "difficulty": "easy",
        "prompt": "Puppy is to dog as kitten is to what?",
        "examples": [
            {"young_animal": "puppy", "adult_animal": "dog"},
        ],
        "answer": "cat",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does the relationship connect a young animal to its adult form?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-E-0005",
        "category": "relationship",
        "difficulty": "easy",
        "prompt": "Author is to book as composer is to what?",
        "examples": [
            {"creator": "author", "creation": "book"},
        ],
        "answer": "music",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does the relationship connect a creator to something they create?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # MEDIUM PUZZLES
    # ==================================================

    {
        "id": "SIG-REL-M-0001",
        "category": "relationship",
        "difficulty": "medium",
        "prompt": "Thermometer is to temperature as barometer is to what?",
        "examples": [
            {"instrument": "thermometer", "measures": "temperature"},
        ],
        "answer": "air pressure",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does a barometer measure atmospheric pressure?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-M-0002",
        "category": "relationship",
        "difficulty": "medium",
        "prompt": "Seed is to plant as egg is to what?",
        "examples": [
            {"starting_stage": "seed", "developed_form": "plant"},
        ],
        "answer": "bird",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does the relationship connect an early developmental stage to the organism that develops from it?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-M-0003",
        "category": "relationship",
        "difficulty": "medium",
        "prompt": "Scalpel is to surgeon as chisel is to what?",
        "examples": [
            {"tool": "scalpel", "professional": "surgeon"},
        ],
        "answer": "sculptor",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does the relationship connect a specialised tool to a professional who uses it?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-M-0004",
        "category": "relationship",
        "difficulty": "medium",
        "prompt": "Compass is to direction as clock is to what?",
        "examples": [
            {"instrument": "compass", "indicates": "direction"},
        ],
        "answer": "time",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does the relationship connect an instrument to the information it indicates?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-M-0005",
        "category": "relationship",
        "difficulty": "medium",
        "prompt": "Key is to lock as password is to what?",
        "examples": [
            {"access_method": "key", "secured_item": "lock"},
        ],
        "answer": "account",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does the relationship connect something used to gain access with what it unlocks or protects?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # HARD PUZZLES
    # ==================================================

    {
        "id": "SIG-REL-H-0001",
        "category": "relationship",
        "difficulty": "hard",
        "prompt": "Anemometer is to wind speed as hygrometer is to what?",
        "examples": [
            {"instrument": "anemometer", "measures": "wind speed"},
        ],
        "answer": "humidity",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are both instruments used to measure atmospheric conditions?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-H-0002",
        "category": "relationship",
        "difficulty": "hard",
        "prompt": "Foundation is to building as premise is to what?",
        "examples": [
            {"supporting_element": "foundation", "supported_structure": "building"},
        ],
        "answer": "argument",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does a premise provide a foundational statement supporting an argument?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-H-0003",
        "category": "relationship",
        "difficulty": "hard",
        "prompt": "Caterpillar is to butterfly as tadpole is to what?",
        "examples": [
            {"early_life_stage": "caterpillar", "adult_form": "butterfly"},
        ],
        "answer": "frog",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does the relationship describe an animal before and after metamorphosis?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-H-0004",
        "category": "relationship",
        "difficulty": "hard",
        "prompt": "Insulation is to heat transfer as soundproofing is to what?",
        "examples": [
            {"protective_method": "insulation", "reduced_process": "heat transfer"},
        ],
        "answer": "sound transmission",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does each method reduce the transmission of something through a material or structure?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-REL-H-0005",
        "category": "relationship",
        "difficulty": "hard",
        "prompt": "Thermostat is to temperature as governor is to what?",
        "examples": [
            {"regulating_device": "thermostat", "regulated_variable": "temperature"},
        ],
        "answer": "speed",
        "answer_type": "text",
        "signals": [
            {
                "question": "Does each device regulate a particular operating variable?",
                "answer": True,
            },
        ],
    },
]


# ======================================================
# CATEGORY ACCESS
# ======================================================

def get_relationship_puzzles():
    """
    Return the complete relationship collection.

    A deep copy prevents external code from modifying
    the original puzzle definitions.
    """

    return deepcopy(RELATIONSHIP_PUZZLES)


def get_relationship_puzzles_by_difficulty(difficulty):
    """
    Return relationship puzzles for one difficulty.
    """

    if difficulty not in ("easy", "medium", "hard"):
        raise ValueError(
            f"Unsupported relationship difficulty: {difficulty}"
        )

    return deepcopy([
        puzzle
        for puzzle in RELATIONSHIP_PUZZLES
        if puzzle["difficulty"] == difficulty
    ])


def get_relationship_puzzle_count():
    """
    Return the total number of relationship puzzles.
    """

    return len(RELATIONSHIP_PUZZLES)