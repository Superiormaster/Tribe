from rest_framework.permissions import BasePermission


class IsDiagnosticsAdmin(BasePermission):
    """
    Allows access only to authenticated staff members.
    """

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and request.user.role in [
                "admin",
                "superadmin",
            ]
        )