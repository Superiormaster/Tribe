"""
Loop Logistics authoritative game engine.

Supports Tribe's existing:
- Head-to-Head matches.
- Season fixtures.
- Practice matches.

Responsibilities:
- Initialize independent player networks.
- Expose player-specific game state.
- Validate player actions.
- Process network construction.
- Assign and dispatch deliveries.
- Reserve and transfer resources.
- Advance vehicles through server-controlled operations.
- Calculate gameplay scores.
- Determine completion and results.

Does not implement:
- Matchmaking.
- Season management or season points.
- Bot decision-making.
- TRBC or reputation.
- Wallet transactions.
- Financial settlement.
"""

from copy import deepcopy
from datetime import timedelta

from django.utils import timezone as django_timezone

from ...state import HeadToHeadState

from .network import LogisticsNetwork
from .routing import LogisticsRouting
from .delivery import LogisticsDelivery
from .resource_manager import LogisticsResourceManager
from .scoring import LogisticsScoring


class LoopLogisticsGame:

    GAME_TYPE = "loop_logistics"

    ACTIONS = (
        "connect",
        "disconnect",
        "assign_route",
        "dispatch",
        "submit",
    )

    ROUND_DURATIONS = {
        "easy": 180,
        "medium": 240,
        "hard": 300,
    }

    CONNECTION_BUDGETS = {
        "easy": 10,
        "medium": 8,
        "hard": 6,
    }

    INITIAL_RESOURCE_QUANTITY = 20

    @classmethod
    def start(cls, round_obj, *, seed=None):
        """
        Initialize a Loop Logistics round.

        Both players receive the same initial challenge,
        but their networks and inventories are independent.
        """

        match = round_obj.match

        player_one_id = match.player_one_id
        player_two_id = match.player_two_id

        if not player_one_id or not player_two_id:
            raise ValueError(
                "Both players are required."
            )

        if player_one_id == player_two_id:
            raise ValueError(
                "Players must be different."
            )

        difficulty = cls._get_difficulty(match)

        duration = cls.ROUND_DURATIONS[difficulty]

        started_at = django_timezone.now()
        ends_at = started_at + timedelta(seconds=duration)

        challenge = cls._build_initial_challenge(
            difficulty=difficulty,
            seed=seed,
        )

        players = {}

        for player_id in (
            player_one_id,
            player_two_id,
        ):
            players[str(player_id)] = cls._create_player_state(
                challenge,
                difficulty,
            )

        state = {
            "version": 1,
            "game": cls.GAME_TYPE,
            "phase": "playing",

            "difficulty": difficulty,
            "seed": seed,

            "challenge": challenge,

            "players": players,

            "started_at": started_at.isoformat(),
            "ends_at": ends_at.isoformat(),

            "winner_id": None,
            "completed_at": None,
            "completion_reason": None,
        }

        HeadToHeadState.set(round_obj, state)

        return {
            "state": state,
            "ends_at": ends_at,
        }

    @classmethod
    def get_player_view(cls, round_obj, user_id):
        """
        Return the network and gameplay state visible to one player.

        A player never receives the other player's private network.
        """

        state = HeadToHeadState.get(round_obj)

        if not state:
            raise ValueError(
                "Loop Logistics state does not exist."
            )

        player = cls._get_player_state(
            state,
            user_id,
        )

        return {
            "game": cls.GAME_TYPE,
            "phase": state["phase"],
            "difficulty": state["difficulty"],

            "world": deepcopy(
                state["challenge"]
            ),

            "network": deepcopy(
                player["network"]
            ),

            "resources": deepcopy(
                player["resources"]
            ),

            "deliveries": deepcopy(
                player["deliveries"]
            ),

            "stats": deepcopy(
                player["stats"]
            ),

            "connection_budget": player["connection_budget"],

            "score": player["score"],

            "submitted": player["submitted"],

            "winner_id": state["winner_id"],

            "started_at": state["started_at"],
            "ends_at": state["ends_at"],
        }

    @classmethod
    def validate_action(
        cls,
        round_obj,
        user,
        action,
        value,
    ):
        """Validate a player action without modifying game state."""

        state = HeadToHeadState.get(round_obj)

        if not state:
            return False, "Game state does not exist."

        if state.get("phase") != "playing":
            return False, "This game is no longer active."

        if not cls._is_participant(
            round_obj.match,
            user.id,
        ):
            return False, "You are not part of this match."

        if cls.is_expired(round_obj):
            return False, "The game has expired."

        player = cls._get_player_state(
            state,
            user.id,
        )

        if player["submitted"]:
            return False, "You have already submitted."

        if action not in cls.ACTIONS:
            return False, "Unsupported action."

        if not isinstance(value, dict):
            return False, "Action value must be an object."

        if action == "connect":
            return cls._validate_connect(
                player,
                value,
            )

        if action == "disconnect":
            return cls._validate_disconnect(
                player,
                value,
            )

        if action == "assign_route":
            return cls._validate_assign_route(
                player,
                value,
            )

        if action == "dispatch":
            return cls._validate_dispatch(
                player,
                value,
            )

        if action == "submit":
            return cls._validate_submit(player)

        return False, "Invalid action."

    @classmethod
    def score_action(
        cls,
        round_obj,
        user,
        action,
        value,
    ):
        """
        Process an accepted action.

        All gameplay state changes happen on the server.
        """

        valid, error = cls.validate_action(
            round_obj,
            user,
            action,
            value,
        )

        if not valid:
            raise ValueError(error)

        state = HeadToHeadState.get(round_obj)

        player = cls._get_player_state(
            state,
            user.id,
        )

        if action == "connect":
            success, result = LogisticsNetwork.add_connection(
                player["network"],
                value["source"],
                value["target"],
                player["connection_budget"],
            )

            if not success:
                raise ValueError(result)

        elif action == "disconnect":
            success, result = LogisticsNetwork.remove_connection(
                player["network"],
                value["source"],
                value["target"],
            )

            if not success:
                raise ValueError(result)

        elif action == "assign_route":
            success, result = LogisticsDelivery.assign_route(
                player["deliveries"],
                value["delivery_id"],
                player["network"],
                value.get("route"),
            )

            if not success:
                raise ValueError(result)

        elif action == "dispatch":
            cls._dispatch_delivery(
                player,
                value["delivery_id"],
                value["vehicle_id"],
            )

        elif action == "submit":
            player["submitted"] = True

        player["stats"]["actions_taken"] += 1

        cls._update_player_score(
            player,
            state["difficulty"],
        )

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return {
            "success": True,
            "action": action,
            "player_view": cls.get_player_view(
                round_obj,
                user.id,
            ),
        }

    @classmethod
    def advance_deliveries(cls, round_obj):
        """
        Server-side vehicle advancement.

        This method should be called by Tribe's existing
        background task or timer orchestration.

        It is not a player-submitted action.
        """

        state = HeadToHeadState.get(round_obj)

        if not state:
            return []

        if state.get("phase") != "playing":
            return []

        results = []

        for player_id, player in state["players"].items():

            for delivery in player["deliveries"]:

                if delivery["status"] != (
                    LogisticsDelivery.STATUS_DISPATCHED
                ):
                    continue

                success, result = LogisticsDelivery.advance_vehicle(
                    player["deliveries"],
                    delivery["id"],
                    player["network"],
                )

                if not success:
                    continue

                if result["completed"]:
                    cls._complete_delivery_resources(
                        player,
                        delivery["id"],
                    )

                    cls._record_delivery_completion(
                        player,
                        delivery,
                        state["ends_at"],
                    )

                results.append({
                    "player_id": player_id,
                    **result,
                })

            cls._update_player_score(
                player,
                state["difficulty"],
            )

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return results

    @classmethod
    def expire_deliveries(cls, round_obj):
        """
        Expire overdue deliveries and release their reservations.

        This is a server-side operation.
        """

        state = HeadToHeadState.get(round_obj)

        if not state:
            return []

        expired_results = []

        for player_id, player in state["players"].items():

            expired_ids = LogisticsDelivery.expire_overdue(
                player["deliveries"]
            )

            for delivery_id in expired_ids:

                success, result = (
                    LogisticsResourceManager.release_reservation(
                        player["resources"],
                        delivery_id,
                    )
                )

                expired_results.append({
                    "player_id": player_id,
                    "delivery_id": delivery_id,
                    "resources_released": success,
                    "result": result,
                })

            cls._update_player_score(
                player,
                state["difficulty"],
            )

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return expired_results

    @classmethod
    def is_complete(cls, round_obj):
        """Determine whether both players have finished."""

        state = HeadToHeadState.get(round_obj)

        if not state:
            return False

        players = list(
            state.get("players", {}).values()
        )

        if len(players) != 2:
            return False

        return all(
            player["submitted"]
            for player in players
        )

    @classmethod
    def is_expired(cls, round_obj):
        """Check the existing round deadline."""

        state = HeadToHeadState.get(round_obj)

        if not state:
            return False

        ends_at = cls._parse_datetime(
            state.get("ends_at")
        )

        if ends_at is None:
            return False

        return django_timezone.now() >= ends_at

    @classmethod
    def finish(cls, round_obj):
        """
        Finalize gameplay results.

        Does not award TRBC, reputation or season points.
        """

        state = HeadToHeadState.get(round_obj)

        if not state:
            raise ValueError(
                "Game state does not exist."
            )

        if state["phase"] == "completed":
            return state

        if not cls.is_complete(round_obj) and not cls.is_expired(
            round_obj
        ):
            raise ValueError(
                "Game cannot finish before completion or expiry."
            )

        for player in state["players"].values():
            cls._update_player_score(
                player,
                state["difficulty"],
            )

        player_items = list(
            state["players"].items()
        )

        ranked = sorted(
            player_items,
            key=lambda item: (
                item[1]["score"],
                item[1]["stats"]["on_time_deliveries"],
                -item[1]["stats"]["total_distance"],
            ),
            reverse=True,
        )

        first_id, first_player = ranked[0]
        second_id, second_player = ranked[1]

        if first_player["score"] > second_player["score"]:
            winner_id = first_id

        elif first_player["score"] < second_player["score"]:
            winner_id = second_id

        else:
            winner_id = None

        state["phase"] = "completed"
        state["winner_id"] = winner_id
        state["completed_at"] = django_timezone.now().isoformat()

        state["completion_reason"] = (
            "both_submitted"
            if cls.is_complete(round_obj)
            else "time_expired"
        )

        state["results"] = {
            player_id: {
                "score": player["score"],
                "breakdown": deepcopy(
                    player["score_breakdown"]
                ),
                "stats": deepcopy(
                    player["stats"]
                ),
            }
            for player_id, player in player_items
        }

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return state

    # ---------------------------------------------------------
    # INITIAL CHALLENGE
    # ---------------------------------------------------------

    @classmethod
    def _build_initial_challenge(cls, difficulty, seed=None):
        """
        Build the initial standardized logistics challenge.

        This is a starter challenge, not the final procedural
        challenge generator.
        """

        nodes = {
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
            "market": {
                "id": "market",
                "type": "food",
                "position": [4, 4],
            },
            "farm": {
                "id": "farm",
                "type": "food",
                "position": [0, 4],
            },
        }

        return {
            "id": f"LOOP-{difficulty.upper()}-{seed or 'DEFAULT'}",
            "difficulty": difficulty,
            "nodes": nodes,
            "initial_connections": [],
            "objectives": [
                {
                    "id": "delivery_1",
                    "source": "warehouse",
                    "destination": "factory",
                    "resource_id": "materials",
                    "quantity": 5,
                },
                {
                    "id": "delivery_2",
                    "source": "farm",
                    "destination": "market",
                    "resource_id": "food",
                    "quantity": 5,
                },
            ],
        }

    @classmethod
    def _create_player_state(cls, challenge, difficulty):

        network = LogisticsNetwork.create(
            nodes=deepcopy(challenge["nodes"]),
            connections=deepcopy(
                challenge["initial_connections"]
            ),
        )

        station_ids = list(
            challenge["nodes"].keys()
        )

        resources = LogisticsResourceManager.create(
            station_ids
        )

        LogisticsResourceManager.add_resource(
            resources,
            "warehouse",
            "materials",
            cls.INITIAL_RESOURCE_QUANTITY,
        )

        LogisticsResourceManager.add_resource(
            resources,
            "farm",
            "food",
            cls.INITIAL_RESOURCE_QUANTITY,
        )

        deliveries = []

        for objective in challenge["objectives"]:

            success, delivery = LogisticsDelivery.create(
                deliveries=deliveries,
                source=objective["source"],
                destination=objective["destination"],
                resource_id=objective["resource_id"],
                quantity=objective["quantity"],
            )

            if not success:
                raise ValueError(
                    "Could not create initial delivery."
                )

            # Preserve the objective ID for the challenge UI.
            delivery["objective_id"] = objective["id"]

        return {
            "network": network,
            "resources": resources,
            "deliveries": deliveries,

            "connection_budget": (
                cls.CONNECTION_BUDGETS[difficulty]
            ),

            "submitted": False,

            "stats": {
                "actions_taken": 0,
                "completed_deliveries": 0,
                "on_time_deliveries": 0,
                "total_distance": 0,
                "congestion_events": 0,
                "objective_points": 0,
            },

            "score": 0,
            "score_breakdown": {},
        }

    # ---------------------------------------------------------
    # ACTION VALIDATION
    # ---------------------------------------------------------

    @classmethod
    def _validate_connect(cls, player, value):

        source = value.get("source")
        target = value.get("target")

        network = player["network"]

        if source not in network["nodes"]:
            return False, "Unknown source station."

        if target not in network["nodes"]:
            return False, "Unknown destination station."

        if source == target:
            return False, "A station cannot connect to itself."

        existing = LogisticsNetwork.get_connection_count(
            network
        )

        if existing >= player["connection_budget"]:
            return False, "Connection budget exhausted."

        key = LogisticsNetwork._connection_key(
            source,
            target,
        )

        for connection in network["connections"]:
            if LogisticsNetwork._connection_key(
                connection["source"],
                connection["target"],
            ) == key:
                return False, "Connection already exists."

        return True, None

    @classmethod
    def _validate_disconnect(cls, player, value):

        source = value.get("source")
        target = value.get("target")

        network = player["network"]

        if not source or not target:
            return False, "Both stations are required."

        exists = any(
            LogisticsNetwork._connection_key(
                connection["source"],
                connection["target"],
            )
            == LogisticsNetwork._connection_key(
                source,
                target,
            )
            for connection in network["connections"]
        )

        if not exists:
            return False, "Connection does not exist."

        return True, None

    @classmethod
    def _validate_assign_route(cls, player, value):

        delivery_id = value.get("delivery_id")

        delivery = LogisticsDelivery.get_delivery(
            player["deliveries"],
            delivery_id,
        )

        if delivery is None:
            return False, "Delivery does not exist."

        if delivery["status"] != LogisticsDelivery.STATUS_PENDING:
            return False, "Delivery is not pending."

        route = value.get("route")

        if route is None:
            result = LogisticsRouting.shortest_path(
                player["network"],
                delivery["source"],
                delivery["destination"],
            )

            if result is None:
                return False, "No available delivery route."

            return True, None

        valid, error = LogisticsRouting.validate_route(
            player["network"],
            route,
        )

        if not valid:
            return False, error

        if (
            route[0] != delivery["source"]
            or route[-1] != delivery["destination"]
        ):
            return False, "Route endpoints do not match."

        return True, None

    @classmethod
    def _validate_dispatch(cls, player, value):

        delivery_id = value.get("delivery_id")
        vehicle_id = value.get("vehicle_id")

        if not isinstance(vehicle_id, str) or not vehicle_id.strip():
            return False, "A valid vehicle ID is required."

        delivery = LogisticsDelivery.get_delivery(
            player["deliveries"],
            delivery_id,
        )

        if delivery is None:
            return False, "Delivery does not exist."

        if delivery["status"] != LogisticsDelivery.STATUS_PENDING:
            return False, "Delivery is not pending."

        if not delivery["route"]:
            result = LogisticsRouting.shortest_path(
                player["network"],
                delivery["source"],
                delivery["destination"],
            )

            if result is None:
                return False, "No available delivery route."

        else:
            valid, error = LogisticsRouting.validate_route(
                player["network"],
                delivery["route"],
            )

            if not valid:
                return False, error

        available = LogisticsResourceManager.get_quantity(
            player["resources"],
            delivery["source"],
            delivery["resource_id"],
        )

        if available < delivery["quantity"]:
            return False, "Insufficient resources."

        return True, None

    @staticmethod
    def _validate_submit(player):

        active_deliveries = [
            delivery
            for delivery in player["deliveries"]
            if delivery["status"] in (
                LogisticsDelivery.STATUS_PENDING,
                LogisticsDelivery.STATUS_DISPATCHED,
            )
        ]

        if active_deliveries:
            return False, (
                "You must complete or expire all deliveries "
                "before submitting."
            )

        return True, None

    # ---------------------------------------------------------
    # DELIVERY OPERATIONS
    # ---------------------------------------------------------

    @classmethod
    def _dispatch_delivery(
        cls,
        player,
        delivery_id,
        vehicle_id,
    ):

        delivery = LogisticsDelivery.get_delivery(
            player["deliveries"],
            delivery_id,
        )

        if delivery is None:
            raise ValueError("Delivery does not exist.")

        if not delivery["route"]:
            success, result = LogisticsDelivery.assign_route(
                player["deliveries"],
                delivery_id,
                player["network"],
            )

            if not success:
                raise ValueError(result)

        success, reservation = (
            LogisticsResourceManager.reserve_for_delivery(
                player["resources"],
                delivery_id,
                delivery["source"],
                delivery["destination"],
                delivery["resource_id"],
                delivery["quantity"],
            )
        )

        if not success:
            raise ValueError(reservation)

        success, result = LogisticsDelivery.dispatch(
            player["deliveries"],
            delivery_id,
            player["network"],
            vehicle_id,
        )

        if not success:
            LogisticsResourceManager.release_reservation(
                player["resources"],
                delivery_id,
            )

            raise ValueError(result)

        return result

    @staticmethod
    def _complete_delivery_resources(player, delivery_id):

        success, result = (
            LogisticsResourceManager.complete_delivery(
                player["resources"],
                delivery_id,
            )
        )

        if not success:
            raise ValueError(result)

        return result

    @classmethod
    def _record_delivery_completion(
        cls,
        player,
        delivery,
        ends_at,
    ):

        player["stats"]["completed_deliveries"] += 1

        player["stats"]["total_distance"] += (
            delivery["distance"]
        )

        deadline = cls._parse_datetime(ends_at)

        delivered_at = cls._parse_datetime(
            delivery["delivered_at"]
        )

        if (
            deadline is not None
            and delivered_at is not None
            and delivered_at <= deadline
        ):
            player["stats"]["on_time_deliveries"] += 1

    # ---------------------------------------------------------
    # SCORING
    # ---------------------------------------------------------

    @staticmethod
    def _update_player_score(player, difficulty):

        connection_count = LogisticsNetwork.get_connection_count(
            player["network"]
        )

        result = LogisticsScoring.calculate_score(
            completed_deliveries=(
                player["stats"]["completed_deliveries"]
            ),
            on_time_deliveries=(
                player["stats"]["on_time_deliveries"]
            ),
            objective_points=(
                player["stats"]["objective_points"]
            ),
            connection_count=connection_count,
            connection_budget=player["connection_budget"],
            total_distance=(
                player["stats"]["total_distance"]
            ),
            congestion_events=(
                player["stats"]["congestion_events"]
            ),
        )

        player["score"] = result["score"]
        player["score_breakdown"] = result["breakdown"]

    # ---------------------------------------------------------
    # GENERAL HELPERS
    # ---------------------------------------------------------

    @staticmethod
    def _get_player_state(state, user_id):

        players = state.get("players", {})
        player_key = str(user_id)

        if player_key not in players:
            raise ValueError(
                "Player does not belong to this match."
            )

        return players[player_key]

    @staticmethod
    def _is_participant(match, user_id):

        return str(user_id) in {
            str(match.player_one_id),
            str(match.player_two_id),
        }

    @staticmethod
    def _get_difficulty(match):

        challenge = getattr(
            match,
            "challenge",
            None,
        )

        difficulty = getattr(
            challenge,
            "difficulty",
            "easy",
        )

        difficulty = str(difficulty).lower()

        if difficulty not in (
            "easy",
            "medium",
            "hard",
        ):
            return "easy"

        return difficulty

    @staticmethod
    def _parse_datetime(value):

        if not value:
            return None

        from datetime import datetime

        try:
            parsed = datetime.fromisoformat(
                value.replace("Z", "+00:00")
            )

            if django_timezone.is_naive(parsed):
                parsed = django_timezone.make_aware(
                    parsed,
                    django_timezone.get_current_timezone(),
                )

            return parsed

        except (TypeError, ValueError):
            return None