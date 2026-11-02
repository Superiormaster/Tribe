from django.db.models import Q
from django.utils import timezone

from sports.models import SportsNews


class SportsNewsService:

    @staticmethod
    def get_public_news(
        *,
        category=None,
        team_id=None,
        competition_id=None,
        match_id=None,
        search=None,
        featured=None,
    ):
        queryset = (
            SportsNews.objects
            .filter(
                status=SportsNews.Status.PUBLISHED,
                published_at__isnull=False,
                published_at__lte=timezone.now(),
            )
            .select_related(
                "team",
                "team__country",
                "competition",
                "competition__country",
                "match",
                "author",
            )
        )

        if category:
            queryset = queryset.filter(
                category__iexact=category
            )

        if team_id:
            queryset = queryset.filter(
                team_id=team_id
            )

        if competition_id:
            queryset = queryset.filter(
                competition_id=competition_id
            )

        if match_id:
            queryset = queryset.filter(
                match_id=match_id
            )

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(excerpt__icontains=search)
                | Q(category__icontains=search)
                | Q(tags__icontains=search)
            )

        if featured is not None:
            queryset = queryset.filter(
                featured=featured
            )

        return queryset.order_by(
            "-published_at",
            "-created_at",
        )

    @staticmethod
    def get_public_article(identifier):

        queryset = (
            SportsNews.objects
            .filter(
                status=SportsNews.Status.PUBLISHED,
                published_at__isnull=False,
                published_at__lte=timezone.now(),
            )
            .select_related(
                "team",
                "team__country",
                "competition",
                "competition__country",
                "match",
                "author",
            )
        )

        return queryset.filter(
            Q(slug=identifier)
            | Q(id=identifier)
        ).first()

    @staticmethod
    def get_admin_news(
        *,
        search=None,
        status=None,
        category=None,
    ):
        queryset = (
            SportsNews.objects
            .all()
            .select_related(
                "team",
                "team__country",
                "competition",
                "competition__country",
                "match",
                "author",
            )
        )

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(excerpt__icontains=search)
                | Q(category__icontains=search)
            )

        if status:
            queryset = queryset.filter(
                status=status
            )

        if category:
            queryset = queryset.filter(
                category__iexact=category
            )

        return queryset.order_by(
            "-created_at"
        )

    @staticmethod
    def create_article(
        *,
        author,
        title,
        excerpt="",
        image=None,
        category="",
        tags=None,
        team=None,
        competition=None,
        match=None,
        superior_news_url="",
        status=SportsNews.Status.DRAFT,
        featured=False,
    ):
        if tags is None:
            tags = []

        published_at = None

        if status == SportsNews.Status.PUBLISHED:
            published_at = timezone.now()

        return SportsNews.objects.create(
            author=author,
            title=title,
            excerpt=excerpt,
            image=image,
            category=category,
            tags=tags,
            team=team,
            competition=competition,
            match=match,
            superior_news_url=superior_news_url,
            status=status,
            featured=featured,
            published_at=published_at,
        )

    @staticmethod
    def update_article(
        article,
        *,
        title=None,
        excerpt=None,
        image=None,
        category=None,
        tags=None,
        team=None,
        competition=None,
        match=None,
        superior_news_url=None,
        status=None,
        featured=None,
    ):

        if title is not None:
            article.title = title

        if excerpt is not None:
            article.excerpt = excerpt

        if image is not None:
            article.image = image

        if category is not None:
            article.category = category

        if tags is not None:
            article.tags = tags

        if team is not None:
            article.team = team

        if competition is not None:
            article.competition = competition

        if match is not None:
            article.match = match

        if superior_news_url is not None:
            article.superior_news_url = (
                superior_news_url
            )

        if status is not None:
            article.status = status

            if (
                status == SportsNews.Status.PUBLISHED
                and article.published_at is None
            ):
                article.published_at = timezone.now()

        if featured is not None:
            article.featured = featured

        article.save()

        return article

    @staticmethod
    def delete_article(article):
        article.delete()