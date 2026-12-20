from django.urls import path

from .views import (
    MonetizationDashboardView,
    WalletView,
    TransactionListView,
    WithdrawalCreateView,
    PayoutListView,
    PayoutDetailView,
    RevenueView,
    RewardListView,
    GoalListCreateView,
    InsightListView,
    tribe_coin_balance,
    tribe_coin_transactions,
    tribe_coin_conversion,
    tribe_coin_rewards,
    tribe_coin_spend,
    RevenueChartView,
    RevenueSourcesView,
    TopContentView,
    MonetizationSettingsView,
    wallets_reward_pool_distribution_cron,
    wallets_monetization_activation_cron,
    wallets_withdrawal_expiry_cron,
    wallets_payout_reconciliation_cron,
    wallets_payout_processing_cron,
    distribute_reward_pools,
    BankAccountListCreateView,
    BankListView,
    BankAccountCreateView,
    PendingWithdrawalListView, 
    WithdrawalDetailsView,
    VerifyBankAccountView,
    TribeCoinPackagesView,
    TribeCoinPurchaseCreateView,
    TribeCoinPurchaseVerifyView,
    TribeCoinTransferCreateView,
    flutterwave_webhook,
    tribe_coin_send_gift,
    tribe_coin_withdraw,
    ApplyForMonetizationView,
    tribe_coin_withdrawal_limits,
    CurrencyRatesView,
    TribeCoinBankTransferView,
    MonetizationProgressView,
)


urlpatterns = [
    path(
        "monetization/",
        MonetizationDashboardView.as_view(),
        name="monetization-dashboard",
    ),

    path(
        "",
        WalletView.as_view(),
        name="wallet",
    ),

    # Tribe Coin
    path(
        "coins/balance/",
        tribe_coin_balance,
        name="tribe-coin-balance",
    ),

    path(
        "coins/transactions/",
        tribe_coin_transactions,
        name="tribe-coin-transactions",
    ),

    path(
        "coins/gift/",
        tribe_coin_send_gift,
        name="tribe-coin-send-gift",
    ),

    path(
        "coins/withdraw/",
        tribe_coin_withdraw,
        name="tribe-coin-withdraw",
    ),

    path(
        "coins/withdrawal-limits/",
        tribe_coin_withdrawal_limits,
        name="tribe-coin-withdrawal-limits",
    ),

    path(
        "coins/conversion/",
        tribe_coin_conversion,
        name="tribe-coin-conversion",
    ),

    path(
        "coins/rewards/",
        tribe_coin_rewards,
        name="tribe-coin-rewards",
    ),

    path(
        "coins/spend/",
        tribe_coin_spend,
        name="tribe-coin-spend",
    ),

    path(
        "tribe-coins/packages/",
        TribeCoinPackagesView.as_view(),
        name="tribe-coin-packages",
    ),

    path(
        "tribe-coins/purchase/",
        TribeCoinPurchaseCreateView.as_view(),
        name="tribe-coin-purchase",
    ),

    path(
        "tribe-coins/transfer/",
        TribeCoinBankTransferView.as_view(),
    ),

    path(
        "tribe-coins/purchase/verify/",
        TribeCoinPurchaseVerifyView.as_view(),
        name="tribe-coin-purchase-verify",
    ),

    path(
        "tribe-coins/purchases/transfer/",
        TribeCoinTransferCreateView.as_view(),
        name="tribe-coin-transfer-create",
    ),

    path(
        "flutterwave/webhook/",
        flutterwave_webhook,
        name="flutterwave-webhook",
    ),

    # Existing wallet
    path(
        "transactions/",
        TransactionListView.as_view(),
        name="transactions",
    ),

    path(
        "currency/rates/",
        CurrencyRatesView.as_view(),
        name="currency-rates",
    ),

    path(
        "withdraw/",
        WithdrawalCreateView.as_view(),
        name="withdraw",
    ),

    path( 
      "withdrawals/pending/", 
      PendingWithdrawalListView.as_view(), 
      name="pending-withdrawals", 
    ),

    path( 
      "withdrawals/<int:id>/", 
      WithdrawalDetailsView.as_view(), 
      name="withdrawal-details", 
    ),

    path(
        "payouts/",
        PayoutListView.as_view(),
        name="payouts",
    ),

    path(
        "payouts/<int:payout_id>/",
        PayoutDetailView.as_view(),
        name="payout-detail",
    ),

    path(
        "payments/",
        BankAccountListCreateView.as_view(),
        name="bank-accounts",
    ),

    path(
        "revenue/",
        RevenueView.as_view(),
        name="revenue",
    ),

    path(
        "chart/",
        RevenueChartView.as_view(),
        name="revenue-chart",
    ),

    path(
        "revenue-sources/",
        RevenueSourcesView.as_view(),
        name="revenue-sources",
    ),

    path(
        "rewards/",
        RewardListView.as_view(),
        name="rewards",
    ),

    path(
        "top-content/",
        TopContentView.as_view(),
        name="top-content",
    ),

    path(
        "goals/",
        GoalListCreateView.as_view(),
        name="goals",
    ),

    path(
        "insights/",
        InsightListView.as_view(),
        name="insights",
    ),

    path(
        "monetization/apply/",
        ApplyForMonetizationView.as_view(),
        name="monetization-apply",
    ),

    path(
        "settings/",
        MonetizationSettingsView.as_view(),
        name="monetization-settings",
    ),

    # ============================================================
    # WALLETS INTERNAL CRON JOBS
    # ============================================================

    path(
        "internal/cron/wallets/reward-pools/",
        wallets_reward_pool_distribution_cron,
        name="wallets-reward-pool-distribution-cron",
    ),

    path(
        "internal/cron/wallets/monetization-activation/",
        wallets_monetization_activation_cron,
        name="wallets-monetization-activation-cron",
    ),

    path(
        "internal/cron/wallets/payout-processing/",
        wallets_payout_processing_cron,
        name="wallets-payout-processing-cron",
    ),

    path(
        "internal/rewards/distribute/",
        distribute_reward_pools,
        name="distribute-reward-pools",
    ),

    path(
        "internal/cron/wallets/withdrawal-expiry/",
        wallets_withdrawal_expiry_cron,
        name="wallets-withdrawal-expiry-cron",
    ),

    path(
        "internal/cron/wallets/payout-reconciliation/",
        wallets_payout_reconciliation_cron,
        name="wallets-payout-reconciliation-cron",
    ),

    path(
        "bank-accounts/",
        BankAccountCreateView.as_view(),
        name="bank-account-create",
    ),

    path(
        "bank-accounts/banks/",
        BankListView.as_view(),
        name="bank-list",
    ),

    path(
        "bank-accounts/verify/",
        VerifyBankAccountView.as_view(),
        name="bank-account-verify",
    ),

    path(
        "monetization/progress/",
        MonetizationProgressView.as_view(),
        name="monetization-progress",
    ),
]