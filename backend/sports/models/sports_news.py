from django.conf import settings
from django.db import models
from django.utils.text import slugify


class SportsNews(models.Model):

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    title = models.CharField(
        max_length=255
    )

    slug = models.SlugField(
        max_length=280,
        unique=True,
        blank=True,
    )

    # Short text shown inside Tribe
    excerpt = models.TextField(
        blank=True,
    )

    # Full article lives on Superior News.
    superior_news_url = models.URLField(
        max_length=1000,
        blank=True,
    )

    # Image shown on Tribe sports cards
    image = models.URLField(
        max_length=1000,
        blank=True,
        null=True,
    )

    category = models.CharField(
        max_length=100,
        blank=True,
    )

    tags = models.JSONField(
        default=list,
        blank=True,
    )

    team = models.ForeignKey(
        "sports.Team",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sports_news",
    )

    competition = models.ForeignKey(
        "sports.Competition",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sports_news",
    )

    match = models.ForeignKey(
        "sports.Match",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sports_news",
    )

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sports_news_articles",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )

    featured = models.BooleanField(
        default=False,
    )

    published_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-published_at", "-created_at"]

        indexes = [
            models.Index(
                fields=["status", "-published_at"]
            ),
            models.Index(
                fields=["category", "-published_at"]
            ),
            models.Index(
                fields=["team", "-published_at"]
            ),
            models.Index(
                fields=["competition", "-published_at"]
            ),
            models.Index(
                fields=["match", "-published_at"]
            ),
        ]

    def save(self, *args, **kwargs):

        if not self.slug:
            base_slug = slugify(self.title) or "sports-news"

            slug = base_slug
            counter = 2

            while SportsNews.objects.filter(
                slug=slug
            ).exclude(pk=self.pk).exists():

                slug = f"{base_slug}-{counter}"
                counter += 1

            self.slug = slug

        if (
            self.status == self.Status.PUBLISHED
            and self.published_at is None
        ):
            from django.utils import timezone

            self.published_at = timezone.now()

        super().save(*args, **kwargs)

    def __str__(self):
        return self.title