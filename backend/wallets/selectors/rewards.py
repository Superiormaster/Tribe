from wallets.models import AudienceReward


def get_user_audience_rewards(
    user,
    limit=10,
):
    """
    Return the user's audience rewards.

    Only rewards belonging to the authenticated creator
    are returned.
    """

    limit = max(1, min(limit, 50))

    return (
        AudienceReward.objects
        .filter(user=user)
        .order_by("-created_at")[:limit]
    )