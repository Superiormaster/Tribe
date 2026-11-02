from django.core.management.base import BaseCommand
from django.utils import timezone

from wallets.tribe_coins.models import CoinRewardPool
from wallets.tribe_coins.reward_service import RewardPoolService


class Command(BaseCommand):
    help = "Distribute TRBC rewards from ended reward pools."

    def handle(self, *args, **options):
        now = timezone.now()

        pools = CoinRewardPool.objects.filter(
            status=CoinRewardPool.STATUS_OPEN,
            ends_at__lte=now,
        ).order_by("ends_at")

        if not pools.exists():
            self.stdout.write(
                self.style.WARNING("No ended reward pools are awaiting distribution.")
            )
            return

        distributed_count = 0
        failed_count = 0

        for pool in pools:
            self.stdout.write(
                f"Processing reward pool {pool.id}: {pool.name}"
            )

            try:
                result = RewardPoolService.distribute_pool(pool)

                # Reload to get the latest status and distributed amount.
                pool.refresh_from_db()

                if pool.status == CoinRewardPool.STATUS_DISTRIBUTED:
                    distributed_count += 1

                    self.stdout.write(
                        self.style.SUCCESS(
                            f"Pool {pool.id} distributed successfully. "
                            f"Distributed: {pool.distributed_coins} TRBC"
                        )
                    )
                else:
                    self.stdout.write(
                        self.style.WARNING(
                            f"Pool {pool.id} was not marked as distributed. "
                            f"Current status: {pool.status}"
                        )
                    )

            except Exception as exc:
                failed_count += 1

                self.stderr.write(
                    self.style.ERROR(
                        f"Failed to distribute pool {pool.id}: {exc}"
                    )
                )

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                f"Finished. Distributed: {distributed_count}; "
                f"Failed: {failed_count}."
            )
        )