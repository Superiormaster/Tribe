from challenges.models import ChallengeStats


def get_challenge_leaderboard(
    *,
    game_type,
    limit=100,
):
    return (
        ChallengeStats.objects
        .filter(game_type=game_type)
        .select_related("user")
        .order_by(
            "-total_points",
            "-wins",
            "id",
        )[:limit]
    )


def get_head_to_head_season_leaderboard(
    *,
    season,
    limit=100,
):
    return (
        season.players
        .select_related("user")
        .filter(
            status=season.players.model.STATUS_ACTIVE,
        )
        .order_by(
            "-points",
            "-wins",
            "-score_for",
            "joined_at",
        )[:limit]
    )