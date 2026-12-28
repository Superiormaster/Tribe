from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.pagination import PageNumberPagination

from .models import (
    FoundingCreatorApplication,
    FoundingCreator,
)

from .serializers import (
    FoundingCreatorApplicationSerializer,
    FoundingCreatorSerializer,
    RejectApplicationSerializer,
)

from .permissions import IsFoundingCreatorAdmin

from .services import (
    approve_application,
    reject_application,
)

class FoundingCreatorPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 50

class ApplyFoundingCreatorView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = FoundingCreatorApplicationSerializer(
            data=request.data,
            context={"request": request},
        )

        if serializer.is_valid():

            try:
                application = serializer.save()

            except IntegrityError:
                return Response(
                    {
                        "detail": (
                            "You already have a pending application."
                        )
                    },
                    status=status.HTTP_409_CONFLICT,
                )

            return Response(
                FoundingCreatorApplicationSerializer(
                    application
                ).data,
                status=status.HTTP_201_CREATED,
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )


class MyFoundingCreatorStatusView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        application = (
            FoundingCreatorApplication.objects
            .filter(user=request.user)
            .order_by("-created_at")
            .first()
        )

        membership = (
            FoundingCreator.objects
            .filter(user=request.user)
            .first()
        )

        return Response({

            "application": (
                FoundingCreatorApplicationSerializer(
                    application
                ).data if application else None
            ),

            "membership": (
                FoundingCreatorSerializer(
                    membership
                ).data if membership else None
            ),

            "is_founding_creator": (
                membership is not None
                and membership.status == "active"
            ),

        })


class AdminFoundingApplicationsView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsFoundingCreatorAdmin,
    ]

    pagination_class = FoundingCreatorPagination

    def get(self, request):

        applications = (
            FoundingCreatorApplication.objects
            .select_related("user", "reviewed_by")
            .all()
            .order_by("-created_at")
        )

        application_status = request.query_params.get(
            "status"
        )

        if application_status:

            valid_statuses = {
                choice[0]
                for choice in
                FoundingCreatorApplication.STATUS_CHOICES
            }

            if application_status not in valid_statuses:
                return Response(
                    {"detail": "Invalid application status."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            applications = applications.filter(
                status=application_status
            )

        paginator = self.pagination_class()

        page = paginator.paginate_queryset(
            applications,
            request,
            view=self,
        )

        serializer = FoundingCreatorApplicationSerializer(
            page,
            many=True,
        )

        return paginator.get_paginated_response(
            serializer.data
        )


class ApproveFoundingCreatorView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsFoundingCreatorAdmin,
    ]

    def post(self, request, application_id):

        application = get_object_or_404(
            FoundingCreatorApplication,
            id=application_id,
        )

        try:

            membership = approve_application(
                application.id,
                request.user,
            )

        except ValidationError as exc:

            return Response(
                {"detail": exc.messages},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except IntegrityError:

            return Response(
                {"detail": "Unable to complete approval."},
                status=status.HTTP_409_CONFLICT,
            )

        return Response({

            "message": "Creator successfully approved.",

            "creator": FoundingCreatorSerializer(
                membership
            ).data,

        }, status=status.HTTP_200_OK)


class RejectFoundingCreatorView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsFoundingCreatorAdmin,
    ]

    def post(self, request, application_id):

        application = get_object_or_404(
            FoundingCreatorApplication,
            id=application_id,
        )

        serializer = RejectApplicationSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        try:

            reject_application(
                application.id,
                request.user,
                serializer.validated_data.get(
                    "reason", ""
                ),
            )

        except ValidationError as exc:

            return Response(
                {"detail": exc.messages},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({
            "message": "Application rejected."
        })


class FoundingCreatorsListView(APIView):

    permission_classes = [IsAuthenticated]

    pagination_class = FoundingCreatorPagination

    def get(self, request):

        creators = (
            FoundingCreator.objects
            .filter(status="active")
            .select_related("user")
            .order_by("created_at")
        )

        paginator = self.pagination_class()

        page = paginator.paginate_queryset(
            creators,
            request,
            view=self,
        )

        serializer = FoundingCreatorSerializer(
            page,
            many=True,
        )

        return paginator.get_paginated_response(
            serializer.data
        )

# --------------------------------------------------
# CHECK FOUNDING CREATOR STATUS
# --------------------------------------------------

class IsFoundingCreatorView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):

        is_founding_creator = FoundingCreator.objects.filter(
            user_id=user_id,
            status="active",
        ).exists()

        return Response({
            "is_founding_creator": is_founding_creator
        })