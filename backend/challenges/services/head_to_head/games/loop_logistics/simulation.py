"""
Loop Logistics simulation runner.

Runs deterministic scenarios against the actual game components:
- Network construction
- Route discovery
- Delivery assignment
- Resource reservation
- Vehicle dispatch and movement
- Delivery completion
- Resource accounting
- Score calculation

This module does not implement matchmaking, timers, rewards,
TRBC settlement, reputation, or season points.
"""

from copy import deepcopy

from .network import LogisticsNetwork
from .delivery import LogisticsDelivery
from .resource_manager import LogisticsResourceManager
from .scoring import LogisticsScoring


class LoopLogisticsSimulator:
    """
    Runs standalone simulations using the actual game components.

    Each simulated player receives an independent network,
    inventory, delivery collection, and score.
    """

    DEFAULT_CHALLENGE = {
        "nodes": {
            "warehouse": {
                "id": "warehouse",
                "type": "materials",
                "position": [0, 0],
            },
            "factory": {
                "id": "factory",
                "type": "technology",
                "position": [4, 0],
            },
            "farm": {
                "id": "farm",
                "type": "food",
                "position": [0, 4],
            },
            "market": {
                "id": "market",
                "type": "food",
                "position": [4, 4],
            },
        },
        "objectives": [
            {
                "id": "objective_materials",
                "source": "warehouse",
                "destination": "factory",
                "resource_id": "materials",
                "quantity": 5,
            },
            {
                "id": "objective_food",
                "source": "farm",
                "destination": "market",
                "resource_id": "food",
                "quantity": 5,
            },
        ],
        "initial_resources": {
            "warehouse": {
                "materials": 20,
            },
            "farm": {
                "food": 20,
            },
        },
        "connection_budget": 8,
    }

    @classmethod
    def run(cls, challenge=None, player_count=2):
        """
        Run a complete simulation.

        Returns individual player reports and an overall summary.
        """

        if (
            isinstance(player_count, bool)
            or not isinstance(player_count, int)
            or player_count < 1
        ):
            raise ValueError(
                "player_count must be a positive integer."
            )

        if challenge is None:
            challenge = cls.DEFAULT_CHALLENGE

        challenge = deepcopy(challenge)

        cls._validate_challenge(challenge)

        results = []

        for player_number in range(1, player_count + 1):
            result = cls._simulate_player(
                challenge=deepcopy(challenge),
                player_id=f"simulation_player_{player_number}",
            )

            results.append(result)

        return {
            "simulation": "loop_logistics",
            "player_count": player_count,
            "results": results,
            "summary": cls._build_summary(results),
        }

    @classmethod
    def _simulate_player(cls, challenge, player_id):
        nodes = deepcopy(challenge["nodes"])

        network = LogisticsNetwork.create(
            nodes=nodes,
            connections=[],
        )

        resources = LogisticsResourceManager.create(
            station_ids=list(nodes.keys()),
        )

        deliveries = []

        stats = {
            "completed_deliveries": 0,
            "on_time_deliveries": 0,
            "total_distance": 0,
            "connections_built": 0,
            "congestion_events": 0,
        }

        cls._load_initial_resources(
            resources=resources,
            initial_resources=challenge["initial_resources"],
        )

        cls._create_deliveries(
            deliveries=deliveries,
            objectives=challenge["objectives"],
        )

        cls._build_network(
            network=network,
            objectives=challenge["objectives"],
            connection_budget=challenge["connection_budget"],
        )

        stats["connections_built"] = len(
            network["connections"]
        )

        dispatched = []

        for index, delivery in enumerate(
            deliveries,
            start=1,
        ):
            delivery_id = delivery["id"]

            # Assign a route.
            success, result = LogisticsDelivery.assign_route(
                deliveries=deliveries,
                delivery_id=delivery_id,
                network=network,
            )

            cls._require_success(
                success,
                result,
                f"Route assignment failed for {delivery_id}.",
            )

            # Reserve the required resources.
            success, result = (
                LogisticsResourceManager.reserve_for_delivery(
                    state=resources,
                    delivery_id=delivery_id,
                    source=delivery["source"],
                    destination=delivery["destination"],
                    resource_id=delivery["resource_id"],
                    quantity=delivery["quantity"],
                )
            )

            cls._require_success(
                success,
                result,
                f"Resource reservation failed for {delivery_id}.",
            )

            # Dispatch the vehicle.
            success, result = LogisticsDelivery.dispatch(
                deliveries=deliveries,
                delivery_id=delivery_id,
                network=network,
                vehicle_id=f"{player_id}_vehicle_{index}",
            )

            if not success:
                LogisticsResourceManager.release_reservation(
                    state=resources,
                    delivery_id=delivery_id,
                )

                raise RuntimeError(
                    f"Dispatch failed for {delivery_id}: {result}"
                )

            dispatched.append(delivery_id)

        # Advance all dispatched deliveries to completion.
        for delivery_id in dispatched:
            cls._complete_delivery(
                network=network,
                resources=resources,
                deliveries=deliveries,
                delivery_id=delivery_id,
                stats=stats,
            )

        # Ensure that resource accounting remains valid.
        valid, error = LogisticsResourceManager.validate(
            resources
        )

        if not valid:
            raise RuntimeError(
                f"Invalid resource state: {error}"
            )

        score_result = LogisticsScoring.calculate_score(
            completed_deliveries=stats["completed_deliveries"],
            on_time_deliveries=stats["on_time_deliveries"],
            objective_points=0,
            connection_count=stats["connections_built"],
            connection_budget=challenge["connection_budget"],
            total_distance=stats["total_distance"],
            congestion_events=stats["congestion_events"],
        )

        return {
            "player_id": player_id,
            "success": (
                stats["completed_deliveries"]
                == len(challenge["objectives"])
            ),
            "stats": stats,
            "score": score_result,
            "network": network,
            "resources": resources,
            "deliveries": deliveries,
        }

    @classmethod
    def _load_initial_resources(
        cls,
        resources,
        initial_resources,
    ):
        for station_id, inventory in initial_resources.items():
            for resource_id, quantity in inventory.items():
                success, result = LogisticsResourceManager.add_resource(
                    state=resources,
                    station_id=station_id,
                    resource_id=resource_id,
                    quantity=quantity,
                )

                cls._require_success(
                    success,
                    result,
                    f"Could not initialize {resource_id} at {station_id}.",
                )

    @classmethod
    def _create_deliveries(
        cls,
        deliveries,
        objectives,
    ):
        for objective in objectives:
            success, delivery = LogisticsDelivery.create(
                deliveries=deliveries,
                source=objective["source"],
                destination=objective["destination"],
                resource_id=objective["resource_id"],
                quantity=objective["quantity"],
            )

            cls._require_success(
                success,
                delivery,
                "Could not create delivery.",
            )

            delivery["objective_id"] = objective["id"]

    @classmethod
    def _build_network(
        cls,
        network,
        objectives,
        connection_budget,
    ):
        """
        Build the minimum direct connections required by objectives.

        This is a baseline simulation strategy, not the competitive bot.
        """

        required_connections = []

        for objective in objectives:
            source = objective["source"]
            destination = objective["destination"]

            pair = (source, destination)
            reverse_pair = (destination, source)

            if (
                pair not in required_connections
                and reverse_pair not in required_connections
            ):
                required_connections.append(pair)

        if len(required_connections) > connection_budget:
            raise ValueError(
                "The challenge requires more connections "
                "than the budget allows."
            )

        for source, destination in required_connections:
            LogisticsNetwork.add_connection(
                network=network,
                source=source,
                target=destination,
                connection_capacity=connection_budget,
            )

        valid = LogisticsNetwork.validate(network)

        if isinstance(valid, tuple):
            if not valid[0]:
                raise RuntimeError(
                    f"Invalid network after construction: {valid[1]}"
                )
        elif not valid:
            raise RuntimeError(
                "Invalid network after construction."
            )

    @classmethod
    def _complete_delivery(
        cls,
        network,
        resources,
        deliveries,
        delivery_id,
        stats,
    ):
        """
        Advance a dispatched vehicle until its delivery is completed.
        """

        max_steps = len(network["nodes"]) * 2

        for _ in range(max_steps):
            delivery = LogisticsDelivery.get_delivery(
                deliveries=deliveries,
                delivery_id=delivery_id,
            )

            if delivery is None:
                raise RuntimeError(
                    f"Delivery {delivery_id} disappeared."
                )

            if delivery["status"] == LogisticsDelivery.STATUS_DELIVERED:
                break

            if delivery["status"] != LogisticsDelivery.STATUS_DISPATCHED:
                raise RuntimeError(
                    f"Unexpected delivery status: {delivery['status']}"
                )

            success, movement = LogisticsDelivery.advance_vehicle(
                deliveries=deliveries,
                delivery_id=delivery_id,
                network=network,
            )

            cls._require_success(
                success,
                movement,
                f"Vehicle movement failed for {delivery_id}.",
            )

        delivery = LogisticsDelivery.get_delivery(
            deliveries=deliveries,
            delivery_id=delivery_id,
        )

        if delivery["status"] != LogisticsDelivery.STATUS_DELIVERED:
            raise RuntimeError(
                f"Delivery {delivery_id} did not reach its destination."
            )

        # Transfer reserved resources to the destination.
        success, result = LogisticsResourceManager.complete_delivery(
            state=resources,
            delivery_id=delivery_id,
        )

        cls._require_success(
            success,
            result,
            f"Resource transfer failed for {delivery_id}.",
        )

        stats["completed_deliveries"] += 1

        # This baseline simulation has no delivery deadlines.
        # Therefore, it does not award on-time bonuses.
        stats["total_distance"] += delivery["distance"]

    @classmethod
    def _validate_challenge(cls, challenge):
        if not isinstance(challenge, dict):
            raise ValueError(
                "Challenge must be a dictionary."
            )

        required_keys = {
            "nodes",
            "objectives",
            "connection_budget",
        }

        if not required_keys.issubset(challenge):
            raise ValueError(
                "Challenge is missing required fields."
            )

        if (
            not isinstance(challenge["nodes"], dict)
            or not challenge["nodes"]
        ):
            raise ValueError(
                "Challenge must contain at least one node."
            )

        if not isinstance(challenge["objectives"], list):
            raise ValueError(
                "Challenge objectives must be a list."
            )

        budget = challenge["connection_budget"]

        if (
            isinstance(budget, bool)
            or not isinstance(budget, int)
            or budget < 0
        ):
            raise ValueError(
                "Connection budget must be a non-negative integer."
            )

        initial_resources = challenge.get(
            "initial_resources",
            {},
        )

        if not isinstance(initial_resources, dict):
            raise ValueError(
                "Initial resources must be a dictionary."
            )

        challenge["initial_resources"] = initial_resources

        network_state = {
            "nodes": challenge["nodes"],
            "connections": [],
        }

        valid = LogisticsNetwork.validate(network_state)

        if isinstance(valid, tuple):
            if not valid[0]:
                raise ValueError(
                    f"Invalid challenge network: {valid[1]}"
                )
        elif not valid:
            raise ValueError(
                "Invalid challenge network."
            )

        for station_id, inventory in initial_resources.items():
            if station_id not in challenge["nodes"]:
                raise ValueError(
                    f"Initial resources reference unknown station: {station_id}"
                )

            if not isinstance(inventory, dict):
                raise ValueError(
                    "Station resources must be dictionaries."
                )

            for resource_id, quantity in inventory.items():
                if (
                    not isinstance(resource_id, str)
                    or not resource_id.strip()
                ):
                    raise ValueError(
                        "Invalid initial resource ID."
                    )

                if (
                    isinstance(quantity, bool)
                    or not isinstance(quantity, int)
                    or quantity < 0
                ):
                    raise ValueError(
                        "Initial resource quantities must be non-negative integers."
                    )

        objective_ids = set()

        for objective in challenge["objectives"]:
            if not isinstance(objective, dict):
                raise ValueError(
                    "Every objective must be a dictionary."
                )

            objective_id = objective.get("id")
            source = objective.get("source")
            destination = objective.get("destination")
            resource_id = objective.get("resource_id")
            quantity = objective.get("quantity")

            if (
                not isinstance(objective_id, str)
                or not objective_id.strip()
                or objective_id in objective_ids
            ):
                raise ValueError(
                    "Every objective requires a unique valid ID."
                )

            objective_ids.add(objective_id)

            if source not in challenge["nodes"]:
                raise ValueError(
                    f"Unknown objective source: {source}"
                )

            if destination not in challenge["nodes"]:
                raise ValueError(
                    f"Unknown objective destination: {destination}"
                )

            if source == destination:
                raise ValueError(
                    "An objective cannot deliver to its own source."
                )

            if (
                not isinstance(resource_id, str)
                or not resource_id.strip()
            ):
                raise ValueError(
                    "Every objective requires a valid resource ID."
                )

            if (
                isinstance(quantity, bool)
                or not isinstance(quantity, int)
                or quantity <= 0
            ):
                raise ValueError(
                    "Objective quantity must be a positive integer."
                )

            available = initial_resources.get(
                source,
                {},
            ).get(resource_id, 0)

            if available < quantity:
                raise ValueError(
                    f"Insufficient initial {resource_id} at {source} "
                    f"for objective {objective_id}."
                )

    @staticmethod
    def _require_success(success, result, message):
        if not success:
            raise RuntimeError(
                f"{message} Details: {result}"
            )

    @staticmethod
    def _build_summary(results):
        successful = [
            result for result in results
            if result["success"]
        ]

        scores = [
            result["score"]["score"]
            for result in results
        ]

        return {
            "successful_players": len(successful),
            "failed_players": len(results) - len(successful),
            "highest_score": max(scores, default=0),
            "lowest_score": min(scores, default=0),
            "all_players_completed": (
                len(successful) == len(results)
            ),
        }