"""
Loop Logistics resource management.

Responsible for:
- Managing station inventories.
- Adding resources to stations.
- Checking resource availability.
- Reserving resources for deliveries.
- Completing resource transfers.
- Releasing reservations.

This module does not handle TRBC, wallets or rewards.
"""


class LogisticsResourceManager:

    def __init__(self):
        raise TypeError(
            "LogisticsResourceManager is a static utility class."
        )

    @staticmethod
    def create(station_ids=None):
        """
        Create an inventory and reservation state.

        Inventory structure:
        {
            "station_1": {
                "food": 20,
                "materials": 10
            }
        }
        """

        if station_ids is None:
            station_ids = []

        if not isinstance(station_ids, (list, tuple, set)):
            raise ValueError("Station IDs must be a collection.")

        inventory = {}

        for station_id in station_ids:
            if not LogisticsResourceManager._valid_id(station_id):
                raise ValueError("Invalid station ID.")

            if station_id in inventory:
                raise ValueError("Duplicate station ID.")

            inventory[station_id] = {}

        return {
            "inventory": inventory,
            "reservations": {},
        }

    @staticmethod
    def validate(state):
        """Validate the complete resource state."""

        if not isinstance(state, dict):
            return False, "Resource state must be an object."

        inventory = state.get("inventory")
        reservations = state.get("reservations")

        if not isinstance(inventory, dict):
            return False, "Inventory must be a dictionary."

        if not isinstance(reservations, dict):
            return False, "Reservations must be a dictionary."

        for station_id, resources in inventory.items():
            if not LogisticsResourceManager._valid_id(station_id):
                return False, "Invalid station ID in inventory."

            if not isinstance(resources, dict):
                return False, "Station inventory must be a dictionary."

            for resource_id, quantity in resources.items():
                if not LogisticsResourceManager._valid_id(resource_id):
                    return False, "Invalid resource ID."

                if not LogisticsResourceManager._valid_quantity(quantity):
                    return False, "Invalid resource quantity."

        for delivery_id, reservation in reservations.items():
            if not LogisticsResourceManager._valid_id(delivery_id):
                return False, "Invalid reservation ID."

            if not isinstance(reservation, dict):
                return False, "Reservation must be an object."

            required = (
                "source",
                "destination",
                "resource_id",
                "quantity",
                "status",
            )

            if any(field not in reservation for field in required):
                return False, "Reservation is missing required fields."

            if (
                reservation["source"] not in inventory
                or reservation["destination"] not in inventory
            ):
                return False, "Reservation references an unknown station."

            if not LogisticsResourceManager._valid_id(
                reservation["resource_id"]
            ):
                return False, "Invalid reserved resource ID."

            if not LogisticsResourceManager._valid_quantity(
                reservation["quantity"]
            ) or reservation["quantity"] == 0:
                return False, "Invalid reserved quantity."

            if reservation["source"] == reservation["destination"]:
                return False, "Reservation stations must be different."

            if reservation["status"] not in (
                "reserved",
                "completed",
                "released",
            ):
                return False, "Invalid reservation status."

        return True, None

    @staticmethod
    def add_resource(state, station_id, resource_id, quantity):
        """Add resources to a station's inventory."""

        inventory = state.get("inventory", {})

        if station_id not in inventory:
            return False, "Station does not exist."

        if not LogisticsResourceManager._valid_id(resource_id):
            return False, "Invalid resource ID."

        if (
            not LogisticsResourceManager._valid_quantity(quantity)
            or quantity == 0
        ):
            return False, "Quantity must be a positive integer."

        current = inventory[station_id].get(resource_id, 0)

        inventory[station_id][resource_id] = current + quantity

        return True, inventory[station_id][resource_id]

    @staticmethod
    def get_quantity(state, station_id, resource_id):
        """Return the available quantity of a resource."""

        inventory = state.get("inventory", {})

        if station_id not in inventory:
            return 0

        return inventory[station_id].get(resource_id, 0)

    @staticmethod
    def reserve_for_delivery(
        state,
        delivery_id,
        source,
        destination,
        resource_id,
        quantity,
    ):
        """
        Reserve resources for a delivery.

        The quantity is deducted from available inventory immediately.
        It is credited to the destination only when delivery completes.
        """

        if not LogisticsResourceManager._valid_id(delivery_id):
            return False, "Invalid delivery ID."

        if delivery_id in state.get("reservations", {}):
            return False, "This delivery already has a reservation."

        inventory = state.get("inventory", {})

        if source not in inventory or destination not in inventory:
            return False, "Source or destination station does not exist."

        if source == destination:
            return False, "Source and destination must differ."

        if not LogisticsResourceManager._valid_id(resource_id):
            return False, "Invalid resource ID."

        if (
            not LogisticsResourceManager._valid_quantity(quantity)
            or quantity == 0
        ):
            return False, "Quantity must be a positive integer."

        available = inventory[source].get(resource_id, 0)

        if available < quantity:
            return False, "Insufficient resources at source station."

        inventory[source][resource_id] = available - quantity

        state["reservations"][delivery_id] = {
            "source": source,
            "destination": destination,
            "resource_id": resource_id,
            "quantity": quantity,
            "status": "reserved",
        }

        return True, state["reservations"][delivery_id].copy()

    @staticmethod
    def complete_delivery(state, delivery_id):
        """
        Credit reserved resources to the destination station.

        A reservation can only be completed once.
        """

        reservation = state.get(
            "reservations", {}
        ).get(delivery_id)

        if reservation is None:
            return False, "Resource reservation does not exist."

        if reservation["status"] != "reserved":
            return False, "Reservation is no longer active."

        destination = reservation["destination"]
        resource_id = reservation["resource_id"]
        quantity = reservation["quantity"]

        inventory = state["inventory"]

        if destination not in inventory:
            return False, "Destination station no longer exists."

        current = inventory[destination].get(resource_id, 0)

        inventory[destination][resource_id] = current + quantity

        reservation["status"] = "completed"

        return True, {
            "station_id": destination,
            "resource_id": resource_id,
            "quantity_delivered": quantity,
            "available_quantity": inventory[destination][resource_id],
        }

    @staticmethod
    def release_reservation(state, delivery_id):
        """
        Return reserved resources to their source station.

        Intended for cancelled or expired deliveries.
        """

        reservation = state.get(
            "reservations", {}
        ).get(delivery_id)

        if reservation is None:
            return False, "Resource reservation does not exist."

        if reservation["status"] != "reserved":
            return False, "Reservation is no longer active."

        source = reservation["source"]
        resource_id = reservation["resource_id"]
        quantity = reservation["quantity"]

        inventory = state["inventory"]

        if source not in inventory:
            return False, "Source station no longer exists."

        current = inventory[source].get(resource_id, 0)

        inventory[source][resource_id] = current + quantity

        reservation["status"] = "released"

        return True, {
            "station_id": source,
            "resource_id": resource_id,
            "quantity_returned": quantity,
            "available_quantity": inventory[source][resource_id],
        }

    @staticmethod
    def _valid_id(value):
        return (
            isinstance(value, str)
            and bool(value.strip())
        )

    @staticmethod
    def _valid_quantity(value):
        return (
            isinstance(value, int)
            and not isinstance(value, bool)
            and value >= 0
        )