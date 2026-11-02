from dataclasses import dataclass

from .constants import (
    BOOST_OBJECTIVE_ENGAGEMENT,
    BOOST_OBJECTIVE_REACH,
    BOOST_OBJECTIVE_TRAFFIC,
    BOOST_OBJECTIVES,
)


@dataclass(frozen=True)
class BoostObjectiveConfig:
    objective: str
    primary_metric: str
    description: str
    use_interest_ranking: bool
    prioritize_unique_users: bool


BOOST_OBJECTIVE_CONFIGS = {
    BOOST_OBJECTIVE_ENGAGEMENT: BoostObjectiveConfig(
        objective=BOOST_OBJECTIVE_ENGAGEMENT,
        primary_metric="engagements",
        description=(
            "Prioritize eligible delivery opportunities "
            "where users are more likely to interact "
            "with the promoted post."
        ),
        use_interest_ranking=True,
        prioritize_unique_users=False,
    ),
    BOOST_OBJECTIVE_REACH: BoostObjectiveConfig(
        objective=BOOST_OBJECTIVE_REACH,
        primary_metric="unique_reach",
        description=(
            "Expand the number of distinct eligible users "
            "who receive a qualified view of the promoted post."
        ),
        use_interest_ranking=True,
        prioritize_unique_users=True,
    ),
    BOOST_OBJECTIVE_TRAFFIC: BoostObjectiveConfig(
        objective=BOOST_OBJECTIVE_TRAFFIC,
        primary_metric="qualified_views",
        description=(
            "Optimize the delivery of qualified views "
            "of the promoted post."
        ),
        use_interest_ranking=True,
        prioritize_unique_users=False,
    ),
}


def get_boost_objective_config(objective):
    if not isinstance(objective, str):
        raise ValueError("Boost objective must be a string.")

    objective = objective.strip().lower()

    if objective not in BOOST_OBJECTIVES:
        raise ValueError(
            f"Unsupported Boost objective: {objective}"
        )

    return BOOST_OBJECTIVE_CONFIGS[objective]