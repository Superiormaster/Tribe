import secrets

from django.conf import settings
from django.core.management import call_command
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST


# ============================================================
# CHALLENGES CRON AUTHORIZATION
# ============================================================

def _authorize_challenges_cron(request):

    expected_secret = getattr(
        settings,
        "CHALLENGES_CRON_SECRET",
        "",
    )

    provided_secret = request.headers.get(
        "X-Challenges-Cron-Secret",
        "",
    )

    if not expected_secret:
        return False, JsonResponse(
            {
                "detail": (
                    "Challenges cron is not configured."
                )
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


# ============================================================
# COMMAND EXECUTION
# ============================================================

def _run_challenges_command(
    command_name,
    **kwargs,
):

    call_command(
        command_name,
        **kwargs,
    )


# ============================================================
# GENERIC CRON EXECUTOR
# ============================================================

def _execute_challenges_cron(
    request,
    *,
    command_name,
    job_name,
    response_data=None,
    **command_options,
):

    authorized, response = (
        _authorize_challenges_cron(request)
    )

    if not authorized:
        return response

    try:

        _run_challenges_command(
            command_name,
            **command_options,
        )

        result = {
            "ok": True,
            "job": job_name,
        }

        if response_data:
            result.update(response_data)

        return JsonResponse(result)

    except Exception as exc:

        return JsonResponse(
            {
                "ok": False,
                "job": job_name,
                "error": str(exc),
            },
            status=500,
        )


# ============================================================
# 1. EXPIRE WAITING H2H MATCHES
# ============================================================

@csrf_exempt
@require_POST
def challenges_h2h_waiting_expiration_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="expire_h2h_matches",
        job_name="expire_h2h_matches",
    )


# ============================================================
# 2. H2H ROUND AND MATCH EXPIRATION
# ============================================================

@csrf_exempt
@require_POST
def challenges_h2h_expiration_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="expire_head_to_head_rounds",
        job_name="expire_head_to_head_rounds",
        limit=100,
    )


# ============================================================
# 3. EXPIRE H2H SEASON FIXTURES
# ============================================================

@csrf_exempt
@require_POST
def challenges_h2h_season_fixture_expiration_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="expire_head_to_head_season_fixtures",
        job_name="expire_head_to_head_season_fixtures",
    )


# ============================================================
# 4. COMPLETE EXPIRED H2H SEASONS
# ============================================================

@csrf_exempt
@require_POST
def challenges_h2h_season_timeout_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="process_expired_h2h_seasons",
        job_name="process_expired_h2h_seasons",
    )


# ============================================================
# 5. EXPIRE SOLO QUIZZES
# ============================================================

@csrf_exempt
@require_POST
def challenges_quiz_expiration_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="process_expired_quizzes",
        job_name="process_expired_quizzes",
        limit=100,
    )


# ============================================================
# 6. PROCESS H2H MATCH TIMEOUTS
# ============================================================

@csrf_exempt
@require_POST
def challenges_h2h_timeout_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="process_head_to_head_timeouts",
        job_name="process_head_to_head_timeouts",
        limit=100,
    )


# ============================================================
# 7. PROCESS H2H SEASON FIXTURE TIMEOUTS
# ============================================================

@csrf_exempt
@require_POST
def challenges_h2h_season_fixture_timeout_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="process_season_timeouts",
        job_name="process_season_timeouts",
        limit=100,
    )


# ============================================================
# 8. FOOTBALL CHALLENGE SYNCHRONIZATION
# ============================================================

@csrf_exempt
@require_POST
def challenges_football_sync_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="sync_football_matches",
        job_name="sync_football_matches",
    )

# ============================================================
# 9. SETTLE QUALIFIED H2H SEASON REWARDS
# ============================================================

@csrf_exempt
@require_POST
def challenges_h2h_season_rewards_cron(request):

    return _execute_challenges_cron(
        request,
        command_name="settle_qualified_h2h_season_rewards",
        job_name="settle_qualified_h2h_season_rewards",
    )