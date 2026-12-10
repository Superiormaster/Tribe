from __future__ import annotations

from sports.services.provider import get_sports_provider

from .scanner import HistoricalMatchScanner
from .synchronizer import HistoricalMatchSynchronizer


class HistoricalMatchSyncService:

    def run(self) -> dict:

        matches = HistoricalMatchScanner.get_matches()

        total = matches.count()

        if total == 0:

            print(
                "No completed popular matches found "
                "for yesterday and today."
            )

            return {
                "status": "completed",
                "total_matches": 0,
                "completed": 0,
                "incomplete": 0,
                "message": "No eligible matches found.",
            }

        print(
            f"Historical synchronization started. "
            f"Eligible matches: {total}"
        )

        provider = get_sports_provider()

        synchronizer = HistoricalMatchSynchronizer(
            provider
        )

        completed = 0
        incomplete = 0
        results = []

        for match in matches.iterator(
            chunk_size=100
        ):

            result = synchronizer.sync_match(match)

            results.append(result)

            if result["status"] == "completed":
                completed += 1

            elif result["status"] == "incomplete":
                incomplete += 1

            # A quota shortage should stop further processing.
            if result.get("categories") and (
                "quota_unavailable"
                in result["categories"].values()
            ):
                print(
                    "Historical synchronization paused: "
                    "provider quota unavailable."
                )
                break

        summary = {
            "status": (
                "completed"
                if incomplete == 0
                else "partial"
            ),
            "total_matches": total,
            "completed": completed,
            "incomplete": incomplete,
            "results": results,
        }

        print(
            "Historical synchronization finished: "
            f"completed={completed}, "
            f"incomplete={incomplete}, "
            f"eligible={total}"
        )

        return summary