"""
Signal Classification Puzzle Collection.

Category:
    classification

Purpose:
    Test a player's ability to identify shared
    properties and distinguish items that do not
    belong to a particular group.

Difficulty levels:
    easy
    medium
    hard

Puzzle IDs:
    SIG-CLS-E-XXXX
    SIG-CLS-M-XXXX
    SIG-CLS-H-XXXX
"""

from copy import deepcopy


CLASSIFICATION_PUZZLES = [

    # ==================================================
    # EASY PUZZLES
    # ==================================================

    {
        "id": "SIG-CLS-E-0001",
        "category": "classification",
        "difficulty": "easy",
        "prompt": "Which item does not belong: Apple, Mango, Orange, Carrot?",
        "examples": [
            {"item_1": "Apple", "item_2": "Mango"},
            {"item_3": "Orange", "item_4": "Carrot"},
        ],
        "answer": "carrot",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are apple, mango, and orange fruits?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-E-0002",
        "category": "classification",
        "difficulty": "easy",
        "prompt": "Which item does not belong: Dog, Cat, Goat, Eagle?",
        "examples": [
            {"item_1": "Dog", "item_2": "Cat"},
            {"item_3": "Goat", "item_4": "Eagle"},
        ],
        "answer": "eagle",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are dog, cat, and goat mammals?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-E-0003",
        "category": "classification",
        "difficulty": "easy",
        "prompt": "Which item does not belong: Monday, Tuesday, January, Friday?",
        "examples": [
            {"item_1": "Monday", "item_2": "Tuesday"},
            {"item_3": "January", "item_4": "Friday"},
        ],
        "answer": "january",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are Monday, Tuesday, and Friday days of the week?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-E-0004",
        "category": "classification",
        "difficulty": "easy",
        "prompt": "Which item does not belong: Circle, Square, Triangle, Cube?",
        "examples": [
            {"item_1": "Circle", "item_2": "Square"},
            {"item_3": "Triangle", "item_4": "Cube"},
        ],
        "answer": "cube",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are circle, square, and triangle two-dimensional shapes?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-E-0005",
        "category": "classification",
        "difficulty": "easy",
        "prompt": "Which item does not belong: Hammer, Saw, Screwdriver, Banana?",
        "examples": [
            {"item_1": "Hammer", "item_2": "Saw"},
            {"item_3": "Screwdriver", "item_4": "Banana"},
        ],
        "answer": "banana",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are hammer, saw, and screwdriver tools?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # MEDIUM PUZZLES
    # ==================================================

    {
        "id": "SIG-CLS-M-0001",
        "category": "classification",
        "difficulty": "medium",
        "prompt": "Which item does not belong: Mercury, Venus, Earth, Moon?",
        "examples": [
            {"item_1": "Mercury", "item_2": "Venus"},
            {"item_3": "Earth", "item_4": "Moon"},
        ],
        "answer": "moon",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are Mercury, Venus, and Earth planets orbiting the Sun?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-M-0002",
        "category": "classification",
        "difficulty": "medium",
        "prompt": "Which item does not belong: Copper, Iron, Aluminium, Plastic?",
        "examples": [
            {"item_1": "Copper", "item_2": "Iron"},
            {"item_3": "Aluminium", "item_4": "Plastic"},
        ],
        "answer": "plastic",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are copper, iron, and aluminium metals?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-M-0003",
        "category": "classification",
        "difficulty": "medium",
        "prompt": "Which item does not belong: Violin, Cello, Guitar, Flute?",
        "examples": [
            {"item_1": "Violin", "item_2": "Cello"},
            {"item_3": "Guitar", "item_4": "Flute"},
        ],
        "answer": "flute",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are violin, cello, and guitar string instruments?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-M-0004",
        "category": "classification",
        "difficulty": "medium",
        "prompt": "Which item does not belong: Kilogram, Gram, Litre, Milligram?",
        "examples": [
            {"item_1": "Kilogram", "item_2": "Gram"},
            {"item_3": "Litre", "item_4": "Milligram"},
        ],
        "answer": "litre",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are kilogram, gram, and milligram units of mass?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-M-0005",
        "category": "classification",
        "difficulty": "medium",
        "prompt": "Which item does not belong: Square, Rectangle, Rhombus, Sphere?",
        "examples": [
            {"item_1": "Square", "item_2": "Rectangle"},
            {"item_3": "Rhombus", "item_4": "Sphere"},
        ],
        "answer": "sphere",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are square, rectangle, and rhombus two-dimensional quadrilaterals?",
                "answer": True,
            },
        ],
    },

    # ==================================================
    # HARD PUZZLES
    # ==================================================

    {
        "id": "SIG-CLS-H-0001",
        "category": "classification",
        "difficulty": "hard",
        "prompt": "Which item does not belong: Sodium, Potassium, Lithium, Neon?",
        "examples": [
            {"item_1": "Sodium", "item_2": "Potassium"},
            {"item_3": "Lithium", "item_4": "Neon"},
        ],
        "answer": "neon",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are sodium, potassium, and lithium alkali metals?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-H-0002",
        "category": "classification",
        "difficulty": "hard",
        "prompt": "Which item does not belong: Mitosis, Meiosis, Binary Fission, Photosynthesis?",
        "examples": [
            {"item_1": "Mitosis", "item_2": "Meiosis"},
            {"item_3": "Binary Fission", "item_4": "Photosynthesis"},
        ],
        "answer": "photosynthesis",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are mitosis, meiosis, and binary fission methods of cell reproduction or division?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-H-0003",
        "category": "classification",
        "difficulty": "hard",
        "prompt": "Which item does not belong: HTTP, FTP, SMTP, HTML?",
        "examples": [
            {"item_1": "HTTP", "item_2": "FTP"},
            {"item_3": "SMTP", "item_4": "HTML"},
        ],
        "answer": "html",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are HTTP, FTP, and SMTP communication protocols?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-H-0004",
        "category": "classification",
        "difficulty": "hard",
        "prompt": "Which item does not belong: Granite, Basalt, Obsidian, Marble?",
        "examples": [
            {"item_1": "Granite", "item_2": "Basalt"},
            {"item_3": "Obsidian", "item_4": "Marble"},
        ],
        "answer": "marble",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are granite, basalt, and obsidian igneous rocks?",
                "answer": True,
            },
        ],
    },

    {
        "id": "SIG-CLS-H-0005",
        "category": "classification",
        "difficulty": "hard",
        "prompt": "Which item does not belong: TCP, UDP, IP, CSS?",
        "examples": [
            {"item_1": "TCP", "item_2": "UDP"},
            {"item_3": "IP", "item_4": "CSS"},
        ],
        "answer": "css",
        "answer_type": "text",
        "signals": [
            {
                "question": "Are TCP, UDP, and IP networking protocols?",
                "answer": True,
            },
        ],
    },
]


# ======================================================
# CATEGORY ACCESS
# ======================================================

def get_classification_puzzles():
    """
    Return the complete classification collection.

    A deep copy prevents external code from modifying
    the original puzzle definitions.
    """

    return deepcopy(CLASSIFICATION_PUZZLES)


def get_classification_puzzles_by_difficulty(difficulty):
    """
    Return classification puzzles for one difficulty.
    """

    if difficulty not in ("easy", "medium", "hard"):
        raise ValueError(
            f"Unsupported classification difficulty: {difficulty}"
        )

    return deepcopy([
        puzzle
        for puzzle in CLASSIFICATION_PUZZLES
        if puzzle["difficulty"] == difficulty
    ])


def get_classification_puzzle_count():
    """
    Return the total number of classification puzzles.
    """

    return len(CLASSIFICATION_PUZZLES)