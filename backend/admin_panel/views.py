from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from notifications.createNotification import create_notification
from users.models import SavedLoginDevice
from .permissions import IsAdmin, IsSuperAdmin
from django.shortcuts import get_object_or_404
from django.db.models import Q
from itertools import chain
from rest_framework.pagination import PageNumberPagination
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from rest_framework.permissions import AllowAny, IsAuthenticated
from wallets.premium.models import PremiumPlan
from rest_framework import generics, status
from users.serializers import ProfileSerializer
from datetime import timedelta

from django.utils import timezone
from sports.models import SportsProviderUsage
import uuid
from hashlib import sha256
from communities.models import TribeRequest, Tribe, Community, CommunityMembership
from communities.serializers import TribeSerializer, CommunitySerializer
from .serializers import (
    AdminTribeRequestSerializer,
    RejectTribeRequestSerializer,
    CreateTribeSerializer,
    ReportSerializer,
    UserSerializer,
    ProblemReportSerializer,
    FeedbackSerializer,
    ContactMessageSerializer,
    SupportRequestSerializer,
    AdminPremiumPlanSerializer,
)

from wallets.models import Payout, PayoutAttempt
from .models import ContactReply
from feedback.models import Feedback, SupportRequest, Report, ProblemReport, ContactMessage
from users.email_service import (
    send_contact_reply_email
)
import logging
from io import StringIO
from django.core.management import call_command, CommandError

logger = logging.getLogger(__name__)

class AdminReportPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100

class AdminUserPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100

User = get_user_model()


def get_client_ip(request):
    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")

    if x_forwarded_for:
        ip = x_forwarded_for.split(",")[0].strip()
    else:
        ip = request.META.get("REMOTE_ADDR")
    return ip

def create_session(user, request, refresh_token):
    fingerprint = request.headers.get("X-Device-Fingerprint")
    device_id = request.META.get("HTTP_USER_AGENT", "") + str(request.META.get("REMOTE_ADDR"))

    session, _ = SavedLoginDevice.objects.update_or_create(
        user=user,
        device_id=device_id,  # ✅ THIS is your lookup
        defaults={
            "session_id": str(uuid.uuid4()),
            "refresh_token_hash": sha256(refresh_token.encode()).hexdigest(),
            "device_fingerprint": fingerprint,
            "ip_address": get_client_ip(request),
            "device_name": request.META.get("HTTP_USER_AGENT", "")[:120],
            "is_active": True,
            "last_used": timezone.now(),
        }
    )

    return session

def issue_tokens(user, response=None):
    refresh = RefreshToken.for_user(user)

    access_token = str(refresh.access_token)
    refresh_token = str(refresh)

    return {
        "access": access_token,
         "refresh": refresh_token,
        "user": {
            "id": user.id,
            "email": user.email,
            "username": user.username,
            "onboarding_step": user.onboarding_step,
        }
    }

@api_view(['POST'])
@permission_classes([AllowAny])
def admin_login(request):
    email = request.data.get('email')
    password = request.data.get('password')

    user = authenticate(
        request,
        email=email,
        password=password
    )

    if not user:
        return Response(
            {"detail": "Invalid credentials"},
            status=401
        )

    if user.role not in [
        'admin',
        'superadmin'
    ]:
        return Response(
            {"detail": "You are not an admin"},
            status=403
        )

    data = issue_tokens(user)

    # create session exactly like normal login
    create_session(
        user,
        request,
        data["refresh"]
    )

    data["user"] = ProfileSerializer(user).data

    return Response(data)

@api_view(["GET"])
@permission_classes([IsAdmin])
def get_users(request):
    search = request.GET.get("search", "").strip()
    role = request.GET.get("role")
    status = request.GET.get("status")

    queryset = User.objects.all().order_by("-date_joined")

    if search:
        queryset = queryset.filter(
            Q(username__icontains=search)
            | Q(email__icontains=search)
            | Q(first_name__icontains=search)
            | Q(last_name__icontains=search)
        )

    if role:
        queryset = queryset.filter(role=role)

    if status == "active":
        queryset = queryset.filter(is_active=True)

    elif status == "banned":
        queryset = queryset.filter(is_active=False)

    paginator = AdminUserPagination()

    page = paginator.paginate_queryset(
        queryset,
        request
    )

    serializer = UserSerializer(
        page,
        many=True
    )

    return paginator.get_paginated_response(
        serializer.data
    )


