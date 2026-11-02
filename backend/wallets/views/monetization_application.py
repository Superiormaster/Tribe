from django.db import transaction
from django.utils import timezone

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.models import CreatorMonetizationProfile
from wallets.services.monetization_eligibility import (
    get_monetization_status,
)
from wallets.services.monetization_review import (
    review_monetization_application,
)


class ApplyForMonetizationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
    
        with transaction.atomic():
            profile, _ = (
                CreatorMonetizationProfile.objects
                .select_for_update()
                .get_or_create(
                    user=user,
                    defaults={"status": "not_eligible"},
                )
            )
    
            status_data = get_monetization_status(user)
            profile.refresh_from_db()
    
            if profile.status == "suspended":
                return Response(
                    {
                        "detail": (
                            "Your monetization access is suspended."
                        )
                    },
                    status=403,
                )
    
            if profile.status == "active":
                return Response(
                    {
                        "detail": (
                            "Your monetization is already active."
                        )
                    },
                    status=400,
                )
    
            if profile.status == "pending_review":
                return Response(
                    {
                        "detail": (
                            "Your application is already awaiting review."
                        ),
                        "status": profile.status,
                    },
                    status=400,
                )
    
            if profile.status == "approved":
                return Response(
                    {
                        "detail": (
                            "Your application has already been approved."
                        ),
                        "status": profile.status,
                    },
                    status=400,
                )
    
            if not status_data.get("canApply", False):
                return Response(
                    {
                        "detail": (
                            "You do not currently meet the requirements "
                            "to apply for monetization."
                        ),
                        "status": profile.status,
                        "reputation": status_data.get("reputation", {}),
                        "criteria": status_data.get("criteria", {}),
                        "progress": status_data.get("progress", {}),
                        "requirements": status_data.get(
                            "requirements", {}
                        ),
                    },
                    status=400,
                )
    
            profile.status = "pending_review"
            profile.application_submitted_at = timezone.now()
            profile.reviewed_at = None
            profile.review_note = ""
    
            profile.save(
                update_fields=[
                    "status",
                    "application_submitted_at",
                    "reviewed_at",
                    "review_note",
                ]
            )
    
            # Review immediately after submission.
            review_result = review_monetization_application(
                user=user,
                profile=profile,
            )
    
            profile.refresh_from_db()
    
        if review_result.get("decision") == "approved":
            detail = (
                "Your monetization application has been approved. "
                "Activation will occur when you meet the activation requirements."
            )
        elif review_result.get("decision") == "blocked":
            detail = (
                "Your application could not be automatically approved."
            )
        else:
            detail = (
                "Your application has been submitted and is awaiting review."
            )
        
        return Response(
            {
                "detail": detail,
                "status": profile.status,
                "decision": review_result.get("decision"),
                "applicationSubmittedAt": (
                    profile.application_submitted_at
                ),
                "review": review_result.get("message"),
            },
            status=201,
        )