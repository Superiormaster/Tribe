from django.db.models import Count, Q
from django.http import HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import filters
from django.utils.http import url_has_allowed_host_and_scheme

from rest_framework import generics, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from admin_panel.permissions import IsAdmin

from .models import Ad, AdClick
from .serializers import (
    PublicAdSerializer,
    AdminAdSerializer,
)

class PublicAdListView(generics.ListAPIView):

    serializer_class = PublicAdSerializer

    permission_classes = [AllowAny]

    def get_queryset(self):

        now = timezone.now()

        queryset = Ad.objects.filter(
            active=True
        ).filter(
            Q(start_date__isnull=True) |
            Q(start_date__lte=now)
        ).filter(
            Q(end_date__isnull=True) |
            Q(end_date__gte=now)
        )

        location = self.request.query_params.get("location")

        if location:
            queryset = queryset.filter(
                location=location
            )

        return queryset.order_by(
            "-priority",
            "-created_at"
        )

class PublicAdDetailView(generics.RetrieveAPIView):

    serializer_class = PublicAdSerializer

    permission_classes = [AllowAny]

    lookup_url_kwarg = "ad_id"

    def get_queryset(self):

        now = timezone.now()

        return Ad.objects.filter(
            active=True
        ).filter(
            Q(start_date__isnull=True) |
            Q(start_date__lte=now)
        ).filter(
            Q(end_date__isnull=True) |
            Q(end_date__gte=now)
        )

class AdClickView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, ad_id):

        now = timezone.now()

        ad = get_object_or_404(
            Ad.objects.filter(
                active=True
            ).filter(
                Q(start_date__isnull=True) |
                Q(start_date__lte=now)
            ).filter(
                Q(end_date__isnull=True) |
                Q(end_date__gte=now)
            ),
            id=ad_id
        )

        target = (ad.target_url or "").strip()

        if not target:
            return Response(
                {"error": "Advertisement has no destination."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not target.startswith(("https://", "http://")):
            target = f"https://{target}"

        if not url_has_allowed_host_and_scheme(
            target,
            allowed_hosts=set(),
            require_https=False
        ):
            return Response(
                {"error": "Invalid advertisement destination."},
                status=status.HTTP_400_BAD_REQUEST
            )

        forwarded_for = request.META.get(
            "HTTP_X_FORWARDED_FOR"
        )

        ip_address = (
            forwarded_for.split(",")[0].strip()
            if forwarded_for
            else request.META.get("REMOTE_ADDR")
        )

        user = (
            request.user
            if request.user.is_authenticated
            else None
        )

        AdClick.objects.create(
            ad=ad,
            user=user,
            ip_address=ip_address,
            user_agent=request.META.get(
                "HTTP_USER_AGENT",
                ""
            )[:500]
        )

        return HttpResponseRedirect(target)

class AdminAdViewSet(viewsets.ModelViewSet):

    serializer_class = AdminAdSerializer

    permission_classes = [IsAdmin]

    filter_backends = [filters.SearchFilter]

    search_fields = [
        "name",
        "title",
    ]

    queryset = Ad.objects.annotate(
        click_count=Count("clicks")
    ).order_by(
        "-priority",
        "-created_at"
    )

    def get_queryset(self):

        queryset = super().get_queryset()

        location = self.request.query_params.get("location")

        if location:
            queryset = queryset.filter(
                location=location
            )

        active = self.request.query_params.get("active")

        if active in ["true", "false"]:
            queryset = queryset.filter(
                active=(active == "true")
            )

        return queryset