@api_view(['POST'])
@permission_classes([IsAdmin])
def ban_user(request):
    user_id = request.data.get('user_id')
    user = User.objects.get(id=user_id)
    user.is_active = False
    user.save()
    return Response({"message": "User banned"})


@api_view(['POST'])
@permission_classes([IsAdmin])
def unban_user(request):
    user_id = request.data.get('user_id')
    user = User.objects.get(id=user_id)
    user.is_active = True
    user.save()
    return Response({"message": "User unbanned"})


@api_view(['GET'])
@permission_classes([IsAdmin])
def get_user_detail(request, user_id):
    user = User.objects.get(id=user_id)
    return Response(UserSerializer(user).data)

@api_view(["GET"])
@permission_classes([IsAdmin])
def get_reports(request):

    search = request.GET.get("search", "").strip()
    status = request.GET.get("status", "")
    report_type = request.GET.get("type", "")

    content_reports = Report.objects.select_related(
        "reporter",
        "target_user",
        "target_post",
        "target_comment",
        "target_message",
        "target_community",
    )

    problem_reports = ProblemReport.objects.select_related(
        "user"
    )

    if search:
        content_reports = content_reports.filter(
            Q(reporter__username__icontains=search)
            | Q(reporter__email__icontains=search)
            | Q(reason__icontains=search)
            | Q(details__icontains=search)
        )

        problem_reports = problem_reports.filter(
            Q(user__username__icontains=search)
            | Q(user__email__icontains=search)
            | Q(message__icontains=search)
            | Q(report_type__icontains=search)
        )

    if status:
        content_reports = content_reports.filter(
            status=status
        )

        problem_reports = problem_reports.filter(
            status=status
        )

    if report_type:
        content_reports = content_reports.filter(
            report_type=report_type
        )

        problem_reports = problem_reports.filter(
            report_type=report_type
        )

    merged = sorted(
        chain(
            content_reports,
            problem_reports,
        ),
        key=lambda x: x.created_at,
        reverse=True,
    )

    paginator = AdminReportPagination()

    page = paginator.paginate_queryset(
        merged,
        request,
    )

    results = []

    for obj in page:

        if isinstance(obj, Report):
            results.append(
                ReportSerializer(obj).data
            )
        else:
            results.append(
                ProblemReportSerializer(obj).data
            )

    return paginator.get_paginated_response(
        results
    )

@api_view(["GET"])
@permission_classes([IsAdmin])
def report_detail(request, category, report_id):
  
    if category == "problem":
        problem = ProblemReport.objects.select_related("user").filter(id=report_id).first()

        if problem:
            return Response(
                ProblemReportSerializer(problem).data
            )

    report = Report.objects.select_related(
        "reporter",
        "target_user",
        "target_post",
        "target_repost",
        "target_comment",
        "target_message",
        "target_community",
    ).filter(id=report_id).first()

    if report:
        return Response(
            ReportSerializer(report).data
        )

    return Response(
        {
            "detail": "Not found."
        },
        status=404,
    )

@api_view(['POST'])
@permission_classes([IsAdmin])
def resolve_report(request):
    report_id = request.data.get('report_id')
    report = Report.objects.get(id=report_id)
    report.status = 'resolved'
    report.save()
    return Response({"message": "Report resolved"})

