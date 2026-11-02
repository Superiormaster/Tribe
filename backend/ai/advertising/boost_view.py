from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from decimal import Decimal
from django.db.models import Count, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from django.db.models import Prefetch

from ai.advertising.models import (
    BoostCampaign,
    TribeBoostEvent,
    TribeBoostReach,
    TribeBoostDailyDelivery,
    TribeBoostReservation,
)
from wallets.tribe_coins.models import PostBoost

from .serializers import BoostCampaignListSerializer


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_boost_campaigns(request):
    """
    GET /api/advertising/boosts/mine/

    Return the authenticated user's Boost campaigns,
    including their original posts and delivery records.
    """

    queryset = (
        BoostCampaign.objects
        .filter(user=request.user)
        .select_related(
            "post",
            "post__user",
            "post__community",
            "post_boost",
        )
        .prefetch_related(
            "post__media_files__asset",
        )
        .order_by("-created_at")
    )

    page = request.query_params.get("page", "1")

    try:
        page = max(1, int(page))
    except (TypeError, ValueError):
        page = 1

    page_size = 10
    start = (page - 1) * page_size
    end = start + page_size

    total = queryset.count()

    campaigns = queryset[start:end]

    serializer = BoostCampaignListSerializer(
        campaigns,
        many=True,
        context={"request": request},
    )

    return Response({
        "results": serializer.data,
        "count": total,
        "next_page": (
            page + 1
            if end < total
            else None
        ),
        "previous_page": (
            page - 1
            if page > 1
            else None
        ),
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def boost_campaign_analytics(request, campaign_id):
    """
    Return analytics for a campaign owned by the
    authenticated user.

    BoostCampaign is the authoritative source for
    campaign budget and spending.
    """

    campaign = get_object_or_404(
        BoostCampaign.objects.filter(user=request.user),
        id=campaign_id,
    )

    # --------------------------------------------------
    # DAILY DELIVERY
    # --------------------------------------------------

    daily_rows = list(
        TribeBoostDailyDelivery.objects.filter(
            campaign=campaign
        )
        .order_by("delivery_date")
        .values(
            "delivery_date",
            "impressions",
            "qualified_views",
            "engagements",
            "spend_trbc",
        )
    )

    daily_totals = (
        TribeBoostDailyDelivery.objects.filter(
            campaign=campaign
        ).aggregate(
            impressions=Sum("impressions"),
            qualified_views=Sum("qualified_views"),
            engagements=Sum("engagements"),
        )
    )

    impressions = daily_totals["impressions"] or 0
    qualified_views = (
        daily_totals["qualified_views"] or 0
    )
    engagements = daily_totals["engagements"] or 0

    # --------------------------------------------------
    # UNIQUE REACH
    # --------------------------------------------------

    unique_reach = TribeBoostReach.objects.filter(
        campaign=campaign
    ).count()

    # --------------------------------------------------
    # TRACKING EVENTS
    # --------------------------------------------------

    event_rows = (
        TribeBoostEvent.objects.filter(
            campaign=campaign
        )
        .values("event_type")
        .annotate(total=Count("id"))
    )

    event_counts = {
        row["event_type"]: row["total"]
        for row in event_rows
    }

    tracking = {
        "impression_events": event_counts.get(
            "impression", 0
        ),
        "qualified_view_events": event_counts.get(
            "qualified_view", 0
        ),
        "engagement_events": event_counts.get(
            "engagement", 0
        ),
    }

    # --------------------------------------------------
    # DELIVERY RESERVATIONS
    # --------------------------------------------------

    reservation_rows = (
        TribeBoostReservation.objects.filter(
            campaign=campaign
        )
        .values("status")
        .annotate(total=Count("id"))
    )

    reservation_counts = {
        row["status"]: row["total"]
        for row in reservation_rows
    }

    reservations = {
        "reserved": reservation_counts.get(
            "reserved", 0
        ),
        "impression": reservation_counts.get(
            "impression", 0
        ),
        "expired": reservation_counts.get(
            "expired", 0
        ),
    }

    # --------------------------------------------------
    # AUTHORITATIVE BUDGET ACCOUNTING
    # --------------------------------------------------

    budget = Decimal(
        str(campaign.budget_trbc or "0")
    )

    spent = Decimal(
        str(campaign.spent_trbc or "0")
    )

    remaining = max(
        Decimal("0"),
        budget - spent,
    )

    engagement_rate = (
        round(
            (engagements / impressions) * 100,
            2,
        )
        if impressions > 0
        else 0
    )

    # --------------------------------------------------
    # RESPONSE
    # --------------------------------------------------

    return Response({
        "campaign": {
            "id": campaign.id,
            "objective": campaign.objective,
            "status": campaign.status,
            "budget_trbc": str(budget),
            "spent_trbc": str(spent),
            "remaining_budget_trbc": str(remaining),
            "currency": campaign.currency,
            "start_date": campaign.start_date,
            "end_date": campaign.end_date,
            "created_at": campaign.created_at,
        },
        "summary": {
            "impressions": impressions,
            "unique_reach": unique_reach,
            "qualified_views": qualified_views,
            "engagements": engagements,
            "engagement_rate": engagement_rate,
        },
        "daily": daily_rows,
        "tracking": tracking,
        "reservations": reservations,
    })