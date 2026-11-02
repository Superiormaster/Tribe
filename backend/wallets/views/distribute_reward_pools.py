import secrets

from django.conf import settings
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from wallets.tribe_coins.models import CoinRewardPool
from wallets.tribe_coins.reward_service import RewardPoolService


@csrf_exempt
@require_POST
def distribute_reward_pools(request):
    expected_secret = getattr(
        settings,
        "TRIBE_REWARD_CRON_SECRET",
        "",
    )

    provided_secret = request.headers.get(
        "X-Tribe-Cron-Secret",
        "",
    )

    # Fail closed if the server secret has not been configured.
    if not expected_secret:
        return JsonResponse(
            {"detail": "Reward cron is not configured."},
            status=503,
        )

    # Reject requests without the correct secret.
    if not secrets.compare_digest(
        provided_secret,
        expected_secret,
    ):
        return JsonResponse(
            {"detail": "Unauthorized."},
            status=401,
        )

    now = timezone.now()

    pools = (
        CoinRewardPool.objects
        .filter(
            status=CoinRewardPool.STATUS_OPEN,
            ends_at__lte=now,
        )
        .order_by("ends_at")
    )

    distributed = 0
    failed = 0
    results = []

    for pool in pools:
        try:
            RewardPoolService.distribute_pool(pool)

            pool.refresh_from_db()

            if pool.status == CoinRewardPool.STATUS_DISTRIBUTED:
                distributed += 1

                results.append({
                    "pool_id": pool.id,
                    "status": "distributed",
                    "distributed_coins": str(
                        pool.distributed_coins
                    ),
                })
            else:
                failed += 1

                results.append({
                    "pool_id": pool.id,
                    "status": "not_distributed",
                    "pool_status": pool.status,
                })

        except Exception as exc:
            failed += 1

            results.append({
                "pool_id": pool.id,
                "status": "failed",
                "error": str(exc),
            })

    return JsonResponse({
        "ok": failed == 0,
        "checked_at": now.isoformat(),
        "distributed": distributed,
        "failed": failed,
        "results": results,
    })