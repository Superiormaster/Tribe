import secrets
import logging

from django.conf import settings
from django.core.management import call_command
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST


logger = logging.getLogger(__name__)


# =========================================================
# CRON AUTHORIZATION
# =========================================================

def _authorize_calls_cron(request):
    expected_secret = getattr(
        settings,
        "CALLS_CRON_SECRET",
        "",
    )

    provided_secret = request.headers.get(
        "X-Calls-Cron-Secret",
        "",
    )

    if not expected_secret:
        return False, JsonResponse(
            {
                "detail": "Calls cron is not configured."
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


# =========================================================
# COMMAND RUNNER
# =========================================================

def _run_command(command_name, **kwargs):
    call_command(
        command_name,
        **kwargs,
    )


# =========================================================
# EXPIRE OVERDUE CALLS
# =========================================================

@csrf_exempt
@require_POST
def calls_expiration_cron(request):
    authorized, response = _authorize_calls_cron(
        request
    )

    if not authorized:
        return response

    try:
        _run_command(
            "expire_overdue_calls",
            batch_size=100,
        )

        return JsonResponse({
            "ok": True,
            "job": "expire_overdue_calls",
        })

    except Exception as exc:
        logger.exception(
            "Calls expiration cron failed."
        )

        return JsonResponse(
            {
                "ok": False,
                "job": "expire_overdue_calls",
                "error": str(exc),
            },
            status=500,
        )