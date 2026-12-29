from django.contrib import admin

from .models import MobileDiagnostic


@admin.register(MobileDiagnostic)
class MobileDiagnosticAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "error_type",
        "user",
        "platform",
        "build_variant",
        "app_version",
        "is_fatal",
        "startup_stage",
        "created_at",
    )

    list_filter = (
        "error_type",
        "platform",
        "build_variant",
        "is_fatal",
        "created_at",
    )

    search_fields = (
        "message",
        "stack_trace",
        "device_model",
        "startup_stage",
        "user__username",
        "user__email",
    )

    readonly_fields = (
        "user",
        "error_type",
        "message",
        "stack_trace",
        "platform",
        "app_version",
        "build_variant",
        "device_model",
        "os_version",
        "startup_stage",
        "is_fatal",
        "extra_data",
        "occurred_at",
        "created_at",
    )

    date_hierarchy = "created_at"

    list_per_page = 50

    ordering = ("-created_at",)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False