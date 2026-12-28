from django.contrib import admin

from .models import (
    FoundingCreatorApplication,
    FoundingCreator,
)


@admin.register(FoundingCreatorApplication)
class FoundingCreatorApplicationAdmin(admin.ModelAdmin):

    list_display = (
        "user",
        "creator_category",
        "audience_size",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "creator_category",
        "created_at",
    )

    search_fields = (
        "user__username",
        "user__email",
        "social_media_handle",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
        "reviewed_at",
    )

    ordering = ("-created_at",)


@admin.register(FoundingCreator)
class FoundingCreatorAdmin(admin.ModelAdmin):

    list_display = (
        "creator_number",
        "user",
        "status",
        "approved_by",
        "approved_at",
    )

    list_filter = (
        "status",
        "approved_at",
    )

    search_fields = (
        "user__username",
        "user__email",
        "creator_number",
    )

    readonly_fields = (
        "creator_number",
        "approved_at",
        "created_at",
    )

    ordering = ("created_at",)