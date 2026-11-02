from django.db.models import QuerySet

from wallets.models import WalletTransaction
from wallets.services.exchange_rates import convert_amount
from wallets.utils.currency import validate_currency


def get_user_transactions(
    user,
    status: str | None = None,
    transaction_type: str | None = None,
    direction: str | None = None,
    currency: str | None = None,
) -> QuerySet:
    """
    Return transactions belonging to the authenticated user.

    NOTE:
    currency is retained for compatibility with existing callers,
    but it should only be used when the caller explicitly wants
    to filter by the transaction's stored currency.

    Display-currency conversion should NOT filter the queryset.
    """

    queryset = (
        WalletTransaction.objects
        .filter(
            wallet__user=user,
        )
        .select_related(
            "wallet",
            "revenue",
            "withdrawal",
        )
        .order_by(
            "-created_at",
        )
    )

    if status:
        queryset = queryset.filter(
            status=status,
        )

    if transaction_type:
        queryset = queryset.filter(
            transaction_type=transaction_type,
        )

    if direction:
        queryset = queryset.filter(
            direction=direction,
        )

    if currency:
        queryset = queryset.filter(
            currency=currency.upper(),
        )

    return queryset


def get_transaction_by_id(
    user,
    transaction_id,
):
    return (
        WalletTransaction.objects
        .filter(
            id=transaction_id,
            wallet__user=user,
        )
        .select_related(
            "wallet",
            "revenue",
            "withdrawal",
        )
        .first()
    )


def get_transaction_by_reference(
    user,
    reference: str,
):
    return (
        WalletTransaction.objects
        .filter(
            reference=reference,
            wallet__user=user,
        )
        .select_related(
            "wallet",
            "revenue",
            "withdrawal",
        )
        .first()
    )


def get_recent_transactions(
    user,
    limit: int = 10,
):
    return get_user_transactions(user)[:limit]


def get_completed_transactions(
    user,
) -> QuerySet:
    return get_user_transactions(
        user,
        status="completed",
    )


def get_pending_transactions(
    user,
) -> QuerySet:
    return get_user_transactions(
        user,
        status="pending",
    )


def get_dashboard_transactions(
    user,
    limit: int = 10,
    currency: str | None = None,
):
    """
    Return recent transactions converted to the
    requested display currency.
    """

    limit = max(1, min(limit, 100))

    target_currency = validate_currency(
        currency
    )

    transactions = (
        get_user_transactions(user)
        [:limit]
    )

    results = []

    for transaction in transactions:

        source_currency = validate_currency(
            transaction.currency
        )

        amount = convert_amount(
            transaction.amount or 0,
            source_currency,
            target_currency,
        )

        results.append({
            "id": str(transaction.id),
            "type": transaction.transaction_type,
            "direction": transaction.direction,
            "amount": float(amount),
            "currency": target_currency,
            "status": transaction.status,
            "reference": transaction.reference,
            "description": getattr(
                transaction,
                "description",
                "",
            ) or "",
            "createdAt": (
                transaction.created_at.isoformat()
                if transaction.created_at
                else None
            ),
        })

    return results