import secrets

from django.conf import settings
from django.core.management import call_command
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST


def _authorize_sports_cron(request):
    expected_secret = getattr(
        settings,
        "SPORTS_CRON_SECRET",
        "",
    )

    provided_secret = request.headers.get(
        "X-Sports-Cron-Secret",
        "",
    )

    if not expected_secret:
        return False, JsonResponse(
            {
                "detail": "Sports cron is not configured."
            },
            status=503,
        )

    if not provided_secret or not secrets.compare_digest(
        provided_secret,
        expected_secret,
    ):
        return False, JsonResponse(
            {
                "detail": "Unauthorized."
            },
            status=401,
        )

    return True, None


def _run_command(command_name, **kwargs):
    call_command(
        command_name,
        **kwargs,
    )


@csrf_exempt
@require_POST
def sports_today_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "sync_today_matches",
        )

        return JsonResponse({
            "ok": True,
            "job": "sync_today_matches",
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "sync_today_matches",
                "error": str(exc),
            },
            status=500,
        )


@csrf_exempt
@require_POST
def sports_upcoming_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "sync_upcoming_matches",
            days=1,
        )

        return JsonResponse({
            "ok": True,
            "job": "sync_upcoming_matches",
            "days": 1,
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "sync_upcoming_matches",
                "error": str(exc),
            },
            status=500,
        )


@csrf_exempt
@require_POST
def sports_recent_results_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "sync_recent_results",
        )

        return JsonResponse({
            "ok": True,
            "job": "sync_recent_results",
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "sync_recent_results",
                "error": str(exc),
            },
            status=500,
        )


@csrf_exempt
@require_POST
def sports_cleanup_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "cleanup_stale_live_matches",
            max_age_minutes=20,
        )

        return JsonResponse({
            "ok": True,
            "job": "cleanup_stale_live_matches",
            "max_age_minutes": 20,
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "cleanup_stale_live_matches",
                "error": str(exc),
            },
            status=500,
        )


@csrf_exempt
@require_POST
def sports_catalog_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "sync_sports_catalog",
        )

        return JsonResponse({
            "ok": True,
            "job": "sync_sports_catalog",
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "sync_sports_catalog",
                "error": str(exc),
            },
            status=500,
        )

@csrf_exempt
@require_POST
def sports_players_by_season_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:

        _run_command(
            "sync_players_by_season",
        )

        return JsonResponse(
            {
                "ok": True,
                "job": "sync_players_by_season",
            }
        )

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "sync_players_by_season",
                "error": str(exc),
            },
            status=500,
        )

@csrf_exempt
@require_POST
def sports_players_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "sync_players",
        )

        return JsonResponse({
            "ok": True,
            "job": "sync_players",
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "sync_players",
                "error": str(exc),
            },
            status=500,
        )

@csrf_exempt
@require_POST
def sports_popular_competitions_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "update_popular_competitions",
        )

        return JsonResponse({
            "ok": True,
            "job": "update_popular_competitions",
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "update_popular_competitions",
                "error": str(exc),
            },
            status=500,
        )

@csrf_exempt
@require_POST
def sports_standings_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "sync_standings",
        )

        return JsonResponse({
            "ok": True,
            "job": "sync_standings",
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "sync_standings",
                "error": str(exc),
            },
            status=500,
        )

@csrf_exempt
@require_POST
def sports_initialization_cron(request):
    authorized, response = _authorize_sports_cron(request)
    
    if not authorized:
        return response
    
    try:
        _run_command(
            "initialize_sports",
            stale_after_minutes=60,
        )
    
        return JsonResponse({
            "ok": True,
            "job": "initialize_sports",
            "stale_after_minutes": 60,
        })
    
    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "initialize_sports",
                "error": str(exc),
            },
            status=500,
        )

@csrf_exempt
@require_POST
def sports_historical_match_details_cron(request):
    authorized, response = _authorize_sports_cron(request)

    if not authorized:
        return response

    try:
        _run_command(
            "sync_historical_match_details",
            stale_after_minutes=30,
        )

        return JsonResponse({
            "ok": True,
            "job": "sync_historical_match_details",
            "stale_after_minutes": 30,
        })

    except Exception as exc:
        return JsonResponse(
            {
                "ok": False,
                "job": "sync_historical_match_details",
                "error": str(exc),
            },
            status=500,
        )