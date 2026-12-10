"""
Copy-Paste Heist action definitions.
"""

from enum import Enum


class HeistAction(str, Enum):
    MOVE = "move"
    COPY = "copy"
    PASTE = "paste"
    INTERACT = "interact"
    SUBMIT = "submit"


ACTIONS = tuple(action.value for action in HeistAction)


class HeistActionValidator:
    """
    Performs basic action and payload validation.

    Spatial and gameplay validation belongs in engine.py.
    """

    @staticmethod
    def validate(action, value):
        if action not in ACTIONS:
            return False, "Unsupported action."

        if not isinstance(value, dict):
            return False, "Action value must be an object."

        if action == HeistAction.MOVE.value:
            return HeistActionValidator._validate_move(value)

        if action == HeistAction.COPY.value:
            return HeistActionValidator._validate_copy(value)

        if action == HeistAction.PASTE.value:
            return HeistActionValidator._validate_paste(value)

        if action == HeistAction.INTERACT.value:
            return HeistActionValidator._validate_interact(value)

        if action == HeistAction.SUBMIT.value:
            return True, None

        return False, "Invalid action."

    @staticmethod
    def _validate_move(value):
        direction = value.get("direction")

        if direction not in ("up", "down", "left", "right"):
            return False, "Invalid movement direction."

        return True, None

    @staticmethod
    def _validate_copy(value):
        object_id = value.get("object_id")

        if not isinstance(object_id, str) or not object_id.strip():
            return False, "A valid object_id is required."

        return True, None

    @staticmethod
    def _validate_paste(value):
        position = value.get("position")

        if (
            not isinstance(position, (list, tuple))
            or len(position) != 2
        ):
            return False, "Position must contain x and y coordinates."

        x, y = position

        if (
            isinstance(x, bool)
            or isinstance(y, bool)
            or not isinstance(x, int)
            or not isinstance(y, int)
        ):
            return False, "Coordinates must be integers."

        return True, None

    @staticmethod
    def _validate_interact(value):
        object_id = value.get("object_id")

        if not isinstance(object_id, str) or not object_id.strip():
            return False, "A valid object_id is required."

        return True, None