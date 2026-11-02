# sports/views/sports_news.py

from rest_framework.decorators import (
    api_view,
    permission_classes,
)

from rest_framework.response import Response
from .permissions import IsAdmin, IsSuperAdmin

from rest_framework import status

from rest_framework.pagination import PageNumberPagination

from django.shortcuts import get_object_or_404

from sports.models import SportsNews

from sports.serializers.sports_news import (
    AdminSportsNewsSerializer,
)

from sports.services.sports_news import (
    SportsNewsService,
)


class SportsNewsAdminPagination(
    PageNumberPagination
):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


@api_view(["GET"])
@permission_classes([IsAdmin])
def admin_sports_news(request):

    queryset = SportsNewsService.get_admin_news(
        search=request.GET.get(
            "search",
            ""
        ).strip(),
        status=request.GET.get(
            "status"
        ),
        category=request.GET.get(
            "category"
        ),
    )

    paginator = SportsNewsAdminPagination()

    page = paginator.paginate_queryset(
        queryset,
        request,
    )

    serializer = AdminSportsNewsSerializer(
        page,
        many=True,
    )

    return paginator.get_paginated_response(
        serializer.data
    )


@api_view(["GET"])
@permission_classes([IsAdmin])
def admin_sports_news_detail(
    request,
    news_id,
):

    article = get_object_or_404(
        SportsNews,
        id=news_id,
    )

    return Response(
        AdminSportsNewsSerializer(article).data
    )


@api_view(["POST"])
@permission_classes([IsAdmin])
def create_sports_news(request):

    serializer = AdminSportsNewsSerializer(
        data=request.data
    )

    serializer.is_valid(
        raise_exception=True
    )

    article = serializer.save(
        author=request.user
    )

    return Response(
        AdminSportsNewsSerializer(article).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(["PATCH"])
@permission_classes([IsAdmin])
def update_sports_news(
    request,
    news_id,
):

    article = get_object_or_404(
        SportsNews,
        id=news_id,
    )

    serializer = AdminSportsNewsSerializer(
        article,
        data=request.data,
        partial=True,
    )

    serializer.is_valid(
        raise_exception=True
    )

    article = serializer.save()

    return Response(
        AdminSportsNewsSerializer(article).data
    )


@api_view(["DELETE"])
@permission_classes([IsAdmin])
def delete_sports_news(
    request,
    news_id,
):

    article = get_object_or_404(
        SportsNews,
        id=news_id,
    )

    article.delete()

    return Response(
        {
            "detail":
            "Sports news deleted successfully."
        }
    )