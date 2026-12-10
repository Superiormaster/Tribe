"""
Loop Logistics algorithmic bot.

The bot is a decision-making service.

It:
- Reads the player's permitted game view.
- Selects delivery objectives.
- Plans shortest routes.
- Builds missing connections.
- Assigns routes.
- Dispatches vehicles.
- Waits for server-controlled vehicle advancement.
- Submits when all deliveries are terminal.

It does not:
- Modify authoritative game state.
- Bypass engine validation.
- Advance vehicles.
- Manage matchmaking or seasons.
- Handle TRBC, reputation or settlement.

Every proposed action must pass through:

    LoopLogisticsGame.validate_action()
    LoopLogisticsGame.score_action()
"""

from .routing import LogisticsRouting


class LoopLogisticsBot:

    DIFFICULTIES = (
        "easy",
        "medium",
        "hard",
    )

    TERMINAL_STATUSES = {
        "delivered",
        "expired",
    }

    PENDING_STATUS = "pending"
    DISPATCHED_STATUS = "dispatched"

    @classmethod
    def choose_action(
        cls,
        player_view,
        difficulty="medium",
        bot_id="loop_logistics_bot",
    ):
        """
        Return one proposed game action.

        Returns:
            {
                "action": "connect",
                "value": {
                    "source": "warehouse",
                    "target": "factory"
                }
            }

        Returns None when the bot cannot currently make
        a valid or useful move.
        """

        cls._validate_difficulty(difficulty)

        if not isinstance(player_view, dict):
            return None

        if player_view.get("phase") != "playing":
            return None

        if player_view.get("submitted"):
            return None

        network = player_view.get("network")
        resources = player_view.get("resources")
        deliveries = player_view.get("deliveries")

        if not isinstance(network, dict):
            return None

        if not isinstance(resources, dict):
            return None

        if not isinstance(deliveries, list):
            return None

        nodes = network.get("nodes")
        connections = network.get("connections")

        if not isinstance(nodes, dict):
            return None

        if not isinstance(connections, list):
            return None

        # Process pending deliveries first.
        pending = [
            delivery
            for delivery in deliveries
            if delivery.get("status") == cls.PENDING_STATUS
        ]

        if pending:
            ordered = cls._rank_deliveries(
                pending=pending,
                network=network,
                difficulty=difficulty,
            )

            for delivery in ordered:

                action = cls._plan_delivery(
                    player_view=player_view,
                    delivery=delivery,
                    difficulty=difficulty,
                    bot_id=bot_id,
                )

                if action is not None:
                    return action

        # Do not submit while vehicles are still moving
        # or deliveries remain pending.
        if cls._all_deliveries_terminal(deliveries):
            return {
                "action": "submit",
                "value": {},
            }

        return None

    # ---------------------------------------------------------
    # DELIVERY PLANNING
    # ---------------------------------------------------------

    @classmethod
    def _plan_delivery(
        cls,
        player_view,
        delivery,
        difficulty,
        bot_id,
    ):
        network = player_view["network"]
        resources = player_view["resources"]

        delivery_id = delivery.get("id")
        source = delivery.get("source")
        destination = delivery.get("destination")

        if not delivery_id:
            return None

        if source not in network["nodes"]:
            return None

        if destination not in network["nodes"]:
            return None

        if source == destination:
            return None

        # Do not plan a delivery that cannot be funded.
        available = cls._available_resources(
            resources=resources,
            station_id=source,
            resource_id=delivery.get("resource_id"),
        )

        quantity = delivery.get("quantity", 0)

        if (
            not isinstance(quantity, int)
            or isinstance(quantity, bool)
            or quantity <= 0
            or available < quantity
        ):
            return None

        # Find the best currently available route.
        route_result = LogisticsRouting.shortest_path(
            network,
            source,
            destination,
        )

        # No route exists: build a connection.
        if route_result is None:

            return cls._build_connection_action(
                player_view=player_view,
                source=source,
                destination=destination,
            )

        route = route_result.get("path")

        if not isinstance(route, (list, tuple)):
            return None

        if len(route) < 2:
            return None

        # Validate the proposed route before returning it.
        valid, error = LogisticsRouting.validate_route(
            network,
            route,
        )

        if not valid:
            return None

        assigned_route = delivery.get("route")

        # Assign the route if the delivery has none.
        if not assigned_route:

            return {
                "action": "assign_route",
                "value": {
                    "delivery_id": delivery_id,
                    "route": list(route),
                },
            }

        # If the existing assigned route is invalid,
        # do not propose dispatching it.
        existing_valid, error = LogisticsRouting.validate_route(
            network,
            assigned_route,
        )

        if not existing_valid:
            return {
                "action": "assign_route",
                "value": {
                    "delivery_id": delivery_id,
                    "route": list(route),
                },
            }

        # Dispatch using the engine's expected payload.
        return {
            "action": "dispatch",
            "value": {
                "delivery_id": delivery_id,
                "vehicle_id": cls._vehicle_id(
                    bot_id,
                    delivery_id,
                ),
            },
        }

    # ---------------------------------------------------------
    # NETWORK CONSTRUCTION
    # ---------------------------------------------------------

    @classmethod
    def _build_connection_action(
        cls,
        player_view,
        source,
        destination,
    ):
        network = player_view["network"]

        connections = network.get("connections", [])

        connection_budget = player_view.get(
            "connection_budget",
            0,
        )

        if (
            not isinstance(connection_budget, int)
            or isinstance(connection_budget, bool)
            or connection_budget <= 0
        ):
            return None

        # Match the engine's connection-count behaviour.
        if len(connections) >= connection_budget:
            return None

        # The engine rejects an existing connection even
        # if that connection is currently inactive.
        if cls._connection_exists(
            connections,
            source,
            destination,
        ):
            return None

        return {
            "action": "connect",
            "value": {
                "source": source,
                "target": destination,
            },
        }

    @staticmethod
    def _connection_exists(
        connections,
        source,
        destination,
    ):
        for connection in connections:

            first = connection.get("source")
            second = connection.get("target")

            if (
                first == source and second == destination
            ) or (
                first == destination and second == source
            ):
                return True

        return False

    # ---------------------------------------------------------
    # DELIVERY SELECTION
    # ---------------------------------------------------------

    @classmethod
    def _rank_deliveries(
        cls,
        pending,
        network,
        difficulty,
    ):
        """
        Rank pending deliveries.

        Easy:
            Prefer shorter geographical distances.

        Medium:
            Prefer shorter available network routes,
            falling back to geographical distance.

        Hard:
            Prefer efficient routes and smaller quantities
            when route distances are equal.
        """

        ranked = []

        for delivery in pending:

            source = delivery.get("source")
            destination = delivery.get("destination")

            nodes = network.get("nodes", {})

            if (
                source not in nodes
                or destination not in nodes
            ):
                continue

            geographical_distance = cls._geographical_distance(
                nodes[source],
                nodes[destination],
            )

            route_result = LogisticsRouting.shortest_path(
                network,
                source,
                destination,
            )

            if route_result:
                route_distance = route_result.get(
                    "distance",
                    geographical_distance,
                )
            else:
                route_distance = geographical_distance

            quantity = delivery.get("quantity", 0)

            if not isinstance(quantity, (int, float)):
                quantity = 0

            if difficulty == "easy":
                ranking = (
                    geographical_distance,
                    route_distance,
                )

            elif difficulty == "medium":
                ranking = (
                    route_distance,
                    geographical_distance,
                )

            else:
                ranking = (
                    route_distance,
                    geographical_distance,
                    quantity,
                )

            ranked.append((ranking, delivery))

        ranked.sort(key=lambda item: item[0])

        return [
            delivery
            for ranking, delivery in ranked
        ]

    @staticmethod
    def _geographical_distance(first_node, second_node):
        first_position = first_node.get("position")
        second_position = second_node.get("position")

        if (
            not isinstance(first_position, (list, tuple))
            or not isinstance(second_position, (list, tuple))
            or len(first_position) != 2
            or len(second_position) != 2
        ):
            return float("inf")

        try:
            x1, y1 = map(float, first_position)
            x2, y2 = map(float, second_position)

            return (
                (x2 - x1) ** 2
                + (y2 - y1) ** 2
            ) ** 0.5

        except (TypeError, ValueError):
            return float("inf")

    # ---------------------------------------------------------
    # RESOURCE MANAGEMENT
    # ---------------------------------------------------------

    @staticmethod
    def _available_resources(
        resources,
        station_id,
        resource_id,
    ):
        if not resource_id:
            return 0

        inventory = resources.get("inventory", {})

        if not isinstance(inventory, dict):
            return 0

        station_inventory = inventory.get(
            station_id,
            {},
        )

        if not isinstance(station_inventory, dict):
            return 0

        quantity = station_inventory.get(
            resource_id,
            0,
        )

        if (
            not isinstance(quantity, int)
            or isinstance(quantity, bool)
        ):
            return 0

        return max(0, quantity)

    # ---------------------------------------------------------
    # COMPLETION
    # ---------------------------------------------------------

    @classmethod
    def _all_deliveries_terminal(cls, deliveries):
        return all(
            delivery.get("status") in cls.TERMINAL_STATUSES
            for delivery in deliveries
        )

    # ---------------------------------------------------------
    # HELPERS
    # ---------------------------------------------------------

    @staticmethod
    def _vehicle_id(bot_id, delivery_id):
        return f"{bot_id}_{delivery_id}"

    @classmethod
    def _validate_difficulty(cls, difficulty):
        if difficulty not in cls.DIFFICULTIES:
            raise ValueError(
                f"Unsupported bot difficulty: {difficulty}"
            )