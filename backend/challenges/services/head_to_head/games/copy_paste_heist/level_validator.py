"""
Copy-Paste Heist level validator.

Validates level structure before a level enters the game.
Does not determine whether a level is solvable.
"""


class HeistLevelValidator:

    REQUIRED_FIELDS = (
        "width",
        "height",
        "player_start",
        "exit",
        "objects",
        "hazards",
        "switches",
        "doors",
    )

    ENTITY_COLLECTIONS = (
        "objects",
        "hazards",
        "switches",
        "doors",
    )

    @classmethod
    def validate(cls, level):
        if not isinstance(level, dict):
            return False, "Level must be a dictionary."

        for field in cls.REQUIRED_FIELDS:
            if field not in level:
                return False, f"Missing required field: {field}"

        width = level["width"]
        height = level["height"]

        if not cls._is_positive_integer(width):
            return False, "Level width must be a positive integer."

        if not cls._is_positive_integer(height):
            return False, "Level height must be a positive integer."

        if width > 50 or height > 50:
            return False, "Level dimensions cannot exceed 50."

        for field in ("player_start", "exit"):
            position = level[field]

            if not cls._is_valid_position(position, width, height):
                return False, f"Invalid {field} position."

        if level["player_start"] == level["exit"]:
            return False, "Player start and exit cannot be the same."

        for collection in cls.ENTITY_COLLECTIONS:
            entities = level[collection]

            if not isinstance(entities, list):
                return False, f"{collection} must be a list."

            for entity in entities:
                if not isinstance(entity, dict):
                    return False, (
                        f"Every entry in {collection} must be a dictionary."
                    )

                valid, error = cls._validate_entity(
                    entity,
                    collection,
                    width,
                    height,
                )

                if not valid:
                    return False, error

        valid, error = cls._validate_unique_ids(level)

        if not valid:
            return False, error

        if "walls" in level:
            valid, error = cls._validate_walls(
                level["walls"],
                width,
                height,
            )

            if not valid:
                return False, error

        return True, None

    @classmethod
    def _validate_entity(
        cls,
        entity,
        collection,
        width,
        height,
    ):
        entity_id = entity.get("id")

        if not isinstance(entity_id, str) or not entity_id.strip():
            return False, f"Every {collection} entry needs a valid ID."

        position = entity.get("position")

        if not cls._is_valid_position(position, width, height):
            return False, (
                f"Entity '{entity_id}' has an invalid position."
            )

        if "type" in entity:
            if (
                not isinstance(entity["type"], str)
                or not entity["type"].strip()
            ):
                return False, (
                    f"Entity '{entity_id}' has an invalid type."
                )

        if collection == "objects":
            for field in ("copyable", "movable"):
                if field in entity and not isinstance(
                    entity[field],
                    bool,
                ):
                    return False, (
                        f"Object '{entity_id}' has an invalid "
                        f"'{field}' property."
                    )

        if collection == "doors":
            if "locked" in entity and not isinstance(
                entity["locked"],
                bool,
            ):
                return False, (
                    f"Door '{entity_id}' has an invalid locked property."
                )

            if "open" in entity and not isinstance(
                entity["open"],
                bool,
            ):
                return False, (
                    f"Door '{entity_id}' has an invalid open property."
                )

        if collection == "switches":
            if "active" in entity and not isinstance(
                entity["active"],
                bool,
            ):
                return False, (
                    f"Switch '{entity_id}' has an invalid active property."
                )

        return True, None

    @classmethod
    def _validate_unique_ids(cls, level):
        seen = set()

        for collection in cls.ENTITY_COLLECTIONS:
            for entity in level[collection]:
                entity_id = entity["id"]

                if entity_id in seen:
                    return False, (
                        f"Duplicate entity ID: '{entity_id}'."
                    )

                seen.add(entity_id)

        return True, None

    @classmethod
    def _validate_walls(cls, walls, width, height):
        if not isinstance(walls, list):
            return False, "Walls must be a list."

        seen = set()

        for position in walls:
            if not cls._is_valid_position(position, width, height):
                return False, "A wall has an invalid position."

            position_key = tuple(position)

            if position_key in seen:
                return False, "Duplicate wall position."

            seen.add(position_key)

        return True, None

    @staticmethod
    def _is_positive_integer(value):
        return (
            isinstance(value, int)
            and not isinstance(value, bool)
            and value > 0
        )

    @staticmethod
    def _is_valid_position(position, width, height):
        if not isinstance(position, (list, tuple)):
            return False

        if len(position) != 2:
            return False

        x, y = position

        if (
            isinstance(x, bool)
            or isinstance(y, bool)
            or not isinstance(x, int)
            or not isinstance(y, int)
        ):
            return False

        return 0 <= x < width and 0 <= y < height