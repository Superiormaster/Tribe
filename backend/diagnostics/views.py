from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import MobileDiagnosticSerializer
from .permissions import IsDiagnosticsAdmin
from .throttles import DiagnosticSubmissionThrottle
from .models import MobileDiagnostic


class MobileDiagnosticPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class MobileDiagnosticCreateView(APIView):

    permission_classes = [
        IsAuthenticated,
    ]

    throttle_classes = [
        DiagnosticSubmissionThrottle,
    ]

    def post(self, request):

        serializer = MobileDiagnosticSerializer(
            data=request.data,
            context={
                "request": request,
            },
        )

        serializer.is_valid(raise_exception=True)

        diagnostic = serializer.save()

        return Response(
            {
                "success": True,
                "message": "Diagnostic report received.",
                "id": diagnostic.id,
            },
            status=status.HTTP_201_CREATED,
        )


class MobileDiagnosticAdminListView(ListAPIView):

    serializer_class = MobileDiagnosticSerializer

    permission_classes = [
        IsDiagnosticsAdmin,
    ]

    pagination_class = MobileDiagnosticPagination

    def get_queryset(self):

        queryset = MobileDiagnostic.objects.select_related(
            "user"
        ).all()

        error_type = self.request.query_params.get("error_type")
        platform = self.request.query_params.get("platform")
        build_variant = self.request.query_params.get("build_variant")
        is_fatal = self.request.query_params.get("is_fatal")

        if error_type:
            queryset = queryset.filter(
                error_type=error_type
            )

        if platform:
            queryset = queryset.filter(
                platform=platform
            )

        if build_variant:
            queryset = queryset.filter(
                build_variant=build_variant
            )

        if is_fatal in ("true", "false"):
            queryset = queryset.filter(
                is_fatal=is_fatal == "true"
            )

        return queryset.order_by("-created_at")