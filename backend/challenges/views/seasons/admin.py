from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from django.core.exceptions import ValidationError
from challenges.services.HeadToHeadSeason.service import (
    HeadToHeadSeasonService,
)


class HeadToHeadSeasonOpenView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, season_id):
        service = HeadToHeadSeasonService()

        try:
            season = service.open_registration(
                season_id=season_id,
                user=request.user,
            )
        except PermissionError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_403_FORBIDDEN,
            )
        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({
            "id": season.id,
            "status": season.status,
            "registration_locked": (
                season.metadata or {}
            ).get("registration_locked", False),
            "locked_player_count": (
                season.metadata or {}
            ).get("locked_player_count", 0),
        })


class HeadToHeadSeasonLockView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, season_id):
        service = HeadToHeadSeasonService()

        try:
            season = service.lock_registration(
                season_id=season_id,
                user=request.user,
            )
        except PermissionError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_403_FORBIDDEN,
            )
        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({
            "id": season.id,
            "status": season.status,
            "registration_locked": (
                season.metadata or {}
            ).get("registration_locked", False),
            "locked_player_count": (
                season.metadata or {}
            ).get("locked_player_count", 0),
        })


class HeadToHeadSeasonStartView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, season_id):
        service = HeadToHeadSeasonService()

        try:
            season = service.start_season(
                season_id=season_id,
                user=request.user,
            )
        except PermissionError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_403_FORBIDDEN,
            )
        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({
            "id": season.id,
            "status": season.status,
            "registration_locked": (
                season.metadata or {}
            ).get("registration_locked", False),
            "locked_player_count": (
                season.metadata or {}
            ).get("locked_player_count", 0),
        })


class HeadToHeadSeasonCompleteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, season_id):
        service = HeadToHeadSeasonService()

        try:
            season = service.complete_season(
                season_id=season_id,
                user=request.user,
            )
        except PermissionError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_403_FORBIDDEN,
            )
        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "id": season.id,
                "status": season.status,
            }
        )


class HeadToHeadSeasonCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, season_id):
        reason = request.data.get("reason", "").strip()

        service = HeadToHeadSeasonService()

        try:
            season = service.cancel_season(
                season_id=season_id,
                user=request.user,
                reason=reason,
            )
        except PermissionError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_403_FORBIDDEN,
            )
        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "id": season.id,
                "status": season.status,
            }
        )