@api_view(["GET"])
@permission_classes([IsAdmin])
def sports_api_usage(request):
    """
    Return daily API-Football quota usage for the admin panel.

    Example:
        GET /api/admin/sports-api-usage/?days=3
    """

    provider = "api-football"

    # Allow administrators to select 3–30 days.
    try:
        days = int(request.query_params.get("days", 3))
    except (TypeError, ValueError):
        return Response(
            {"detail": "The days parameter must be an integer."},
            status=400,
        )

    if not 3 <= days <= 30:
        return Response(
            {"detail": "Days must be between 3 and 30."},
            status=400,
        )

    today = timezone.localdate()
    start_date = today - timedelta(days=days - 1)

    usage_records = {
        record.date: record
        for record in SportsProviderUsage.objects.filter(
            provider=provider,
            date__gte=start_date,
            date__lte=today,
        ).order_by("date")
    }

    history = []

    for offset in range(days):
        usage_date = start_date + timedelta(days=offset)
        record = usage_records.get(usage_date)

        if record is None:
            history.append({
                "date": usage_date.isoformat(),
                "provider_limit": None,
                "provider_remaining": None,
                "provider_used_estimate": None,
                "provider_usage_percent": None,
                "internal_limit": None,
                "internal_requests_reserved": 0,
                "internal_remaining": None,
                "last_request_at": None,
            })
            continue

        provider_limit = record.provider_limit
        provider_remaining = record.last_remaining

        provider_used_estimate = None
        provider_usage_percent = None

        if (
            provider_limit is not None
            and provider_remaining is not None
        ):
            provider_used_estimate = max(
                provider_limit - provider_remaining,
                0,
            )

            if provider_limit > 0:
                provider_usage_percent = round(
                    provider_used_estimate
                    / provider_limit
                    * 100,
                    2,
                )

        history.append({
            "date": usage_date.isoformat(),
            "provider_limit": provider_limit,
            "provider_remaining": provider_remaining,
            "provider_used_estimate": provider_used_estimate,
            "provider_usage_percent": provider_usage_percent,
            "internal_limit": record.internal_limit,
            "internal_requests_reserved": record.request_count,
            "internal_remaining": record.remaining_internal,
            "last_request_at": (
                record.last_request_at.isoformat()
                if record.last_request_at
                else None
            ),
        })

    today_usage = usage_records.get(today)

    today_data = next(
        (
            item
            for item in history
            if item["date"] == today.isoformat()
        ),
        None,
    )

    return Response({
        "provider": provider,
        "period_days": days,
        "today": today_data,
        "history": history,
    })


@api_view(['DELETE'])
@permission_classes([IsAdmin])
def delete_report(request, report_id):
    report = Report.objects.get(id=report_id)
    report.delete()
    return Response({"message": "Report deleted"})

@api_view(["GET"])
@permission_classes([IsAdmin])
def feedback_list(request):
    search = request.GET.get("search", "").strip()
    resolved = request.GET.get("resolved", "")

    feedback = Feedback.objects.select_related(
        "user"
    ).order_by("-created_at")

    if search:
        feedback = feedback.filter(
            Q(user__username__icontains=search)
            | Q(user__email__icontains=search)
            | Q(message__icontains=search)
            | Q(rating__icontains=search)
        )

    if resolved != "":
        feedback = feedback.filter(
            resolved=resolved.lower() == "true"
        )

    paginator = AdminReportPagination()

    page = paginator.paginate_queryset(
        feedback,
        request
    )

    serializer = FeedbackSerializer(
        page,
        many=True
    )

    return paginator.get_paginated_response(
        serializer.data
    )

@api_view(["GET"])
@permission_classes([IsAdmin])
def feedback_detail(request, feedback_id):
    feedback = Feedback.objects.select_related(
        "user"
    ).filter(
        id=feedback_id
    ).first()

    if not feedback:
        return Response(
            {"detail": "Not found."},
            status=404
        )

    return Response(
      FeedbackSerializer(feedback).data
    )

@api_view(["GET"])
@permission_classes([IsAdmin])
def dashboard_stats(request):
    reports_count = Report.objects.count()
    problem_reports_count = ProblemReport.objects.count()

    return Response({
        "users": User.objects.count(),
        "reports": reports_count + problem_reports_count,
        "feedback": Feedback.objects.count(),
        "tribes": Tribe.objects.count(),
        "banned_users": User.objects.filter(
            is_active=False
        ).count(),
    })

@api_view(['GET'])
@permission_classes([IsAdmin])
def admin_me(request):
    serializer = ProfileSerializer(request.user)
    return Response(serializer.data)

@api_view(["POST"])
@permission_classes([IsSuperAdmin])
def create_admin(request):

    serializer = CreateAdminSerializer(
        data=request.data
    )

    serializer.is_valid(raise_exception=True)

    user = serializer.save()

    return Response(
        {"message": "Admin created successfully"}
    )

