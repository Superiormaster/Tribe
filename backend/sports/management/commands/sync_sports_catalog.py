from django.conf import settings
from django.core.management.base import (
    BaseCommand,
    CommandError,
)

from sports.services.cache import SportsCache
from sports.services.sync_checkpoints import (
    SportsSyncCheckpointService,
)


class Command(BaseCommand):
    help = "Synchronize one page of the global sports catalog."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Restart catalog synchronization from page 1.",
        )

        parser.add_argument(
            "--stale-after-minutes",
            type=int,
            default=60,
            help="Allow reclaiming stale running checkpoints.",
        )

    def handle(self, *args, **options):

        if not getattr(
            settings,
            "SPORTS_CATALOG_SYNC",
            True,
        ):
            self.stdout.write(
                self.style.WARNING(
                    "Sports catalog synchronization is disabled."
                )
            )
            return

        force = options.get("force", False)
        stale_after_minutes = options.get(
            "stale_after_minutes",
            60,
        )

        if stale_after_minutes < 1:
            raise CommandError(
                "stale-after-minutes must be at least 1."
            )

        self.stdout.write(
            self.style.WARNING(
                "Starting sports catalog synchronization..."
            )
        )

        # Keep the existing Redis lock.
        if not SportsCache.acquire_catalog_sync_lock():
            self.stdout.write(
                self.style.WARNING(
                    "Catalog synchronization is already running."
                )
            )
            return

        checkpoint_service = SportsSyncCheckpointService()

        countries_checkpoint = None
        catalog_checkpoint = None

        try:
            from sports.services.competitions import (
                CompetitionService,
            )

            service = CompetitionService()

            # =============================================
            # 1. COUNTRIES CHECKPOINT
            # =============================================

            countries_checkpoint, countries_claimed = (
                checkpoint_service.claim(
                    job="catalog_countries",
                    scope_key="global",
                    provider="api_football",
                    force=force,
                    stale_after_minutes=stale_after_minutes,
                )
            )

            if countries_claimed:

                try:
                    self.stdout.write(
                        "Synchronizing countries..."
                    )

                    countries = service.sync_countries()

                    countries_count = len(countries)

                    checkpoint_service.complete(
                        checkpoint_id=countries_checkpoint.pk,
                        records_synced=countries_count,
                        metadata={
                            "catalog": "countries",
                        },
                    )

                    # Keep the old cache flag for compatibility.
                    SportsCache.set(
                        "catalog:countries:synced",
                        True,
                        timeout=30 * 24 * 60 * 60,
                    )

                    self.stdout.write(
                        self.style.SUCCESS(
                            f"Countries synchronized: "
                            f"{countries_count}"
                        )
                    )

                except Exception as exc:

                    checkpoint_service.fail(
                        checkpoint_id=countries_checkpoint.pk,
                        error=str(exc),
                    )

                    raise

            else:
                self.stdout.write(
                    self.style.WARNING(
                        "Countries already synchronized or "
                        "another synchronization is running."
                    )
                )

                # If the checkpoint is already completed,
                # keep the legacy Redis flag consistent.
                if countries_checkpoint.status == "completed":
                    SportsCache.set(
                        "catalog:countries:synced",
                        True,
                        timeout=30 * 24 * 60 * 60,
                    )

                else:
                    self.stdout.write(
                        self.style.WARNING(
                            "Countries checkpoint is not available "
                            "for processing. Skipping catalog page."
                        )
                    )
                    return

            # =============================================
            # 2. COMPETITION CATALOG CHECKPOINT
            # =============================================

            catalog_checkpoint, catalog_claimed = (
                checkpoint_service.claim(
                    job="competition_catalog",
                    scope_key="global",
                    provider="api_football",
                    force=force,
                    stale_after_minutes=stale_after_minutes,
                )
            )

            if not catalog_claimed:

                self.stdout.write(
                    self.style.WARNING(
                        "Catalog checkpoint could not be claimed. "
                        f"Status: {catalog_checkpoint.status}"
                    )
                )
                return

            # The checkpoint is the source of truth.
            page = catalog_checkpoint.page or 1

            # Force always starts from page 1 because claim()
            # resets the checkpoint progress when force=True.
            self.stdout.write(
                f"Synchronizing catalog page {page}..."
            )

            result = service.sync_competition_catalog_page(
                page=page,
                current=getattr(
                    settings,
                    "SPORTS_CATALOG_INCLUDE_CURRENT",
                    True,
                ),
            )

            total_pages = result.get(
                "total_pages",
                0,
            )

            synced = result.get(
                "synced",
                0,
            )

            next_page = result.get(
                "next_page"
            )

            cumulative_synced = (
                catalog_checkpoint.records_synced + synced
            )

            # =============================================
            # 3. SAVE PAGE PROGRESS
            # =============================================

            if next_page:

                checkpoint_service.update_progress(
                    checkpoint_id=catalog_checkpoint.pk,
                    page=next_page,
                    total_pages=total_pages,
                    records_synced=cumulative_synced,
                    metadata={
                        "last_completed_page": page,
                        "last_page_synced": synced,
                        "include_current": getattr(
                            settings,
                            "SPORTS_CATALOG_INCLUDE_CURRENT",
                            True,
                        ),
                    },
                )

                # Keep the old cache page synchronized.
                SportsCache.set_catalog_sync_page(
                    next_page
                )

                self.stdout.write(
                    f"Next catalog page: {next_page}"
                )

            else:

                # =========================================
                # 4. COMPLETE CATALOG
                # =========================================

                checkpoint_service.complete(
                    checkpoint_id=catalog_checkpoint.pk,
                    records_synced=cumulative_synced,
                    metadata={
                        "last_completed_page": page,
                        "last_page_synced": synced,
                        "total_pages": total_pages,
                        "include_current": getattr(
                            settings,
                            "SPORTS_CATALOG_INCLUDE_CURRENT",
                            True,
                        ),
                    },
                )

                SportsCache.reset_catalog_sync_page()

                SportsCache.set(
                    "catalog:complete",
                    True,
                    timeout=30 * 24 * 60 * 60,
                )

                self.stdout.write(
                    self.style.SUCCESS(
                        "Sports catalog synchronization is complete."
                    )
                )

            # =============================================
            # 5. SUMMARY
            # =============================================

            self.stdout.write("")
            self.stdout.write(
                f"Page: {result.get('page')}"
            )

            self.stdout.write(
                f"Total pages: {total_pages}"
            )

            self.stdout.write(
                f"Competitions synchronized this page: {synced}"
            )

            self.stdout.write(
                f"Total competitions synchronized: "
                f"{cumulative_synced}"
            )

            self.stdout.write(
                self.style.SUCCESS(
                    "Sports catalog synchronization completed."
                )
            )

        except Exception as exc:

            # Preserve the checkpoint's progress so the next
            # execution can resume from the same page.
            if (
                catalog_checkpoint
                and catalog_checkpoint.status == "running"
            ):
                checkpoint_service.fail(
                    checkpoint_id=catalog_checkpoint.pk,
                    error=str(exc),
                )

            self.stderr.write(
                self.style.ERROR(
                    f"Sports catalog synchronization failed: {exc}"
                )
            )

            raise

        finally:
            SportsCache.release_catalog_sync_lock()