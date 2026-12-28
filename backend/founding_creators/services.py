from django.db import transaction
from django.utils import timezone
from django.core.exceptions import ValidationError

from .models import (
    FoundingCreatorApplication,
    FoundingCreator,
)


@transaction.atomic
def approve_application(application_id, admin_user):

    application = (
        FoundingCreatorApplication.objects
        .select_for_update()
        .select_related("user")
        .get(id=application_id)
    )

    if application.status != "pending":

        raise ValidationError(
            "This application is no longer pending."
        )

    if not admin_user.is_authenticated:

        raise ValidationError(
            "An authenticated administrator is required."
        )

    if admin_user.role not in ["admin", "superadmin"]:

        raise ValidationError(
            "You are not authorised to approve applications."
        )

    membership, created = (
        FoundingCreator.objects.get_or_create(
            user=application.user,
            defaults={
                "approved_by": admin_user,
                "approved_at": timezone.now(),
                "status": "active",
            },
        )
    )

    if not created and membership.status == "suspended":

        raise ValidationError(
            "This creator has a suspended membership."
        )

    if not created and membership.status == "inactive":

        raise ValidationError(
            "This creator has an inactive membership."
        )

    application.status = "approved"
    application.reviewed_by = admin_user
    application.reviewed_at = timezone.now()

    application.save(
        update_fields=[
            "status",
            "reviewed_by",
            "reviewed_at",
            "updated_at",
        ]
    )

    # Keep the existing creator system intact.
    user = application.user

    if not user.is_creator:
        user.is_creator = True
        user.save(update_fields=["is_creator"])

    return membership


@transaction.atomic
def reject_application(
    application_id,
    admin_user,
    reason="",
):

    application = (
        FoundingCreatorApplication.objects
        .select_for_update()
        .get(id=application_id)
    )

    if application.status != "pending":

        raise ValidationError(
            "This application is no longer pending."
        )

    if not admin_user.is_authenticated:

        raise ValidationError(
            "Authentication required."
        )

    if admin_user.role not in ["admin", "superadmin"]:

        raise ValidationError(
            "You are not authorised to reject applications."
        )

    application.status = "rejected"
    application.reviewed_by = admin_user
    application.reviewed_at = timezone.now()
    application.review_note = reason

    application.save(
        update_fields=[
            "status",
            "reviewed_by",
            "reviewed_at",
            "review_note",
            "updated_at",
        ]
    )

    return application