@api_view(["GET"])
@permission_classes([IsAdmin])
def list_tribe_requests(request):
    search = request.GET.get("search", "").strip()
    status_filter = request.GET.get("status", "all")

    queryset = TribeRequest.objects.select_related(
        "creator",
        "reviewed_by",
    )

    if status_filter != "all":
        queryset = queryset.filter(status=status_filter)

    if search:
        queryset = queryset.filter(
            Q(name__icontains=search)
            | Q(creator__username__icontains=search)
            | Q(creator__email__icontains=search)
        )

    queryset = queryset.order_by(
        "status",
        "-created_at",
    )

    paginator = PageNumberPagination()
    paginator.page_size = 20

    page = paginator.paginate_queryset(
        queryset,
        request,
    )

    serializer = AdminTribeRequestSerializer(
        page,
        many=True,
    )

    return paginator.get_paginated_response(
        serializer.data
    )

@api_view(["GET"])
@permission_classes([IsAdmin])
def tribe_request_detail(request, pk):

    try:
        obj = TribeRequest.objects.select_related(
            "creator",
            "reviewed_by"
        ).get(id=pk)
    except TribeRequest.DoesNotExist:
        return Response({"detail": "Not found"}, status=404)

    serializer = AdminTribeRequestSerializer(obj)

    return Response(serializer.data)

@api_view(["DELETE"])
@permission_classes([IsAdmin])
def delete_tribe_request(request, pk):

    try:
        tribe_request = TribeRequest.objects.select_related(
            "tribe"
        ).get(id=pk)

    except TribeRequest.DoesNotExist:
        return Response(
            {"detail": "Not found."},
            status=404,
        )

    if (
        tribe_request.status == "approved"
        and hasattr(tribe_request, "tribe")
    ):
        tribe_request.tribe.delete()

    tribe_request.delete()

    return Response(
        {
            "detail":
            "Deleted successfully."
        }
    )

@api_view(["POST"])
@permission_classes([IsAdmin])
def reject_tribe_request(request):

    serializer = RejectTribeRequestSerializer(
        data=request.data
    )

    serializer.is_valid(raise_exception=True)

    tribe_request = TribeRequest.objects.filter(
        id=serializer.validated_data["request_id"]
    ).first()

    if not tribe_request:
        return Response(
            {"detail": "Request not found."},
            status=404,
        )

    if tribe_request.status != "pending":
        return Response(
            {
                "detail":
                "This request has already been reviewed."
            },
            status=400,
        )

    tribe_request.status = "rejected"
    tribe_request.reviewed_by = request.user
    tribe_request.reviewed_at = timezone.now()

    tribe_request.rejection_reason = serializer.validated_data[
        "reason"
    ]

    tribe_request.save()

    create_notification(
        type="tribe_request_rejected",
        recipient=tribe_request.creator,
        actors=[request.user],
        tribe_request=tribe_request,
    )

    return Response(
        {
            "detail":
            "Tribe request rejected."
        }
    )


@api_view(["POST"])
@permission_classes([IsAdmin])
def create_tribe_from_request(request):

    serializer = CreateTribeSerializer(
        data=request.data
    )

    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data

    tribe_request = TribeRequest.objects.filter(
        id=data["request_id"]
    ).select_related("creator").first()

    if not tribe_request:
        return Response(
            {"detail": "Request not found."},
            status=404,
        )

    if tribe_request.status != "pending":
        return Response(
            {
                "detail":
                "This request has already been reviewed."
            },
            status=400,
        )

    if Tribe.objects.filter(
        name=data["name"]
    ).exists():
        return Response(
            {
                "detail":
                "A tribe with this name already exists."
            },
            status=400,
        )

    tribe = Tribe.objects.create(
        name=data["name"],
        description=data["description"],
        allow_reels=data["allow_reels"],
    )

    tribe_request.status = "approved"
    tribe_request.reviewed_by = request.user
    tribe_request.reviewed_at = timezone.now()
    tribe_request.save()

    create_notification(
        type="tribe_request_approved",
        recipient=tribe_request.creator,
        actors=[request.user],
        tribe_request=tribe_request,
    )

    return Response({
        "detail": "Tribe created successfully.",
        "tribe": {
            "id": tribe.id,
            "name": tribe.name,
        }
    })

