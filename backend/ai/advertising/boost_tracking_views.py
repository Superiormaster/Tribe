import logging

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ai.advertising.boost_rules.services.tracking import (
    BoostTrackingError,
    track_boost_event,
)

logger = logging.getLogger(__name__)


class TribeBoostTrackingView(APIView):
    """
    Record an authenticated Tribe Boost tracking event.

    Django remains responsible for validating reservations,
    recording events and accounting for TRBC.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        payload = request.data

        if not isinstance(payload, dict):
            return Response(
                {
                    "success": False,
                    "error": "invalid_payload",
                },
                status=400,
            )

        try:
            result = track_boost_event(
                event_id=payload.get("event_id"),
                delivery_id=payload.get("delivery_id"),
                campaign_id=payload.get("campaign_id"),
                tribe_user_id=request.user.pk,
                tribe_post_id=payload.get("tribe_post_id"),
                event_type=payload.get("event_type"),
                event_date=payload.get("event_date"),
                metadata=payload.get("metadata"),
            )

        except BoostTrackingError as exc:
            error = str(exc)

            status_code = (
                404 if error == "campaign_not_found"
                else 400
            )

            return Response(
                {
                    "success": False,
                    "error": error,
                },
                status=status_code,
            )

        except Exception:
            logger.exception(
                "Unexpected Tribe Boost tracking failure."
            )

            return Response(
                {
                    "success": False,
                    "error": "tracking_temporarily_unavailable",
                },
                status=500,
            )

        return Response(result, status=200)