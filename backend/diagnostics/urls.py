from django.urls import path

from .views import (
    MobileDiagnosticCreateView,
    MobileDiagnosticAdminListView,
)


app_name = "diagnostics"


urlpatterns = [
    # Mobile app submits diagnostic reports.
    path(
        "mobile/",
        MobileDiagnosticCreateView.as_view(),
        name="mobile-diagnostic-create",
    ),

    # Admin dashboard retrieves diagnostic reports.
    path(
        "admin/",
        MobileDiagnosticAdminListView.as_view(),
        name="mobile-diagnostic-admin-list",
    ),
]