@api_view(["GET"])
@permission_classes([IsAdmin])
def admin_tribes(request):
    search = request.GET.get("search", "").strip()

    queryset = Tribe.objects.all().order_by("name")

    if search:
        queryset = queryset.filter(
            Q(name__icontains=search) |
            Q(description__icontains=search)
        )

    paginator = PageNumberPagination()
    paginator.page_size = 20

    page = paginator.paginate_queryset(
        queryset,
        request
    )

    results = []

    for tribe in page:
        results.append({
            "id": tribe.id,
            "name": tribe.name,
            "description": tribe.description,
            "allow_reels": tribe.allow_reels,
            "community_count": Community.objects.filter(
                tribe=tribe
            ).count(),
            "created_at": tribe.created_at,
        })

    return paginator.get_paginated_response(results)

@api_view(["POST"])
@permission_classes([IsAdmin])
def create_tribe(request):

    name = request.data.get("name")
    description = request.data.get("description")
    allow_reels = request.data.get(
        "allow_reels",
        False,
    )

    if not name:
        return Response(
            {
                "detail": "Name is required."
            },
            status=400,
        )

    if Tribe.objects.filter(
        name__iexact=name
    ).exists():
        return Response(
            {
                "detail":
                "A tribe with this name already exists."
            },
            status=400,
        )

    tribe = Tribe.objects.create(
        name=name,
        description=description,
        allow_reels=allow_reels,
    )

    return Response({
        "id": tribe.id,
        "name": tribe.name,
    })

@api_view(["GET"])
@permission_classes([IsAdmin])
def admin_tribe_detail(request, tribe_id):

    tribe = get_object_or_404(
        Tribe.objects.prefetch_related(
            "communities"
        ),
        id=tribe_id,
    )

    communities = Community.objects.filter(
        tribe=tribe
    ).order_by("name")

    communities = []

    for community in tribe.communities.all():
    
        communities.append({
            "id": community.id,
            "name": community.name,
            "members": CommunityMembership.objects.filter(
                community=community
            ).count(),
        })

    return Response({
        "id": tribe.id,
        "name": tribe.name,
        "description": tribe.description,
        "allow_reels": tribe.allow_reels,
        "created_at": tribe.created_at,
        "communities": communities,
    })

@api_view(["PATCH"])
@permission_classes([IsAdmin])
def update_tribe(request, tribe_id):

    tribe = get_object_or_404(
        Tribe,
        id=tribe_id,
    )

    tribe.name = request.data.get(
        "name",
        tribe.name,
    )

    tribe.description = request.data.get(
        "description",
        tribe.description,
    )

    tribe.allow_reels = request.data.get(
        "allow_reels",
        tribe.allow_reels,
    )

    tribe.save()

    return Response({
        "detail":
        "Tribe updated successfully."
    })

@api_view(["DELETE"])
@permission_classes([IsSuperAdmin])
def delete_tribe(request, tribe_id):

    tribe = get_object_or_404(
        Tribe,
        id=tribe_id,
    )

    tribe.delete()

    return Response({
        "detail":
        "Tribe deleted successfully."
    })

@api_view(["POST"])
@permission_classes([IsAdmin])
def create_community(request):

    tribe_id = request.data.get("tribe")

    if not tribe_id:
        return Response(
            {
                "detail": "Tribe is required."
            },
            status=400,
        )

    tribe = get_object_or_404(
        Tribe,
        id=tribe_id,
    )

    if Community.objects.filter(
        tribe=tribe,
        name=request.data.get("name", "").strip(),
    ).exists():
        return Response(
            {
                "detail":
                "A community with this name already exists in this tribe."
            },
            status=400,
        )

    serializer = CommunitySerializer(
        data=request.data
    )

    serializer.is_valid(
        raise_exception=True
    )

    community = serializer.save(
        owner=request.user,
        tribe=tribe,
    )

    CommunityMembership.objects.create(
        community=community,
        user=request.user,
        role="owner",
    )

    return Response(
        {
            "detail":
            "Community created successfully.",
            "community": {
                "id": community.id,
                "name": community.name,
                "tribe": tribe.id,
            },
        },
        status=201,
    )

