# challenges/services/head_to_head/games/signal_puzzles.py

import random
import secrets


class SignalPuzzleGenerator:
    """
    Server-authoritative puzzle generator for Tribe Signal.

    The client never receives server_state.
    Only public_state + the requesting player's private_view
    may be exposed.
    """

    CATEGORIES = (
        "sequence",
        "transformation",
        "relationship",
        "classification",
        "constraint",
        "deduction",
    )

    DIFFICULTIES = (
        "easy",
        "medium",
        "hard",
    )

    CATEGORY_WEIGHTS = {
        "easy": {
            "sequence": 30,
            "transformation": 20,
            "relationship": 20,
            "classification": 15,
            "constraint": 10,
            "deduction": 5,
        },
        "medium": {
            "sequence": 20,
            "transformation": 20,
            "relationship": 20,
            "classification": 15,
            "constraint": 15,
            "deduction": 10,
        },
        "hard": {
            "sequence": 15,
            "transformation": 20,
            "relationship": 20,
            "classification": 15,
            "constraint": 15,
            "deduction": 15,
        },
    }

    @classmethod
    def generate(
        cls,
        *,
        player_one_id,
        player_two_id,
        difficulty="medium",
    ):
        if difficulty not in cls.DIFFICULTIES:
            raise ValueError("Unsupported Signal difficulty.")

        seed = secrets.randbits(64)
        rng = random.Random(seed)

        category = cls._choose_category(
            rng=rng,
            difficulty=difficulty,
        )

        generators = {
            "sequence": cls._sequence,
            "transformation": cls._transformation,
            "relationship": cls._relationship,
            "classification": cls._classification,
            "constraint": cls._constraint,
            "deduction": cls._deduction,
        }

        puzzle = generators[category](
            rng=rng,
            difficulty=difficulty,
        )

        return cls._build(
            seed=seed,
            category=category,
            difficulty=difficulty,
            puzzle=puzzle,
            player_one_id=player_one_id,
            player_two_id=player_two_id,
        )

    @classmethod
    def _choose_category(cls, *, rng, difficulty):
        weights = cls.CATEGORY_WEIGHTS[difficulty]

        categories = list(weights.keys())
        values = [weights[item] for item in categories]

        return rng.choices(
            categories,
            weights=values,
            k=1,
        )[0]

    # ------------------------------------------------------------------
    # SEQUENCE
    # ------------------------------------------------------------------

    @classmethod
    def _sequence(cls, *, rng, difficulty):
        if difficulty == "easy":
            start = rng.randint(2, 10)
            step = rng.randint(2, 5)

            numbers = [
                start + (step * index)
                for index in range(5)
            ]

            answer = numbers[-1] + step

            examples = [
                {"position": i + 1, "value": value}
                for i, value in enumerate(numbers[:-1])
            ]

            return {
                "prompt": "What number should come next?",
                "answer": str(answer),
                "answer_type": "number",
                "examples": examples,
                "signals": [
                    {
                        "question": "Does the sequence increase by the same amount each time?",
                        "answer": True,
                    },
                    {
                        "question": "Is the step size greater than 3?",
                        "answer": step > 3,
                    },
                    {
                        "question": "Is the step size odd?",
                        "answer": step % 2 == 1,
                    },
                ],
            }

        if difficulty == "medium":
            start = rng.randint(2, 8)
            step = rng.randint(2, 5)

            numbers = [
                start + (step * index)
                for index in range(4)
            ]

            numbers.append(numbers[-1] + step)

            answer = numbers[-1] + step

            return {
                "prompt": "Identify the next value in the sequence.",
                "answer": str(answer),
                "answer_type": "number",
                "examples": [
                    {"position": i + 1, "value": value}
                    for i, value in enumerate(numbers[:-1])
                ],
                "signals": [
                    {
                        "question": "Is the difference between consecutive values constant?",
                        "answer": True,
                    },
                    {
                        "question": "Is the common difference even?",
                        "answer": step % 2 == 0,
                    },
                    {
                        "question": "Is the common difference greater than 3?",
                        "answer": step > 3,
                    },
                ],
            }

        # hard
        start = rng.randint(1, 5)
        multiplier = rng.choice((2, 3))
        increment = rng.randint(1, 4)

        numbers = [start]

        for _ in range(4):
            numbers.append(
                numbers[-1] * multiplier + increment
            )

        answer = numbers[-1] * multiplier + increment

        return {
            "prompt": "Find the next value in the sequence.",
            "answer": str(answer),
            "answer_type": "number",
            "examples": [
                {"position": i + 1, "value": value}
                for i, value in enumerate(numbers)
            ],
            "signals": [
                {
                    "question": "Does each step multiply the previous value?",
                    "answer": True,
                },
                {
                    "question": "Is the multiplier greater than 2?",
                    "answer": multiplier > 2,
                },
                {
                    "question": "Is a fixed number added after multiplication?",
                    "answer": True,
                },
            ],
        }

    # ------------------------------------------------------------------
    # TRANSFORMATION
    # ------------------------------------------------------------------

    @classmethod
    def _transformation(cls, *, rng, difficulty):
        operations = {
            "easy": [
                ("double", lambda value: value * 2),
                ("add_three", lambda value: value + 3),
            ],
            "medium": [
                ("double_add_one", lambda value: value * 2 + 1),
                ("triple_minus_two", lambda value: value * 3 - 2),
            ],
            "hard": [
                ("square_plus_one", lambda value: value * value + 1),
                ("double_plus_square", lambda value: value * 2 + value * value),
            ],
        }

        operation, transform = rng.choice(
            operations[difficulty]
        )

        values = rng.sample(range(2, 10), 4)

        examples = [
            {
                "input": value,
                "output": transform(value),
            }
            for value in values[:3]
        ]

        target = values[3]

        return {
            "prompt": "Apply the hidden transformation to the target.",
            "answer": str(transform(target)),
            "answer_type": "number",
            "examples": examples,
            "target": target,
            "signals": cls._transformation_signals(
                operation
            ),
        }

    @staticmethod
    def _transformation_signals(operation):
        return [
            {
                "question": "Does the rule multiply the input by itself?",
                "answer": "square" in operation,
            },
            {
                "question": "Does the rule contain a multiplication by two?",
                "answer": "double" in operation,
            },
            {
                "question": "Does the rule add a fixed value after transformation?",
                "answer": (
                    "add" in operation
                    or "plus" in operation
                    or "minus" in operation
                ),
            },
        ]

    # ------------------------------------------------------------------
    # RELATIONSHIP
    # ------------------------------------------------------------------

    @classmethod
    def _relationship(cls, *, rng, difficulty):
        pairs = [
            ("bird", "nest"),
            ("bee", "hive"),
            ("dog", "kennel"),
            ("teacher", "school"),
            ("doctor", "hospital"),
            ("book", "library"),
        ]

        first, second = rng.choice(pairs)

        alternatives = [
            pair for pair in pairs
            if pair != (first, second)
        ]

        clue_pair = rng.choice(alternatives)

        return {
            "prompt": "Complete the same relationship.",
            "answer": second,
            "answer_type": "text",
            "examples": [
                {
                    "left": first,
                    "right": second,
                },
            ],
            "target": clue_pair[0],
            "signals": [
                {
                    "question": "Is the relationship between an object and where it is commonly kept?",
                    "answer": True,
                },
                {
                    "question": "Is the answer a place?",
                    "answer": True,
                },
                {
                    "question": "Is the relationship connected to an animal?",
                    "answer": first in {
                        "bird",
                        "bee",
                        "dog",
                    },
                },
            ],
        }

    # ------------------------------------------------------------------
    # CLASSIFICATION
    # ------------------------------------------------------------------

    @classmethod
    def _classification(cls, *, rng, difficulty):
        groups = [
            {
                "items": ["Mercury", "Venus", "Earth"],
                "category": "planet",
                "odd": "Gold",
            },
            {
                "items": ["Apple", "Orange", "Banana"],
                "category": "fruit",
                "odd": "Carrot",
            },
            {
                "items": ["Piano", "Guitar", "Violin"],
                "category": "musical instrument",
                "odd": "Hammer",
            },
        ]

        selected = rng.choice(groups)

        items = list(selected["items"])
        items.append(selected["odd"])
        rng.shuffle(items)

        return {
            "prompt": "Identify the item that does not belong.",
            "answer": selected["odd"],
            "answer_type": "text",
            "examples": [
                {"item": item}
                for item in items
            ],
            "signals": [
                {
                    "question": "Do most of the items belong to the same broad category?",
                    "answer": True,
                },
                {
                    "question": "Is the odd item part of that category?",
                    "answer": False,
                },
                {
                    "question": "Are the majority of the items tangible things?",
                    "answer": True,
                },
            ],
        }

    # ------------------------------------------------------------------
    # CONSTRAINT
    # ------------------------------------------------------------------

    @classmethod
    def _constraint(cls, *, rng, difficulty):
        numbers = rng.sample(range(10, 40), 5)

        even_numbers = [
            number for number in numbers
            if number % 2 == 0
        ]

        if not even_numbers:
            even_numbers = [numbers[0] + (numbers[0] % 2)]

        answer = str(
            min(even_numbers)
        )

        return {
            "prompt": "Find the smallest value satisfying the hidden condition.",
            "answer": answer,
            "answer_type": "number",
            "examples": [
                {"value": number}
                for number in numbers
            ],
            "signals": [
                {
                    "question": "Must the answer be even?",
                    "answer": True,
                },
                {
                    "question": "Must the answer be smaller than 25?",
                    "answer": int(answer) < 25,
                },
                {
                    "question": "Is the answer divisible by four?",
                    "answer": int(answer) % 4 == 0,
                },
            ],
        }

    # ------------------------------------------------------------------
    # DEDUCTION
    # ------------------------------------------------------------------

    @classmethod
    def _deduction(cls, *, rng, difficulty):
        people = ["Ada", "Ben", "Chris"]

        order = list(people)
        rng.shuffle(order)

        first, second, third = order

        return {
            "prompt": (
                f"{first} finished before {second}. "
                f"{second} finished before {third}. "
                "Who finished first?"
            ),
            "answer": first,
            "answer_type": "text",
            "examples": [],
            "signals": [
                {
                    "question": "Is the first person mentioned guaranteed to be first?",
                    "answer": True,
                },
                {
                    "question": "Is the middle person first?",
                    "answer": False,
                },
                {
                    "question": "Does the ordering contain three people?",
                    "answer": True,
                },
            ],
        }

    # ------------------------------------------------------------------
    # BUILD SERVER / PUBLIC / PRIVATE STATE
    # ------------------------------------------------------------------

    @classmethod
    def _build(
        cls,
        *,
        seed,
        category,
        difficulty,
        puzzle,
        player_one_id,
        player_two_id,
    ):
        examples = puzzle.get("examples", [])

        if len(examples) >= 4:
            player_one_examples = examples[:2]
            player_two_examples = examples[2:4]
            public_examples = examples[4:]
        elif len(examples) == 3:
            player_one_examples = examples[:1]
            player_two_examples = examples[1:3]
            public_examples = examples[:1]
        else:
            player_one_examples = examples
            player_two_examples = examples
            public_examples = []

        server_state = {
            "seed": seed,
            "category": category,
            "difficulty": difficulty,
            "prompt": puzzle["prompt"],
            "answer": puzzle["answer"],
            "answer_type": puzzle["answer_type"],
            "target": puzzle.get("target"),
            "examples": examples,
            "signals": {
                str(index + 1): signal
                for index, signal in enumerate(
                    puzzle["signals"]
                )
            },
            "private_views": {
                str(player_one_id): {
                    "examples": player_one_examples,
                },
                str(player_two_id): {
                    "examples": player_two_examples,
                },
            },
            "public_state": {
                "category": category,
                "difficulty": difficulty,
                "prompt": puzzle["prompt"],
                "examples": public_examples,
                "target": puzzle.get("target"),
            },
        }

        return {
            "server_state": server_state,
            "public_state": server_state["public_state"],
        }