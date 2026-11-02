from decimal import Decimal


def serialize_decimal(value: Decimal) -> str:
    if value == 0:
        return "0"

    return format(value, "f")