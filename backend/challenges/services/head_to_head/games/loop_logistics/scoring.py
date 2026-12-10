"""
Loop Logistics scoring system.

Responsible for:
- Delivery completion points.
- On-time delivery bonuses.
- Objective points.
- Network efficiency bonuses.
- Distance penalties.
- Congestion penalties.

This module calculates gameplay scores only.
"""


class LogisticsScoring:

    DELIVERY_POINTS = 100
    ON_TIME_BONUS = 50

    CONNECTION_EFFICIENCY_BONUS = 5
    MAX_EFFICIENCY_BONUS = 100

    DISTANCE_PENALTY = 1
    CONGESTION_PENALTY = 20

    MAX_SCORE = 10000

    @classmethod
    def calculate_score(
        cls,
        *,
        completed_deliveries=0,
        on_time_deliveries=0,
        objective_points=0,
        connection_count=0,
        connection_budget=0,
        total_distance=0,
        congestion_events=0,
    ):
        """
        Calculate a player's Loop Logistics score.

        All inputs must come from authoritative server state.

        Returns:
            {
                "score": 500,
                "breakdown": {...}
            }
        """

        cls._validate_count(
            "completed_deliveries",
            completed_deliveries,
        )

        cls._validate_count(
            "on_time_deliveries",
            on_time_deliveries,
        )

        cls._validate_count(
            "connection_count",
            connection_count,
        )

        cls._validate_count(
            "connection_budget",
            connection_budget,
        )

        cls._validate_count(
            "congestion_events",
            congestion_events,
        )

        cls._validate_number(
            "objective_points",
            objective_points,
        )

        cls._validate_number(
            "total_distance",
            total_distance,
        )

        if on_time_deliveries > completed_deliveries:
            raise ValueError(
                "On-time deliveries cannot exceed completed deliveries."
            )

        if connection_count > connection_budget:
            raise ValueError(
                "Connection count cannot exceed connection budget."
            )

        delivery_score = (
            completed_deliveries * cls.DELIVERY_POINTS
        )

        deadline_bonus = (
            on_time_deliveries * cls.ON_TIME_BONUS
        )

        unused_connections = (
            connection_budget - connection_count
        )

        efficiency_bonus = min(
            unused_connections * cls.CONNECTION_EFFICIENCY_BONUS,
            cls.MAX_EFFICIENCY_BONUS,
        )

        distance_penalty = (
            int(total_distance) * cls.DISTANCE_PENALTY
        )

        congestion_penalty = (
            congestion_events * cls.CONGESTION_PENALTY
        )

        raw_score = (
            delivery_score
            + deadline_bonus
            + objective_points
            + efficiency_bonus
            - distance_penalty
            - congestion_penalty
        )

        final_score = max(
            0,
            min(cls.MAX_SCORE, int(raw_score)),
        )

        return {
            "score": final_score,
            "breakdown": {
                "delivery_points": delivery_score,
                "on_time_bonus": deadline_bonus,
                "objective_points": objective_points,
                "efficiency_bonus": efficiency_bonus,
                "distance_penalty": distance_penalty,
                "congestion_penalty": congestion_penalty,
                "raw_score": raw_score,
                "final_score": final_score,
            },
        }

    @staticmethod
    def _validate_count(name, value):
        if (
            isinstance(value, bool)
            or not isinstance(value, int)
            or value < 0
        ):
            raise ValueError(
                f"{name} must be a non-negative integer."
            )

    @staticmethod
    def _validate_number(name, value):
        if (
            isinstance(value, bool)
            or not isinstance(value, (int, float))
            or value < 0
        ):
            raise ValueError(
                f"{name} must be a non-negative number."
            )