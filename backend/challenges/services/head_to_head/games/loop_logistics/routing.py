"""
Loop Logistics routing engine.

Responsible for:
- Finding available routes.
- Calculating shortest paths.
- Calculating route distances.
- Checking route validity.
- Supporting weighted transport networks.

This module does not dispatch vehicles or process deliveries.
"""

import heapq
from math import inf

from .network import LogisticsNetwork


class LogisticsRouting:

    @staticmethod
    def shortest_path(network, start, destination):
        """
        Find the shortest available route between two stations.

        Returns:
            {
                "path": ["station_a", "station_b"],
                "distance": 10.0,
            }

            Returns None when no route exists.
        """

        nodes = network.get("nodes", {})

        if start not in nodes or destination not in nodes:
            return None

        if start == destination:
            return {
                "path": [start],
                "distance": 0,
            }

        distances = {
            node_id: inf
            for node_id in nodes
        }

        previous = {}

        distances[start] = 0

        priority_queue = [
            (0, start)
        ]

        while priority_queue:
            current_distance, current_node = heapq.heappop(
                priority_queue
            )

            if current_distance > distances[current_node]:
                continue

            if current_node == destination:
                break

            for neighbor, edge_distance in (
                LogisticsRouting._get_weighted_neighbors(
                    network,
                    current_node,
                )
            ):
                new_distance = (
                    current_distance + edge_distance
                )

                if new_distance < distances[neighbor]:
                    distances[neighbor] = new_distance
                    previous[neighbor] = current_node

                    heapq.heappush(
                        priority_queue,
                        (new_distance, neighbor),
                    )

        if distances[destination] == inf:
            return None

        path = LogisticsRouting._reconstruct_path(
            previous,
            start,
            destination,
        )

        if not path:
            return None

        return {
            "path": path,
            "distance": round(
                distances[destination],
                2,
            ),
        }

    @staticmethod
    def validate_route(network, route):
        """
        Verify that a supplied route follows existing connections.
        """

        if not isinstance(route, (list, tuple)):
            return False, "Route must be a list of stations."

        if len(route) < 2:
            return False, "Route must contain at least two stations."

        nodes = network.get("nodes", {})

        for node_id in route:
            if node_id not in nodes:
                return False, "Route contains an unknown station."

        for index in range(len(route) - 1):
            source = route[index]
            target = route[index + 1]

            if not LogisticsRouting._has_connection(
                network,
                source,
                target,
            ):
                return False, (
                    f"No active connection exists between "
                    f"{source} and {target}."
                )

        return True, None

    @staticmethod
    def calculate_route_distance(network, route):
        """
        Calculate the total distance of a valid route.
        """

        valid, error = LogisticsRouting.validate_route(
            network,
            route,
        )

        if not valid:
            raise ValueError(error)

        total_distance = 0

        for index in range(len(route) - 1):
            connection = LogisticsRouting._find_connection(
                network,
                route[index],
                route[index + 1],
            )

            total_distance += connection["distance"]

        return round(total_distance, 2)

    @staticmethod
    def _get_weighted_neighbors(network, node_id):
        neighbors = []

        for connection in network.get("connections", []):
            if not connection.get("active", True):
                continue

            source = connection["source"]
            target = connection["target"]

            if source == node_id:
                neighbors.append((
                    target,
                    connection["distance"],
                ))

            elif target == node_id:
                neighbors.append((
                    source,
                    connection["distance"],
                ))

        return neighbors

    @staticmethod
    def _has_connection(network, source, target):
        return LogisticsRouting._find_connection(
            network,
            source,
            target,
        ) is not None

    @staticmethod
    def _find_connection(network, source, target):
        for connection in network.get("connections", []):
            if not connection.get("active", True):
                continue

            endpoints = {
                connection["source"],
                connection["target"],
            }

            if endpoints == {source, target}:
                return connection

        return None

    @staticmethod
    def _reconstruct_path(previous, start, destination):
        path = [destination]
        current = destination

        while current != start:
            current = previous.get(current)

            if current is None:
                return []

            path.append(current)

        path.reverse()

        return path