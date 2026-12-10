from __future__ import annotations

from sports.services.provider import SportsProviderError
from sports.services.matches import MatchService


class HistoricalMatchSynchronizer:

    PRIORITY = "low"

    CATEGORIES = (
        "events",
        "statistics",
        "lineups",
    )

    def __init__(self, provider):
        self.provider = provider
        self.match_service = MatchService(provider=provider)

    def _get_categories(self, checkpoint):
        metadata = checkpoint.metadata or {}

        categories = metadata.get(
            "historical_categories",
            {},
        )

        return categories

    def _save_category(
        self,
        checkpoint,
        category,
        status,
        records_synced=0,
        error=None,
    ):
        metadata = checkpoint.metadata or {}

        categories = metadata.get(
            "historical_categories",
            {},
        ).copy()

        categories[category] = {
            "status": status,
            "records_synced": records_synced,
            "error": str(error) if error else "",
        }

        metadata["historical_categories"] = categories

        checkpoint = (
            self._update_checkpoint(
                checkpoint,
                metadata,
            )
        )

        return checkpoint

    @staticmethod
    def _update_checkpoint(checkpoint, metadata):
        from sports.services.sync_checkpoints import (
            SportsSyncCheckpointService,
        )

        return SportsSyncCheckpointService.update_progress(
            checkpoint_id=checkpoint.id,
            metadata=metadata,
        )

    def sync_match(self, match, checkpoint):

        results = {}

        categories = [
            (
                "events",
                self.provider.get_match_events,
                self.match_service.sync_match_events_data,
            ),
            (
                "statistics",
                self.provider.get_match_statistics,
                self.match_service.sync_match_statistics_data,
            ),
            (
                "lineups",
                self.provider.get_match_lineups,
                self.match_service.sync_match_lineups_data,
            ),
        ]

        existing = self._get_categories(checkpoint)

        for category, provider_method, persistence_method in categories:

            category_status = existing.get(
                category,
                {},
            ).get("status")

            # ------------------------------------------
            # SKIP SUCCESSFUL CATEGORIES
            # ------------------------------------------

            if category_status == "completed":
                results[category] = "already_completed"
                continue

            # ------------------------------------------
            # CHECK PROVIDER QUOTA
            # ------------------------------------------

            if not self.provider.can_make_request(
                priority=self.PRIORITY
            ):
                results[category] = "quota_unavailable"

                print(
                    f"Historical quota unavailable: "
                    f"match={match.id}, category={category}"
                )

                break

            # ------------------------------------------
            # REQUEST AND PERSIST
            # ------------------------------------------

            try:

                response = provider_method(
                    match.provider_id,
                    priority=self.PRIORITY,
                )

                if not response.success:
                    raise SportsProviderError(
                        f"Unsuccessful response for {category}"
                    )

                data = response.data

                if isinstance(data, dict) and data.get("errors"):
                    raise SportsProviderError(
                        f"Provider errors: {data['errors']}"
                    )

                if not isinstance(data, (dict, list)):
                    raise SportsProviderError(
                        f"Unexpected {category} response."
                    )

                rows = self.match_service._extract_rows(
                    response
                )

                persistence_method(
                    match.id,
                    rows,
                )

                checkpoint = self._save_category(
                    checkpoint=checkpoint,
                    category=category,
                    status="completed",
                    records_synced=len(rows),
                )

                existing = self._get_categories(checkpoint)

                results[category] = "completed"

                print(
                    f"Historical {category} synchronized: "
                    f"match={match.id}, rows={len(rows)}"
                )

            except Exception as exc:

                checkpoint = self._save_category(
                    checkpoint=checkpoint,
                    category=category,
                    status="failed",
                    error=exc,
                )

                existing = self._get_categories(checkpoint)

                results[category] = "failed"

                print(
                    f"Historical {category} failed: "
                    f"match={match.id}, error={exc}"
                )

        # ------------------------------------------
        # CHECK MATCH COMPLETION
        # ------------------------------------------

        final_categories = self._get_categories(checkpoint)

        completed = all(
            final_categories.get(category, {}).get("status")
            == "completed"
            for category in self.CATEGORIES
        )

        return {
            "match_id": match.id,
            "status": (
                "completed"
                if completed
                else "incomplete"
            ),
            "categories": results,
        }