@api_view(["GET"])
@permission_classes([IsAdmin])
def support_requests(request):

    search = request.GET.get("search", "").strip()
    status = request.GET.get("status")
    category = request.GET.get("category")

    queryset = SupportRequest.objects.select_related(
        "user"
    ).order_by("-created_at")

    if search:
        queryset = queryset.filter(
            Q(subject__icontains=search) |
            Q(message__icontains=search) |
            Q(user__username__icontains=search) |
            Q(user__email__icontains=search)
        )

    if status:
        queryset = queryset.filter(status=status)

    if category:
        queryset = queryset.filter(category=category)

    paginator = AdminReportPagination()

    page = paginator.paginate_queryset(
        queryset,
        request,
    )

    serializer = SupportRequestSerializer(
        page,
        many=True,
    )

    return paginator.get_paginated_response(
        serializer.data
    )

@api_view(["GET"])
@permission_classes([IsAdmin])
def support_request_detail(request, support_id):

    support = get_object_or_404(
        SupportRequest.objects.select_related("user"),
        id=support_id,
    )

    serializer = SupportRequestSerializer(support)

    return Response(serializer.data)

@api_view(["POST"])
@permission_classes([IsAdmin])
def resolve_support_request(request):

    support_id = request.data.get("support_id")
    note = request.data.get("note", "")

    support = get_object_or_404(
        SupportRequest,
        id=support_id,
    )

    support.status = "resolved"
    support.admin_note = note
    support.resolved_at = timezone.now()
    support.save()

    return Response({
        "detail": "Support request resolved."
    })

@api_view(["POST"])
@permission_classes([IsAdmin])
def reject_support_request(request):

    support_id = request.data.get("support_id")
    note = request.data.get("note", "")

    support = get_object_or_404(
        SupportRequest,
        id=support_id,
    )

    support.status = "rejected"
    support.admin_note = note
    support.save()

    return Response({
        "detail": "Support request rejected."
    })

@api_view(["POST"])
@permission_classes([IsAdmin])
def review_support_request(request):

    support = get_object_or_404(
        SupportRequest,
        id=request.data.get("support_id"),
    )

    support.status = "in_review"
    support.save()

    return Response({
        "detail": "Marked as in review."
    })

@api_view(["POST"])
@permission_classes([IsAdmin])
def close_support_request(request):

    support = get_object_or_404(
        SupportRequest,
        id=request.data.get("support_id"),
    )

    support.status = "closed"
    support.save()

    return Response({
        "detail": "Request closed."
    })

@api_view(["DELETE"])
@permission_classes([IsAdmin])
def delete_support_request(request, support_id):

    support = get_object_or_404(
        SupportRequest,
        id=support_id,
    )

    support.delete()

    return Response({
        "detail": "Deleted successfully."
    })

@api_view(["PATCH"])
@permission_classes([IsAdmin])
def update_support_request(request, support_id):

    support = get_object_or_404(
        SupportRequest,
        id=support_id,
    )

    status = request.data.get("status")

    if status in dict(
        SupportRequest.STATUS_CHOICES
    ):
        support.status = status

        if status == "resolved":
            support.resolved_at = timezone.now()

    if "admin_note" in request.data:
        support.admin_note = request.data.get(
            "admin_note",
            "",
        )

    support.save()

    return Response({
        "detail":
        "Support request updated successfully."
    })

@api_view(["GET"])
@permission_classes([IsAdmin])
def contact_messages(request):

    search = request.GET.get(
        "search",
        ""
    ).strip()

    status = request.GET.get(
        "status",
        ""
    )


    queryset = ContactMessage.objects.all()


    if search:
        queryset = queryset.filter(
            Q(name__icontains=search)
            | Q(email__icontains=search)
            | Q(subject__icontains=search)
            | Q(message__icontains=search)
        )


    if status:
        queryset = queryset.filter(
            status=status
        )


    paginator = AdminReportPagination()

    page = paginator.paginate_queryset(
        queryset,
        request
    )


    serializer = ContactMessageSerializer(
        page,
        many=True
    )


    return paginator.get_paginated_response(
        serializer.data
    )

