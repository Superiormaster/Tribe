import secrets

from django.conf import settings
from django.core.management import call_command
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST


# ============================================================
# WALLETS CRON AUTHORIZATION
# ============================================================

def _authorize_wallets_cron(request):
    expected_secret = getattr(
        settings,
        "WALLETS_CRON_SECRET",
        "",
    )

    provided_secret = request.headers.get(
        "X-Wallets-Cron-Secret",
        "",
    )

    if not expected_secret:
        return False, JsonResponse(
            {"detail": "Wallets cron is not configured."},
            status=503,
        )

    if not provided_secret or not secrets.compare_digest(
        provided_secret,
        expected_secret,
    ):
        return False, JsonResponse(
            {"detail": "Unauthorized."},
            status=401,
        )

    return True, None


# ============================================================
# GENERIC COMMAND EXECUTOR
# ============================================================

def _run_wallets_command(
    request,
    *,
    command_name,
    job_name,
    response_data=None,
    **command_options,
):
    authorized, response = _authorize_wallets_cron(request)

    if not authorized:
        return response

    try:
        call_command(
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

    except Exception:
        return JsonResponse(
            {
                "ok": False,
                "job": job_name,
                "error": "Command execution failed. Check application logs.",
            },
            status=500,
        )


# ============================================================
# 1. TRIBE REWARD POOL DISTRIBUTION
# ============================================================

@csrf_exempt
@require_POST
def wallets_reward_pool_distribution_cron(request):
    return _run_wallets_command(
        request,
        command_name="distribute_reward_pools",
        job_name="distribute_reward_pools",
    )


# ============================================================
# 2. CREATOR MONETIZATION ACTIVATION
# ============================================================

@csrf_exempt
@require_POST
def wallets_monetization_activation_cron(request):
    return _run_wallets_command(
        request,
        command_name="process_monetization",
        job_name="process_monetization",
    )


# ============================================================
# 3. APPROVED WITHDRAWAL PAYOUT PROCESSING
# ============================================================

@csrf_exempt
@require_POST
def wallets_payout_processing_cron(request):
    return _run_wallets_command(
        request,
        command_name="process_payouts",
        job_name="process_payouts",
        limit=50,
    )


# ============================================================
# 4. AUTOMATIC WITHDRAWAL EXPIRY
# ============================================================

@csrf_exempt
@require_POST
def wallets_withdrawal_expiry_cron(request):
    return _run_wallets_command(
        request,
        command_name="expire_stale_withdrawals",
        job_name="expire_stale_withdrawals",
        limit=500,
    )


# ============================================================
# 5. FLUTTERWAVE PAYOUT RECONCILIATION
# ============================================================

@csrf_exempt
@require_POST
def wallets_payout_reconciliation_cron(request):
    return _run_wallets_command(
        request,
        command_name="reconcile_flutterwave_payout",
        job_name="reconcile_flutterwave_payout",
        limit=50,
    )