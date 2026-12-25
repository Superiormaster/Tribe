from __future__ import annotations

from typing import Any

from sports.services.provider import ProviderResponse

class LiveMatchUtilsMixin:

    @staticmethod
    def _extract_rows(
        response: ProviderResponse,
    ) -> list[dict[str, Any]]:
        """
        Normalize provider live-fixture responses.
    
        Valid empty responses return [].
    
        Failed or malformed responses raise an exception
        instead of pretending there are no live matches.
        """
    
        if response is None:
            raise RuntimeError(
                "Live match provider returned no response."
            )
    
        if not response.success:
            raise RuntimeError(
                "Live match provider request failed. "
                f"HTTP status: {response.status_code}."
            )
    
        data = response.data
    
        if isinstance(data, list):
            rows = data
    
        elif isinstance(data, dict):
    
            errors = data.get("errors")
    
            if errors:
                raise RuntimeError(
                    f"Live match provider errors: {errors}"
                )
    
            if isinstance(data.get("response"), list):
                rows = data["response"]
    
            elif isinstance(data.get("data"), list):
                rows = data["data"]
    
            elif isinstance(data.get("fixture"), dict):
                rows = [data]
    
            else:
                raise RuntimeError(
                    "Malformed live match provider response."
                )
    
        else:
            raise RuntimeError(
                "Unsupported live match provider response format."
            )
    
        if not all(
            isinstance(row, dict)
            for row in rows
        ):
            raise RuntimeError(
                "Provider returned invalid fixture records."
            )
    
        return rows
    
    @staticmethod
    def _to_int(
        value: Any,
    ) -> int | None:
    
        if value is None:
            return None
    
        try:
            return int(value)
    
        except (
            TypeError,
            ValueError,
        ):
            return None