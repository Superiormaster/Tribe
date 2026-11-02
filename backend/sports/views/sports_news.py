from rest_framework import generics
from rest_framework.permissions import AllowAny

from sports.models import SportsNews

from sports.serializers.sports_news import (
    SportsNewsListSerializer,
    SportsNewsSerializer,
)

from sports.services.sports_news import (
    SportsNewsService,
)

class SportsNewsListView(
    generics.ListAPIView
):

    permission_classes = [
        AllowAny
    ]

    serializer_class = (
        SportsNewsListSerializer
    )

    def get_queryset(self):

        featured = self.request.query_params.get(
            "featured"
        )

        if featured is not None:
            featured = featured.lower() == "true"

        queryset = SportsNewsService.get_public_news(
            category=self.request.query_params.get(
                "category"
            ),
            team_id=self.request.query_params.get(
                "team"
            ),
            competition_id=self.request.query_params.get(
                "competition"
            ),
            match_id=self.request.query_params.get(
                "match"
            ),
            search=self.request.query_params.get(
                "search"
            ),
            featured=featured,
        )

        limit = self.request.query_params.get("limit")

        if limit:
            try:
                limit = int(limit)

                if limit > 0:
                    queryset = queryset[:limit]

            except (TypeError, ValueError):
                pass

        return queryset


class SportsNewsDetailView(
    generics.RetrieveAPIView
):

    permission_classes = [
        AllowAny
    ]

    serializer_class = (
        SportsNewsSerializer
    )

    lookup_field = "slug"

    def get_queryset(self):

        return SportsNewsService.get_public_news()