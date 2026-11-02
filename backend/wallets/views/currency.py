from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status

from wallets.services.exchange_rates import (
    get_currency_rates_status,
    refresh_currency_rates,
)


class CurrencyRatesView(APIView):
    """
    Return the current NGN-based fiat exchange rates.

    The frontend can call this when the application opens.
    """

    permission_classes = [AllowAny]

    def get(self, request):
        current = get_currency_rates_status()

        # ----------------------------------------------------
        # CACHE IS STILL VALID
        # ----------------------------------------------------

        if (
            current["available"]
            and not current["expired"]
        ):
            return Response(
                current,
                status=status.HTTP_200_OK,
            )

        # ----------------------------------------------------
        # CACHE EXPIRED / MISSING
        # ----------------------------------------------------

        try:
            refreshed = refresh_currency_rates()

            return Response(
                {
                    "available": True,
                    "expired": False,
                    "needs_refresh": False,
                    "refreshed": True,
                    "base_currency": refreshed[
                        "base_currency"
                    ],
                    "rates": refreshed[
                        "rates"
                    ],
                    "cached_at": refreshed[
                        "cached_at"
                    ],
                    "expires_at": refreshed[
                        "expires_at"
                    ],
                },
                status=status.HTTP_200_OK,
            )

        except Exception:
            # Do not make the whole application fail because
            # the external exchange-rate provider is offline.

            return Response(
                {
                    **current,
                    "refreshed": False,
                    "provider_available": False,
                    "message": (
                        "Exchange rates could not be refreshed."
                    ),
                },
                status=status.HTTP_200_OK,
            )