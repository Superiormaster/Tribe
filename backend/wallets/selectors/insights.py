from wallets.constants import PERIOD_30D
from wallets.services.insights import (
    get_insights,
)


def get_creator_insights(
    user,
    period: str = PERIOD_30D,
):
    """
    Selector wrapper for creator monetization insights.
    """

    return get_insights(
        user=user,
        period=period,
    )