@api_view(["GET"])
@permission_classes([IsAdmin])
def contact_message_detail(request, message_id):

    message = ContactMessage.objects.filter(
        id=message_id
    ).first()


    if not message:
        return Response(
            {
                "detail":"Not found."
            },
            status=404
        )


    serializer = ContactMessageSerializer(
        message
    )


    return Response(
        serializer.data
    )

@api_view(["PATCH"])
@permission_classes([IsAdmin])
def update_contact_message(request, message_id):

    message = ContactMessage.objects.filter(
        id=message_id
    ).first()


    if not message:
        return Response(
            {
                "detail": "Contact message not found."
            },
            status=404
        )


    if "status" in request.data:

        valid_status = [
            "new",
            "read",
            "replied",
            "closed",
        ]


        if request.data["status"] not in valid_status:
            return Response(
                {
                    "detail":
                    "Invalid status."
                },
                status=400
            )


        message.status = request.data["status"]


    if "admin_note" in request.data:

        message.admin_note = request.data["admin_note"]


    message.save()


    serializer = ContactMessageSerializer(
        message
    )


    return Response(
        serializer.data
    )

@api_view(["POST"])
@permission_classes([IsAdmin])
def reply_contact_message(request, message_id):

    contact = get_object_or_404(
        ContactMessage,
        id=message_id,
    )

    reply_text = request.data.get("message")

    if not reply_text:
        return Response(
            {
                "detail": "Reply message is required."
            },
            status=400,
        )

    try:

        send_contact_reply_email(
            email=contact.email,
            name=contact.name,
            subject=contact.subject,
            reply_message=reply_text,
        )

    except Exception:

        return Response(
            {
                "detail": "Failed to send email. Please try again."
            },
            status=500,
        )

    reply = ContactReply.objects.create(
        contact=contact,
        message=reply_text,
        sent_by=request.user,
    )

    contact.status = "replied"
    contact.save()

    return Response(
        {
            "message": "Reply sent successfully.",
            "reply": ContactReplySerializer(reply).data,
        }
    )

class AdminPremiumPlanListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/admin/premium/plans/
    POST /api/admin/premium/plans/
    """
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AdminPremiumPlanSerializer
    queryset = PremiumPlan.objects.all().order_by("-id")


class AdminPremiumPlanDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/admin/premium/plans/<pk>/
    PATCH  /api/admin/premium/plans/<pk>/
    PUT    /api/admin/premium/plans/<pk>/
    DELETE /api/admin/premium/plans/<pk>/
    """
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AdminPremiumPlanSerializer
    queryset = PremiumPlan.objects.all()

@api_view(["POST"])
@permission_classes([IsSuperAdmin])
def admin_retry_failed_payouts(request):

    payout_ids = request.data.get("payout_ids")

    if not isinstance(payout_ids, list) or not payout_ids:
        return Response(
            {"detail": "Select at least one payout."},
            status=400,
        )

    try:
        payout_ids = list(dict.fromkeys(
            int(value) for value in payout_ids
        ))

        if any(value <= 0 for value in payout_ids):
            raise ValueError

    except (TypeError, ValueError):
        return Response(
            {"detail": "Invalid payout IDs."},
            status=400,
        )

    if len(payout_ids) > 10:
        return Response(
            {"detail": "Maximum 10 payouts per retry request."},
            status=400,
        )

    if request.data.get("confirm_failed") is not True:
        return Response(
            {"detail": "Explicit retry confirmation is required."},
            status=400,
        )

    results = []

    for payout_id in payout_ids:
        output = StringIO()

        try:
            call_command(
                "retry_failed_flutterwave_payout",
                payout_id,
                confirm_failed=True,
                stdout=output,
            )

            results.append({
                "payout_id": payout_id,
                "success": True,
                "output": output.getvalue(),
                "message": "Retry request submitted. Reconciliation is required.",
            })

        except CommandError as exc:
            results.append({
                "payout_id": payout_id,
                "success": False,
                "output": output.getvalue(),
                "message": str(exc),
            })

        except Exception:
            logger.exception(
                "Failed payout retry error. Admin=%s Payout=%s",
                request.user.id,
                payout_id,
            )

            results.append({
                "payout_id": payout_id,
                "success": False,
                "output": output.getvalue(),
                "message": "Unexpected error. Check server logs.",
            })

    successful = sum(
        1 for item in results if item["success"]
    )

    return Response({
        "ok": True,
        "total": len(results),
        "successful": successful,
        "failed": len(results) - successful,
        "results": results,
    })

