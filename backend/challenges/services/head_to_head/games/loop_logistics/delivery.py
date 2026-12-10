"""
Loop Logistics delivery management.

Responsible for:
- Creating delivery orders.
- Assigning transport routes.
- Dispatching vehicles.
- Tracking vehicle movement.
- Completing deliveries.
- Detecting expired deliveries.

Resource inventory and scoring are handled separately.
"""

from datetime import datetime, timezone
from uuid import uuid4

from .routing import LogisticsRouting


class LogisticsDelivery:

    STATUS_PENDING = "pending"
    STATUS_DISPATCHED = "dispatched"
    STATUS_DELIVERED = "delivered"
    STATUS_EXPIRED = "expired"

    @staticmethod
    def create(
        deliveries,
        source,
        destination,
        resource_id,
        quantity,
        deadline=None,
    ):
        """Create a new delivery order."""

        if not isinstance(deliveries, list):
            return False, "Deliveries must be a list."

        if not isinstance(source, str) or not source.strip():
            return False, "Invalid source station."

        if not isinstance(destination, str) or not destination.strip():
            return False, "Invalid destination station."

        if source == destination:
            return False, "Source and destination must differ."

        if not isinstance(resource_id, str) or not resource_id.strip():
            return False, "Invalid resource ID."

        if (
            isinstance(quantity, bool)
            or not isinstance(quantity, int)
            or quantity <= 0
        ):
            return False, "Quantity must be a positive integer."

        if deadline is not None:
            if not isinstance(deadline, str):
                return False, "Deadline must be an ISO datetime string."

            try:
                parsed_deadline = datetime.fromisoformat(
                    deadline.replace("Z", "+00:00")
                )

                if parsed_deadline.tzinfo is None:
                    return False, "Deadline must include a timezone."

            except ValueError:
                return False, "Invalid deadline format."

        delivery = {
            "id": str(uuid4()),
            "source": source,
            "destination": destination,
            "resource_id": resource_id,
            "quantity": quantity,
            "deadline": deadline,
            "status": LogisticsDelivery.STATUS_PENDING,
            "route": [],
            "distance": 0,
            "current_step": 0,
            "vehicle_id": None,
            "created_at": LogisticsDelivery._now(),
            "dispatched_at": None,
            "delivered_at": None,
        }

        deliveries.append(delivery)

        return True, delivery

    @staticmethod
    def assign_route(deliveries, delivery_id, network, route=None):
        """
        Assign a route to a pending delivery.

        If no route is supplied, the shortest available route
        is calculated automatically.
        """

        delivery = LogisticsDelivery._get_delivery(
            deliveries,
            delivery_id,
        )

        if delivery is None:
            return False, "Delivery does not exist."

        if delivery["status"] != LogisticsDelivery.STATUS_PENDING:
            return False, "Only pending deliveries can receive routes."

        if route is None:
            result = LogisticsRouting.shortest_path(
                network,
                delivery["source"],
                delivery["destination"],
            )

            if result is None:
                return False, "No available route to destination."

            route = result["path"]
            distance = result["distance"]

        else:
            valid, error = LogisticsRouting.validate_route(
                network,
                route,
            )

            if not valid:
                return False, error

            if (
                route[0] != delivery["source"]
                or route[-1] != delivery["destination"]
            ):
                return False, "Route endpoints do not match the delivery."

            distance = LogisticsRouting.calculate_route_distance(
                network,
                route,
            )

        delivery["route"] = list(route)
        delivery["distance"] = distance

        return True, delivery

    @staticmethod
    def dispatch(deliveries, delivery_id, network, vehicle_id):
        """Dispatch a vehicle for a pending delivery."""

        delivery = LogisticsDelivery._get_delivery(
            deliveries,
            delivery_id,
        )

        if delivery is None:
            return False, "Delivery does not exist."

        if delivery["status"] != LogisticsDelivery.STATUS_PENDING:
            return False, "Delivery is not pending."

        if not isinstance(vehicle_id, str) or not vehicle_id.strip():
            return False, "A valid vehicle ID is required."

        if not delivery["route"]:
            success, result = LogisticsDelivery.assign_route(
                deliveries,
                delivery_id,
                network,
            )

            if not success:
                return False, result

            delivery = result

        valid, error = LogisticsRouting.validate_route(
            network,
            delivery["route"],
        )

        if not valid:
            return False, error

        if (
            delivery["route"][0] != delivery["source"]
            or delivery["route"][-1] != delivery["destination"]
        ):
            return False, "Assigned route has invalid endpoints."

        delivery["status"] = LogisticsDelivery.STATUS_DISPATCHED
        delivery["vehicle_id"] = vehicle_id
        delivery["current_step"] = 0
        delivery["dispatched_at"] = LogisticsDelivery._now()

        return True, delivery

    @staticmethod
    def advance_vehicle(deliveries, delivery_id, network):
        """
        Move a dispatched vehicle forward by one connection.

        Each call advances the vehicle by one station.
        """

        delivery = LogisticsDelivery._get_delivery(
            deliveries,
            delivery_id,
        )

        if delivery is None:
            return False, "Delivery does not exist."

        if delivery["status"] != LogisticsDelivery.STATUS_DISPATCHED:
            return False, "Delivery has not been dispatched."

        valid, error = LogisticsRouting.validate_route(
            network,
            delivery["route"],
        )

        if not valid:
            return False, error

        current_step = delivery["current_step"]
        route = delivery["route"]

        if current_step >= len(route) - 1:
            return False, "Vehicle has already reached its destination."

        delivery["current_step"] += 1

        if delivery["current_step"] == len(route) - 1:
            delivery["status"] = LogisticsDelivery.STATUS_DELIVERED
            delivery["delivered_at"] = LogisticsDelivery._now()

        return True, {
            "delivery_id": delivery["id"],
            "vehicle_id": delivery["vehicle_id"],
            "current_station": route[delivery["current_step"]],
            "next_station": (
                route[delivery["current_step"] + 1]
                if delivery["current_step"] < len(route) - 1
                else None
            ),
            "status": delivery["status"],
            "completed": (
                delivery["status"] == LogisticsDelivery.STATUS_DELIVERED
            ),
        }

    @staticmethod
    def expire_overdue(deliveries, now=None):
        """Mark overdue pending or dispatched deliveries as expired."""

        now = now or datetime.now(timezone.utc)

        expired = []

        for delivery in deliveries:
            if delivery["status"] not in (
                LogisticsDelivery.STATUS_PENDING,
                LogisticsDelivery.STATUS_DISPATCHED,
            ):
                continue

            deadline = delivery.get("deadline")

            if not deadline:
                continue

            parsed_deadline = datetime.fromisoformat(
                deadline.replace("Z", "+00:00")
            )

            if parsed_deadline.tzinfo is None:
                continue

            if now >= parsed_deadline:
                delivery["status"] = LogisticsDelivery.STATUS_EXPIRED
                expired.append(delivery["id"])

        return expired

    @staticmethod
    def get_delivery(deliveries, delivery_id):
        """Return a copy of a delivery record."""

        delivery = LogisticsDelivery._get_delivery(
            deliveries,
            delivery_id,
        )

        if delivery is None:
            return None

        return dict(delivery)

    @staticmethod
    def _get_delivery(deliveries, delivery_id):
        if not isinstance(deliveries, list):
            return None

        for delivery in deliveries:
            if delivery.get("id") == delivery_id:
                return delivery

        return None

    @staticmethod
    def _now():
        return datetime.now(timezone.utc).isoformat()