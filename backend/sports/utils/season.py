from django.utils import timezone

from sports.models import CompetitionSeason


def get_current_competition_season(competition):
    current_year = timezone.localdate().year

    return (
        CompetitionSeason.objects
        .filter(
            competition=competition,
            season=current_year,
        )
        .first()
    )