@api_view(["POST"])
@permission_classes([IsSuperAdmin])
def admin_retry_rejected_payout(request):
    payout_ids = request.data.get("payout_ids")
    evidence = request.data.get("evidence", "").strip()

    if not isinstance(payout_ids, list) or not payout_ids:
        return Response(
            {"detail": "Provide one or more payout IDs."},
            status=400,
        )

    try:
        payout_ids = list(dict.fromkeys(
            int(payout_id) for payout_id in payout_ids
        ))
    except (TypeError, ValueError):
        return Response(
            {"detail": "All payout IDs must be integers."},
            status=400,
        )

    if len(payout_ids) > 10:
        return Response(
            {"detail": "Maximum 10 payouts per request."},
            status=400,
        )

    if not isinstance(evidence, str) or len(evidence) < 20:
        return Response(
            {"detail": "Evidence must contain at least 20 characters."},
            status=400,
        )

    if request.data.get("confirm_provider_rejected") is not True:
        return Response(
            {"detail": "Provider rejection confirmation is required."},
            status=400,
        )

    output = StringIO()

    try:
        call_command(
            "retry_rejected_flutterwave_payout",
            *payout_ids,
            confirm_provider_rejected=True,
            evidence=evidence,
            stdout=output,
        )

        return Response({
            "ok": True,
            "job": "retry_rejected_flutterwave_payout",
            "output": output.getvalue(),
        })

    except Exception:
        logger.exception(
            "Rejected payout recovery requested by admin %s",
            request.user.id,
        )

        return Response(
            {
                "ok": False,
                "detail": "Recovery command failed.",
                "output": output.getvalue(),
            },
            status=400,
        )

class AdminFailedPayoutPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100

@api_view(["GET"])
@permission_classes([IsSuperAdmin])
def admin_failed_payouts(request):
    search = request.query_params.get("search", "").strip()

    queryset = (
        Payout.objects
        .select_related(
            "withdrawal",
            "wallet",
            "attempt",
        )
        .filter(
            Q(
                attempt__status="failed",
                attempt__provider_transfer_id__gt="",
            )
            | Q(attempt__status="unknown"),
            status__in=["pending", "processing"],
        )
        .order_by("-updated_at")
    )

    if search:
        queryset = queryset.filter(
            Q(id__icontains=search)
            | Q(withdrawal__reference__icontains=search)
            | Q(provider_reference__icontains=search)
            | Q(attempt__reference__icontains=search)
            | Q(attempt__provider_transfer_id__icontains=search)
            | Q(attempt__failure_reason__icontains=search)
        )

    paginator = AdminFailedPayoutPagination()

    page = paginator.paginate_queryset(
        queryset,
        request,
    )

    results = []

    for payout in page:
        attempt = payout.attempt
        withdrawal = payout.withdrawal

        results.append({
            "id": payout.id,
            "withdrawal_id": withdrawal.id,
            "withdrawal_reference": withdrawal.reference,

            "amount": str(
                payout.quoted_amount or payout.source_amount or "0"
            ),

            "currency": (
                payout.quoted_currency
                or payout.source_currency
            ),

            "payout_currency": withdrawal.payout_currency,

            "payout_status": payout.status,
            "attempt_status": attempt.status,

            "provider": payout.provider,
            "provider_reference": payout.provider_reference,

            "transfer_id": attempt.provider_transfer_id,
            "attempt_reference": attempt.reference,

            "failure_reason": attempt.failure_reason,
            "payout_failure_reason": payout.failure_reason,

            "created_at": payout.created_at,
            "updated_at": payout.updated_at,

            "retry_eligible": attempt.status == "failed",
            "recovery_type": (
                "retry_failed"
                if attempt.status == "failed"
                else "retry_rejected"
            ),
        })

    return paginator.get_paginated_response(results)
