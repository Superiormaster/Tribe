"""
Loop Logistics network management.

Responsible for:
- Validating stations.
- Creating transport connections.
- Removing connections.
- Checking connection capacity.
- Preventing duplicate connections.
- Checking network connectivity.
"""

from collections import deque


class LogisticsNetwork:
    """Manages the station network for a Loop Logistics game."""

    MAX_NODES = 100
    MAX_CONNECTIONS = 200

    @staticmethod
    def create(nodes=None, connections=None):
        nodes = nodes or {}
        connections = connections or []

        if not isinstance(nodes, dict):
            raise ValueError("Nodes must be a dictionary.")

        if not isinstance(connections, list):
            raise ValueError("Connections must be a list.")

        network = {
            "nodes": nodes,
            "connections": connections,
        }

        valid, error = LogisticsNetwork.validate(network)

        if not valid:
            raise ValueError(error)

        return network

    @staticmethod
    def validate(network):
        if not isinstance(network, dict):
            return False, "Network must be an object."

        nodes = network.get("nodes")
        connections = network.get("connections")

        if not isinstance(nodes, dict):
            return False, "Nodes must be a dictionary."

        if not isinstance(connections, list):
            return False, "Connections must be a list."

        if len(nodes) > LogisticsNetwork.MAX_NODES:
            return False, "Network has too many stations."

        if len(connections) > LogisticsNetwork.MAX_CONNECTIONS:
            return False, "Network has too many connections."

        for node_id, node in nodes.items():
            if not isinstance(node_id, str) or not node_id.strip():
                return False, "Every station must have a valid ID."

            if not isinstance(node, dict):
                return False, f"Station {node_id} must be an object."

            if node.get("id") != node_id:
                return False, f"Station ID mismatch: {node_id}."

            if not isinstance(node.get("type"), str):
                return False, f"Station {node_id} has an invalid type."

            position = node.get("position")

            if not LogisticsNetwork._valid_position(position):
                return False, f"Station {node_id} has an invalid position."

        seen_connections = set()

        for connection in connections:
            if not isinstance(connection, dict):
                return False, "Every connection must be an object."

            source = connection.get("source")
            target = connection.get("target")

            if source not in nodes or target not in nodes:
                return False, "Connection references an unknown station."

            if source == target:
                return False, "A station cannot connect to itself."

            key = LogisticsNetwork._connection_key(source, target)

            if key in seen_connections:
                return False, "Duplicate network connection."

            seen_connections.add(key)

            if "distance" in connection:
                distance = connection["distance"]

                if (
                    isinstance(distance, bool)
                    or not isinstance(distance, (int, float))
                    or distance <= 0
                ):
                    return False, "Connection distance must be positive."

        return True, None

    @staticmethod
    def add_node(network, node):
        if not isinstance(node, dict):
            return False, "Station must be an object."

        node_id = node.get("id")

        if not isinstance(node_id, str) or not node_id.strip():
            return False, "Station must have a valid ID."

        if node_id in network["nodes"]:
            return False, "Station already exists."

        if len(network["nodes"]) >= LogisticsNetwork.MAX_NODES:
            return False, "Maximum station limit reached."

        if not isinstance(node.get("type"), str):
            return False, "Station type is required."

        if not LogisticsNetwork._valid_position(node.get("position")):
            return False, "Station position is invalid."

        network["nodes"][node_id] = node

        return True, None

    @staticmethod
    def add_connection(
        network,
        source,
        target,
        connection_capacity,
    ):
        if not isinstance(network, dict):
            return False, "Invalid network."

        nodes = network.get("nodes", {})
        connections = network.get("connections", [])

        if source not in nodes or target not in nodes:
            return False, "Both stations must exist."

        if source == target:
            return False, "A station cannot connect to itself."

        if (
            isinstance(connection_capacity, bool)
            or not isinstance(connection_capacity, int)
            or connection_capacity < 0
        ):
            return False, "Invalid connection capacity."

        if len(connections) >= LogisticsNetwork.MAX_CONNECTIONS:
            return False, "Maximum network connection limit reached."

        key = LogisticsNetwork._connection_key(source, target)

        if any(
            LogisticsNetwork._connection_key(
                item["source"],
                item["target"],
            ) == key
            for item in connections
        ):
            return False, "These stations are already connected."

        if len(connections) >= connection_capacity:
            return False, "Connection capacity exhausted."

        distance = LogisticsNetwork._calculate_distance(
            nodes[source]["position"],
            nodes[target]["position"],
        )

        connections.append({
            "source": source,
            "target": target,
            "distance": distance,
            "active": True,
        })

        return True, None

    @staticmethod
    def remove_connection(network, source, target):
        connections = network.get("connections", [])

        key = LogisticsNetwork._connection_key(source, target)

        for index, connection in enumerate(connections):
            existing_key = LogisticsNetwork._connection_key(
                connection["source"],
                connection["target"],
            )

            if existing_key == key:
                connections.pop(index)
                return True, None

        return False, "Connection does not exist."

    @staticmethod
    def get_neighbors(network, node_id):
        if node_id not in network.get("nodes", {}):
            return []

        neighbors = []

        for connection in network.get("connections", []):
            if not connection.get("active", True):
                continue

            source = connection["source"]
            target = connection["target"]

            if source == node_id:
                neighbors.append(target)
            elif target == node_id:
                neighbors.append(source)

        return neighbors

    @staticmethod
    def is_connected(network, start, destination):
        nodes = network.get("nodes", {})

        if start not in nodes or destination not in nodes:
            return False

        if start == destination:
            return True

        visited = {start}
        queue = deque([start])

        while queue:
            current = queue.popleft()

            for neighbor in LogisticsNetwork.get_neighbors(
                network,
                current,
            ):
                if neighbor in visited:
                    continue

                if neighbor == destination:
                    return True

                visited.add(neighbor)
                queue.append(neighbor)

        return False

    @staticmethod
    def get_connection_count(network, node_id=None):
        connections = network.get("connections", [])

        if node_id is None:
            return len(connections)

        return sum(
            1
            for connection in connections
            if node_id in (
                connection["source"],
                connection["target"],
            )
        )

    @staticmethod
    def _connection_key(source, target):
        return tuple(sorted((source, target)))

    @staticmethod
    def _valid_position(position):
        if not isinstance(position, (list, tuple)):
            return False

        if len(position) != 2:
            return False

        return all(
            isinstance(value, (int, float))
            and not isinstance(value, bool)
            for value in position
        )

    @staticmethod
    def _calculate_distance(position_a, position_b):
        x1, y1 = position_a
        x2, y2 = position_b

        return round(
            ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5,
            2,
        )