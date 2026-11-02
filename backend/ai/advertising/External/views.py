# ai/advertising/views.py

import logging

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from datetime import date

from ai.advertising.services.combined_ads_service import (
    get_combined_ads,
)

from ai.advertising.External.selectors import (
    calculate_user_age,
    select_ads,
)
from ai.advertising.External.ad_rules.allocation import (
    nigeria_today,
)
from notifications.recommendations.interests import get_interest_map


logger = logging.getLogger(__name__)


SUPPORTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
    "challenges",
    "sports",
}


def json_error(message, status_code):
    return JsonResponse(
        {
            "success": False,
            "error": message,
            "ads": [],
        },
        status=status_code,
    )


@require_GET
def serve_ads(request):
    if not getattr(
      settings,
      "TRIBE_ADVERTISING_ENABLED",
      True,
    ):
        return JsonResponse(
          {
            "success": True,
            "publisher": "tribe",
            "placement": None,
            "count": 0,
            "ads": [],
          },
          status=200,
        )
    
    placement = (
        request.GET.get("placement") or ""
    ).strip().lower()
    
    if not placement:
        return json_error(
            "Placement is required.",
            400,
        )
    
    if placement not in SUPPORTED_PLACEMENTS:
        return json_error(
            "Unsupported advertising placement.",
            400,
        )
    
    category = (
        request.GET.get("category") or ""
    ).strip()[:100]
    
    topic = (
        request.GET.get("topic") or ""
    ).strip()[:150]
    
    try:
        limit = int(
            request.GET.get("limit", "3")
        )
    except (TypeError, ValueError):
        return json_error(
            "Limit must be a valid integer.",
            400,
        )
    
    if limit < 1:
        return json_error(
            "Limit must be at least 1.",
            400,
        )
    
    limit = min(limit, 10)
    
    user = (
        request.user
        if getattr(request, "user", None)
        and request.user.is_authenticated
        else None
    )
    
    # Always initialize these values. Anonymous visitors
    # must be able to request public sports advertisements.
    user_interests = {}
    user_country = ""
    user_age = None
    
    if user is not None:
        user_country = (
            getattr(user, "country_code", "")
            or getattr(user, "country", "")
            or ""
        )
    
        if getattr(user, "date_of_birth", None):
            user_age = calculate_user_age(
                user.date_of_birth,
                today=nigeria_today(),
            )
    
        # Sports does not require an interest profile.
        if placement in {
            "in_feed",
            "community_feed",
            "reels",
            "challenges",
        }:
            try:
                user_interests = get_interest_map(user) or {}
        
            except Exception:
                logger.exception(
                    "Could not load interests for user %s.",
                    user.pk,
                )
                user_interests = {}
    
    try:
        ads = select_ads(
            placement=placement,
            category=category or None,
            topic=topic or None,
            user_interests=user_interests,
            user_age=user_age,
            user_country=user_country,
            limit=limit,
        )
    
    except Exception:
        logger.exception(
            "Unexpected error selecting ads for placement %s.",
            placement,
        )
    
        return JsonResponse(
            {
                "success": False,
                "publisher": "tribe",
                "placement": placement,
                "ads": [],
                "error": (
                    "Advertising service is temporarily unavailable."
                ),
            },
            status=200,
        )
    
    return JsonResponse(
        {
            "success": True,
            "publisher": "tribe",
            "placement": placement,
            "category": category or None,
            "topic": topic or None,
            "count": len(ads),
            "ads": ads,
        },
        status=200,
    )

@require_GET
def serve_combined_ads(request):
    """HTTP wrapper for the combined ordinary-ad and Boost feed service."""
    if not getattr(
        settings,
        "TRIBE_ADVERTISING_ENABLED",
        True,
    ):
        return JsonResponse({
            "success": True,
            "publisher": "tribe",
            "placement": None,
            "count": 0,
            "ads": [],
        })
    
    placement = (
        request.GET.get("placement") or ""
    ).strip().lower()
    
    if placement not in {"in_feed", "community_feed", "reels"}:
        return json_error(
            "Unsupported combined advertising placement.",
            400,
        )
    
    category = (
        request.GET.get("category") or ""
    ).strip()[:100] or None
    
    topic = (
        request.GET.get("topic") or ""
    ).strip()[:150] or None
    
    try:
        limit = int(request.GET.get("limit", "3"))
    except (TypeError, ValueError, OverflowError):
        return json_error(
            "Limit must be a valid integer.",
            400,
        )
    
    if limit < 1:
        return json_error("Limit must be at least 1.", 400)
    
    limit = min(limit, 10)
    
    user = (
        request.user
        if getattr(request, "user", None)
        and request.user.is_authenticated
        else None
    )
    
    try:
        ads = get_combined_ads(
            user=user,
            placement=placement,
            category=category,
            topic=topic,
            limit=limit,
        )
    except ValueError as exc:
        return json_error(str(exc), 400)
    except Exception:
        logger.exception(
            "Combined advertising failed for placement %s.",
            placement,
        )
        return JsonResponse({
            "success": False,
            "publisher": "tribe",
            "placement": placement,
            "count": 0,
            "ads": [],
            "error": (
                "Advertising service is temporarily unavailable."
            ),
        }, status=200)
    
    return JsonResponse({
        "success": True,
        "publisher": "tribe",
        "placement": placement,
        "category": category,
        "topic": topic,
        "count": len(ads),
        "ads": ads,
    })