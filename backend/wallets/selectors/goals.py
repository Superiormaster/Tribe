from wallets.models import MonetizationGoal


def get_active_monetization_goal(user):
    """
    Return the creator's currently active monetization goal.
    """

    return (
        MonetizationGoal.objects
        .filter(
            user=user,
            is_active=True,
        )
        .order_by("-created_at")
        .first()
    )