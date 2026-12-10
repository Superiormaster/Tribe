from decimal import Decimal


def serialize_decimal(value: Decimal) -> str:
    if value == 0:
        return "0"

    return format(value, "f")

def make_json_safe(value):
    """
    Recursively convert Decimal values into strings
    before storing data in JSONFields.
    """

    if isinstance(value, Decimal):
        return serialize_decimal(value)

    if isinstance(value, dict):
        return {
            key: make_json_safe(item)
            for key, item in value.items()
        }

    if isinstance(value, (list, tuple)):
        return [
            make_json_safe(item)
            for item in value
        ]

    return value