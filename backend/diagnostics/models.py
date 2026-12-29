from django.conf import settings
from django.db import models


class MobileDiagnostic(models.Model):

    ERROR_TYPES = [
        ("JAVASCRIPT_ERROR", "JavaScript Error"),
        ("UNHANDLED_PROMISE", "Unhandled Promise"),
        ("STARTUP", "Startup Event"),
        ("REACT_ERROR", "React Error"),
        ("NETWORK_ERROR", "Network Error"),
        ("NATIVE_ERROR", "Native Error"),
        ("MANUAL_REPORT", "Manual Report"),
        ("UNKNOWN", "Unknown Error"),
    ]

    BUILD_VARIANTS = [
        ("development", "Development"),
        ("preview", "Preview"),
        ("production", "Production"),
        ("unknown", "Unknown"),
    ]

    PLATFORMS = [
        ("android", "Android"),
        ("ios", "iOS"),
        ("web", "Web"),
        ("unknown", "Unknown"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="mobile_diagnostics",
    )

    error_type = models.CharField(
        max_length=40,
        choices=ERROR_TYPES,
        default="UNKNOWN",
        db_index=True,
    )

    message = models.TextField(
        max_length=2000,
    )

    stack_trace = models.TextField(
        blank=True,
        default="",
    )

    platform = models.CharField(
        max_length=20,
        choices=PLATFORMS,
        default="unknown",
    )

    app_version = models.CharField(
        max_length=50,
        blank=True,
        default="",
    )

    build_variant = models.CharField(
        max_length=20,
        choices=BUILD_VARIANTS,
        default="unknown",
        db_index=True,
    )

    device_model = models.CharField(
        max_length=150,
        blank=True,
        default="",
    )

    os_version = models.CharField(
        max_length=100,
        blank=True,
        default="",
    )

    startup_stage = models.CharField(
        max_length=100,
        blank=True,
        default="",
        db_index=True,
    )

    is_fatal = models.BooleanField(
        default=False,
        db_index=True,
    )

    extra_data = models.JSONField(
        default=dict,
        blank=True,
    )

    occurred_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
        db_index=True,
    )

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Mobile Diagnostic"
        verbose_name_plural = "Mobile Diagnostics"
        indexes = [
            models.Index(
                fields=["error_type", "created_at"],
                name="diag_type_created_idx",
            ),
            models.Index(
                fields=["build_variant", "created_at"],
                name="diag_build_created_idx",
            ),
        ]

    def __str__(self):
        return (
            f"{self.error_type} | "
            f"{self.platform} | "
            f"{self.created_at}"
        )