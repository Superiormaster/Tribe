import {
  BarChart3,
  CircleHelp,
  RefreshCw,
  Sparkles,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import MonetizationHeader from "@/components/monetization/MonetizationHeader";
import EarningsOverview from "@/components/monetization/EarningsOverview";
import RevenueChart from "@/components/monetization/RevenueChart";
import RevenueSources from "@/components/monetization/RevenueSources";
import WalletCard from "@/components/monetization/WalletCard";
import WithdrawCard from "@/components/monetization/WithdrawCard";
import GoalProgress from "@/components/monetization/GoalProgress";
import MonetizationStats from "@/components/monetization/MonetizationStats";
import AudienceRewards from "@/components/monetization/AudienceRewards";
import TopContentCard from "@/components/monetization/TopContentCard";
import TransactionsTable from "@/components/monetization/TransactionsTable";
import PayoutHistory from "@/components/monetization/PayoutHistory";
import QuickActions from "@/components/monetization/QuickActions";
import EmptyState from "@/components/monetization/EmptyState";
import CurrencySelector from "@/components/monetization/CurrencySelector";
import InsightCard from "@/components/monetization/InsightsCard";

import Loading from "@/components/monetization/loading";
import ErrorState from "@/components/monetization/error";

import { useMonetization } from "@/hooks/monetization/useMonetization";
import { useWallet } from "@/hooks/monetization/useWallet";
import { apiRequest } from "@/utils/api";
import { useWithdraw } from "@/hooks/monetization/useWithdraw";
import { useTransactions } from "@/hooks/monetization/useTransactions";
import { useRevenueChart } from "@/hooks/monetization/useRevenueChart";

import type {
  RevenueSource,
} from "@/utils/monetization/types/monetization";

export default function MonetizationPage() {
  const { push, back } = useNavigation();
  const [hasPremium, setHasPremium] = useState(false);

  const {
    dashboard,
    revenueSources,
    topContent,
    audienceRewards,
    goal,
    insights,
    currency,
    setCurrency,
    loading: dashboardLoading,
    error: dashboardError,
    refreshing: dashboardRefreshing,
    refresh: refreshDashboard,
  } = useMonetization();
  
  const currentCurrency = currency;
  const isMonetized = dashboard?.monetization?.isMonetized === true;

  const {
    wallet,
    bankAccounts,
    loading: walletLoading,
    withdrawing: walletWithdrawing,
    error: walletError,
    withdrawalError,
    withdrawFunds,
  } = useWallet();

  const {
    withdrawing,
    success: withdrawalSuccess,
    error: withdrawalSubmitError,
    response: withdrawalResponse,
    submitWithdrawal,
    reset: resetWithdrawal,
  } = useWithdraw();

  useEffect(() => {
    const loadPremiumStatus = async () => {
      try {
        const data = await apiRequest(
          "api/wallets/premium/subscription/"
        );
  
        setHasPremium(data?.has_premium === true);
      } catch (error) {
        console.error(
          "Failed to load premium subscription status:",
          error
        );
  
        setHasPremium(false);
      }
    };
  
    loadPremiumStatus();
  }, []);

  const {
    transactions,
    count: transactionCount,
    page: transactionPage,
    pageSize: transactionPageSize,
    loading: transactionsLoading,
    error: transactionsError,
    hasNext,
    hasPrevious,
    nextPage,
    previousPage,
    refresh: refreshTransactions,
  } = useTransactions({
    currency: currentCurrency,
  });

  const {
    data: revenueData,
    period: revenuePeriod,
    metric: revenueMetric,
    loading: revenueLoading,
    error: revenueError,
    setPeriod: setRevenuePeriod,
    setMetric: setRevenueMetric,
    refresh: refreshRevenue,
  } = useRevenueChart({
    currency: currentCurrency,
  });

  const [withdrawOpen, setWithdrawOpen] =
    useState(false);

  const [helpOpen, setHelpOpen] =
    useState(false);

  const [selectedBankId, setSelectedBankId] =
    useState<number | null>(null);

  const [amount, setAmount] =
    useState("");

  const [
    selectedRevenueSource,
    setSelectedRevenueSource,
  ] =
    useState<RevenueSource | null>(
      null,
    );

  const [selectedPayout, setSelectedPayout] =
    useState<any>(null);

  const [
    payoutDetailsOpen,
    setPayoutDetailsOpen,
  ] = useState(false);

  const [goalModalOpen, setGoalModalOpen] =
    useState(false);

  const [
    bankSelectorOpen,
    setBankSelectorOpen,
  ] = useState(false);

  const loading =
    dashboardLoading ||
    walletLoading;

  const error =
    dashboardError;

  const availableBalance =
    wallet?.availableBalance ??
    dashboard?.availableBalance ??
    0;

  const pendingBalance =
    wallet?.pendingBalance ??
    dashboard?.pendingBalance ??
    0;

  const totalEarnings =
    dashboard?.totalEarnings ?? 0;

  const withdrawnAmount =
    dashboard?.withdrawnAmount ?? 0;

  const payouts =
    dashboard?.payouts ?? [];

  const refresh = async () => {
    await Promise.allSettled([
      refreshDashboard(),
      refreshTransactions(),
      refreshRevenue(),
    ]);
  };

  const handleWithdraw = () => {
    if (availableBalance <= 0) {
      return;
    }

    setWithdrawOpen(true);
  };

  const closeWithdraw = () => {
    setWithdrawOpen(false);
    setAmount("");
    setSelectedBankId(null);
    resetWithdrawal();
  };

  const handleSubmitWithdrawal = async (
    withdrawalAmount?: number
  ) => {
    const numericAmount =
      withdrawalAmount ?? Number(amount);
  
    if (
      !numericAmount ||
      numericAmount <= 0 ||
      !selectedBankId
    ) {
      return;
    }
  
    setAmount(String(numericAmount));
  
    const result =
      await submitWithdrawal({
        amount: numericAmount,
        bankAccountId: selectedBankId,
      });
  
    if (result) {
      await refresh();
    }
  };

  const handleQuickAction = (
    action: string,
  ) => {
    switch (action) {
      case "withdraw":
        handleWithdraw();
        break;

      case "transactions":
        push(
          "/main/monetization/transactions",
        );
        break;

      case "wallet":
        push(
          "/main/monetization/wallet",
        );
        break;

      case "rewards":
        push(
          "/main/monetization/rewards",
        );
        break;

      case "settings":
        push(
          "/main/monetization/settings",
        );
        break;

      default:
        break;
    }
  };

  const formatCurrency = (
    value: number,
  ) => {
    try {
      return new Intl.NumberFormat(
        "en-NG",
        {
          style: "currency",
          currency:
            currentCurrency,
          maximumFractionDigits: 0,
        },
      ).format(value);
    } catch {
      return `${currentCurrency} ${value.toLocaleString()}`;
    }
  };

  const getBankName = (
    account: any,
  ) =>
    account.bankName ??
    account.bank_name ??
    "Bank";

  const getLastFour = (
    account: any,
  ) => {
    if (account.last4) {
      return account.last4;
    }

    const accountNumber =
      account.accountNumber ??
      account.account_number ??
      "";

    return accountNumber
      ? accountNumber.slice(-4)
      : "";
  };

  return (
    <View className="flex-1 relative bg-[#0D0D0D]">
      {(dashboardLoading || dashboardRefreshing) && dashboard && (
        <Modal
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Updating monetization"
        >
          <View className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-[#151515] p-6 shadow-2xl">
            <View className="flex flex-col items-center text-center">
      
              <View className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFD84D]/10">
                <RefreshCw className="h-6 w-6 animate-spin text-[#FFD84D]" />
              </View>
      
              <Text className="mt-4 text-sm font-semibold text-white">
                Updating monetization
              </Text>
      
              <Text className="mt-2 max-w-xs text-xs leading-5 text-white/40">
                We're updating your earnings, wallet,
                revenue and other monetization data.
              </Text>
      
              <View className="mt-5 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <View className="h-full w-1/2 animate-pulse rounded-full bg-[#FFD84D]" />
              </View>
      
              <Text className="mt-3 text-[10px] text-white/25">
                Please wait...
              </Text>
      
            </View>
          </View>
        </Modal>
      )}

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={
          false
        }
        keyboardShouldPersistTaps="handled"
      >
        <MonetizationHeader
          title="Tribe Monetization"
          subtitle="Manage your earnings, rewards and creator revenue."
          availableBalance={
            availableBalance
          }
          isMonetized={isMonetized}
          showHelp
          currency={currentCurrency}
          loading={loading}
          onWithdraw={
            handleWithdraw
          }
          onAnalytics={() =>
            push("/main/monetization/analytics")
          }
          onWalletClick={() =>
            push(
              "/main/monetization/wallet",
            )
          }
          onSettings={() =>
            push(
              "/main/monetization/settings",
            )
          }
          onHelp={() =>
            setHelpOpen(true)
          }
        />

        <View className="w-full max-w-7xl self-center px-4 py-5">
          {loading && !dashboard && (
            <Loading />
          )}

          {!loading &&
            !dashboard &&
            error && (
              <ErrorState
                error={error}
                onRetry={refresh}
              />
            )}

          {!loading &&
            dashboard &&
            dashboard.totalEarnings ===
              0 &&
            transactions.length ===
              0 &&
            revenueSources.length ===
              0 && (
              <View className="mb-5">
                <EmptyState
                  title="Your monetization dashboard is ready"
                  description="Once your Tribe monetization features start generating activity, your earnings, revenue sources and transactions will appear here."
                  icon={
                    <BarChart3
                      size={24}
                      color="#FFD84D"
                    />
                  }
                />
              </View>
            )}

          {dashboard && isMonetized && (
            <>
              {/* STATUS + REFRESH */}

              <View className="mb-5 gap-4">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex items-center gap-2">
                    <View
                      className={[
                        "flex h-2 w-2 rounded-full",
                        isMonetized
                          ? "bg-emerald-400"
                          : "bg-gray-400 dark:bg-white/25",
                      ].join(" ")}
                    />
                  
                    <Text className="text-[11px] text-gray-700 dark:text-white/35">
                      {isMonetized
                        ? "Monetization is active"
                        : "Monetization is not active"}
                    </Text>
                  </View>

                  <Pressable
                    onPress={refresh}
                    disabled={loading}
                    className="flex-row items-center gap-1.5 rounded-lg px-2.5 py-1.5 active:bg-white/[0.04]"
                  >
                    <RefreshCw
                      size={12}
                      color={
                        loading
                          ? "rgba(255,255,255,0.15)"
                          : "rgba(255,255,255,0.35)"
                      }
                    />

                    <Text className="text-[10px] font-medium text-white/35">
                      Refresh
                    </Text>
                  </Pressable>
                </View>

                <QuickActions
                  onAction={
                    handleQuickAction
                  }
                  hasPremium={hasPremium}
                />
              </View>

              {/* ERROR */}

              {error && (
                <View className="mb-5 flex-row items-center justify-between gap-3 rounded-xl border border-red-400/10 bg-red-400/[0.04] px-4 py-3">
                  <View className="flex-1 flex-row items-center gap-2">
                    <CircleHelp
                      size={16}
                      color="#f87171"
                    />

                    <Text className="flex-1 text-xs text-white/50">
                      {error}
                    </Text>
                  </View>

                  <Pressable
                    onPress={refresh}
                  >
                    <Text className="text-[10px] font-semibold text-red-400">
                      Retry
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* CURRENCY */}

              <View className="mb-5 items-end">
                <CurrencySelector
                  value={
                    currentCurrency
                  }
                  onChange={
                    setCurrency
                  }
                />
              </View>

              {/* OVERVIEW */}

              <EarningsOverview
                totalEarnings={
                  totalEarnings
                }
                availableBalance={
                  availableBalance
                }
                pendingBalance={
                  pendingBalance
                }
                withdrawnAmount={
                  withdrawnAmount
                }
                currency={
                  currentCurrency
                }
                periodLabel={
                  dashboard.periodLabel ??
                  "This period"
                }
                previousPeriodEarnings={
                  dashboard.previousPeriodEarnings
                }
                completedTransactions={
                  dashboard.completedTransactions ??
                  transactionCount
                }
                pendingTransactions={
                  dashboard.pendingTransactions ??
                  0
                }
                loading={
                  dashboardLoading
                }
                error={
                  dashboardError
                }
                onWithdraw={
                  handleWithdraw
                }
                onViewTransactions={() =>
                  push(
                    "/main/monetization/transactions",
                  )
                }
              />

              {/* REVENUE + WALLET */}

              <View className="mt-5 gap-5">
                <RevenueChart
                  data={
                    revenueData?.data ??
                    []
                  }
                  currency={
                    currentCurrency
                  }
                  period={
                    revenuePeriod
                  }
                  metric={
                    revenueMetric
                  }
                  loading={
                    revenueLoading
                  }
                  error={
                    revenueError
                  }
                  onPeriodChange={
                    setRevenuePeriod
                  }
                  onMetricChange={
                    setRevenueMetric
                  }
                  onRetry={
                    refreshRevenue
                  }
                />

                <View className="gap-5">
                  <WalletCard
                    availableBalance={
                      availableBalance
                    }
                    pendingBalance={
                      pendingBalance
                    }
                    totalEarnings={
                      totalEarnings
                    }
                    currency={
                      currentCurrency
                    }
                    loading={
                      walletLoading
                    }
                    onWithdraw={
                      handleWithdraw
                    }
                    onViewTransactions={() =>
                      push(
                        "/main/monetization/transactions",
                      )
                    }
                  />

                  {goal && (
                    <GoalProgress
                      goal={goal}
                      loading={
                        dashboardLoading
                      }
                      onCreateGoal={() =>
                        setGoalModalOpen(
                          true,
                        )
                      }
                    />
                  )}
                </View>
              </View>

              {/* STATS */}

              <View className="mt-5">
                <MonetizationStats
                  dashboard={
                    dashboard
                  }
                  loading={
                    dashboardLoading
                  }
                />
              </View>

              {/* INSIGHTS */}

              {insights.length > 0 && (
                <View className="mt-5">
                  <View className="mb-3">
                    <Text className="text-sm font-semibold text-white">
                      Insights
                    </Text>

                    <Text className="mt-1 text-xs text-white/35">
                      Understand what's
                      driving your
                      earnings.
                    </Text>
                  </View>

                  <View className="gap-4">
                    {insights.map(
                      (
                        insight: any,
                      ) => (
                        <InsightCard
                          key={
                            insight.id
                          }
                          insight={
                            insight
                          }
                        />
                      ),
                    )}
                  </View>
                </View>
              )}

              {/* SOURCES + TOP CONTENT */}

              <View className="mt-5 gap-5">
                <RevenueSources
                  sources={
                    revenueSources
                  }
                  currency={
                    currentCurrency
                  }
                  loading={
                    dashboardLoading
                  }
                  error={
                    dashboardError
                  }
                  onViewSource={(
                    source,
                  ) => {
                    setSelectedRevenueSource(
                      source,
                    );
                  }}
                />

                <View>
                  {topContent.length >
                  0 ? (
                    <View className="gap-4">
                      {topContent.map(
                        (
                          content: any,
                          index: number,
                        ) => (
                          <TopContentCard
                            key={
                              content.id
                            }
                            content={
                              content
                            }
                            rank={
                              index +
                              1
                            }
                            onClick={(
                              item,
                            ) => {
                              push(
                                `/main/home/${item.id}`,
                              );
                            }}
                          />
                        ),
                      )}
                    </View>
                  ) : (
                    <EmptyState
                      title="No top content yet"
                      description="Your best-performing monetized content will appear here."
                      icon={
                        <Sparkles
                          size={24}
                          color="#FFD84D"
                        />
                      }
                    />
                  )}
                </View>
              </View>

              {/* AUDIENCE REWARDS */}

              <View className="mt-5">
                <AudienceRewards
                  rewards={
                    audienceRewards
                  }
                  loading={
                    dashboardLoading
                  }
                  currency={
                    currentCurrency
                  }
                  onViewAll={() =>
                    push(
                      "/main/monetization/rewards",
                    )
                  }
                />
              </View>

              {/* TRANSACTIONS */}

              <View className="mt-5">
                <TransactionsTable
                  transactions={
                    transactions
                  }
                  count={
                    transactionCount
                  }
                  page={
                    transactionPage
                  }
                  pageSize={
                    transactionPageSize
                  }
                  loading={
                    transactionsLoading
                  }
                  error={
                    transactionsError
                  }
                  hasNext={
                    hasNext
                  }
                  hasPrevious={
                    hasPrevious
                  }
                  onNextPage={
                    nextPage
                  }
                  onPreviousPage={
                    previousPage
                  }
                  onRetry={
                    refreshTransactions
                  }
                  onViewTransaction={(
                    transaction,
                  ) => {
                    console.log(
                      "Transaction:",
                      transaction,
                    );
                  }}
                />
              </View>

              {/* PAYOUT HISTORY */}

              <View className="mt-5">
                <PayoutHistory
                  payouts={
                    payouts
                  }
                  loading={
                    dashboardLoading
                  }
                  error={
                    dashboardError
                  }
                  onRetry={
                    refreshDashboard
                  }
                  onViewPayout={(
                    payout,
                  ) => {
                    setSelectedPayout(
                      payout,
                    );

                    setPayoutDetailsOpen(
                      true,
                    );
                  }}
                />
              </View>

              {/* WITHDRAW */}

              <View className="mt-5">
                <WithdrawCard
                  availableBalance={
                    availableBalance
                  }
                  currency={
                    currentCurrency
                  }
                  minimumWithdrawal={
                    dashboard?.minimumWithdrawal ?? 0
                  }
                  bankAccounts={
                    bankAccounts ?? []
                  }
                  selectedBankAccount={
                    bankAccounts?.find(
                      (account) =>
                        String(account.id) ===
                        String(selectedBankId)
                    ) ?? null
                  }
                  loading={
                    walletLoading ||
                    withdrawing
                  }
                  submitting={
                    withdrawing ||
                    walletWithdrawing
                  }
                  error={
                    withdrawalSubmitError ??
                    withdrawalError ??
                    walletError
                  }
                  success={
                    withdrawalSuccess
                      ? "Withdrawal submitted successfully."
                      : null
                  }
                  onWithdraw={(withdrawalAmount) => {
                    void handleSubmitWithdrawal(
                      withdrawalAmount
                    );
                  }}
                  onSelectBankAccount={(
                    account
                  ) => {
                    setSelectedBankId(
                      String(account.id)
                    );
                  }}
                />
              </View>

              {/* CREATE CONTENT CTA */}

              <View className="relative mt-5 overflow-hidden rounded-2xl border border-[#FFD84D]/10 bg-[#FFD84D]/[0.035] p-5">
                <View className="flex-row items-start gap-3">
                  <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                    <Sparkles
                      size={20}
                      color="#FFD84D"
                    />
                  </View>

                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-white">
                      Grow your Tribe
                      earnings
                    </Text>

                    <Text className="mt-1 text-xs leading-5 text-white/40">
                      Keep creating
                      engaging content,
                      build your
                      audience and
                      unlock more
                      opportunities
                      to earn.
                    </Text>

                    <Pressable
                      onPress={() =>
                        push("/main/create-post")
                      }
                      className="mt-4 h-10 items-center justify-center rounded-xl bg-[#FFD84D] px-4 active:bg-[#FFE066]"
                    >
                      <Text className="text-xs font-semibold text-black">
                        Create content
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </>
          )}

          <View className="h-8" />
        </View>
      </ScrollView>

      {/* HELP MODAL */}

      <Modal
        visible={helpOpen}
        transparent
        animationType="slide"
        onRequestClose={() =>
          setHelpOpen(false)
        }
      >
        <View className="flex-1 justify-end bg-black/70">
          <View className="rounded-t-2xl border border-white/[0.08] bg-[#151515] p-5">
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                <CircleHelp
                  size={20}
                  color="#FFD84D"
                />
              </View>

              <View className="flex-1">
                <Text className="text-sm font-semibold text-white">
                  Monetization help
                </Text>

                <Text className="mt-1 text-xs text-white/35">
                  Learn how Tribe
                  creator earnings
                  work.
                </Text>
              </View>
            </View>

            <View className="mt-5 gap-3">
              <Text className="text-xs leading-5 text-white/45">
                Your monetization
                dashboard shows
                earnings, available
                balance, pending
                earnings, revenue
                sources and payouts.
              </Text>

              <Text className="text-xs leading-5 text-white/45">
                Available earnings can
                be withdrawn once your
                payout account meets
                the requirements.
              </Text>
            </View>

            <Pressable
              onPress={() =>
                setHelpOpen(false)
              }
              className="mt-5 h-10 items-center justify-center rounded-xl bg-[#FFD84D] active:bg-[#FFE066]"
            >
              <Text className="text-xs font-semibold text-black">
                Got it
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* WITHDRAW MODAL */}

      <Modal
        visible={withdrawOpen}
        transparent
        animationType="slide"
        onRequestClose={
          closeWithdraw
        }
      >
        <View className="flex-1 justify-end bg-black/70">
          <View className="max-h-[90%] rounded-t-2xl border border-white/[0.08] bg-[#151515] p-5">
            <ScrollView
              showsVerticalScrollIndicator={
                false
              }
              keyboardShouldPersistTaps="handled"
            >
              <View className="flex-row items-start justify-between gap-4">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-white">
                    Withdraw earnings
                  </Text>

                  <Text className="mt-1 text-xs leading-5 text-white/40">
                    Withdraw your
                    available Tribe
                    earnings.
                  </Text>
                </View>

                <Pressable
                  onPress={
                    closeWithdraw
                  }
                  className="h-8 w-8 items-center justify-center rounded-lg active:bg-white/[0.05]"
                >
                  <Text className="text-xl text-white/40">
                    ×
                  </Text>
                </Pressable>
              </View>

              <View className="mt-5 rounded-xl border border-[#FFD84D]/10 bg-[#FFD84D]/[0.035] p-4">
                <Text className="text-[10px] uppercase tracking-wide text-white/30">
                  Available
                </Text>

                <Text className="mt-1 text-2xl font-bold text-white">
                  {formatCurrency(
                    availableBalance,
                  )}
                </Text>
              </View>

              {/* AMOUNT */}

              <View className="mt-5">
                <Text className="text-xs font-medium text-white/50">
                  Amount
                </Text>

                <TextInput
                  value={amount}
                  onChangeText={
                    setAmount
                  }
                  placeholder="Enter amount"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  keyboardType="decimal-pad"
                  className="mt-2 h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 text-sm text-white"
                />
              </View>

              {/* BANK ACCOUNT */}

              <View className="mt-4">
                <Text className="text-xs font-medium text-white/50">
                  Payout account
                </Text>

                <Pressable
                  onPress={() =>
                    setBankSelectorOpen(
                      true,
                    )
                  }
                  className="mt-2 min-h-11 flex-row items-center justify-between rounded-xl border border-white/[0.08] bg-[#1A1A1A] px-3 py-3"
                >
                  <Text
                    className={
                      selectedBankId
                        ? "flex-1 text-sm text-white"
                        : "flex-1 text-sm text-white/30"
                    }
                  >
                    {selectedBankId
                      ? (() => {
                          const account =
                            bankAccounts?.find(
                              (
                                item: any,
                              ) =>
                                String(
                                  item.id,
                                ) ===
                                String(
                                  selectedBankId,
                                ),
                            );

                          if (!account) {
                            return "Selected payout account";
                          }

                          return `${getBankName(account)} ••••${getLastFour(account)}`;
                        })()
                      : "Select payout account"}
                  </Text>

                  <Text className="ml-2 text-white/40">
                    ▼
                  </Text>
                </Pressable>
              </View>

              {(withdrawalSubmitError ||
                withdrawalResponse?.message) && (
                <Text className="mt-3 text-xs text-red-400">
                  {withdrawalSubmitError ??
                    withdrawalResponse?.message}
                </Text>
              )}

              {withdrawalSuccess && (
                <Text className="mt-3 text-xs text-emerald-400">
                  Withdrawal submitted
                  successfully.
                </Text>
              )}

              <View className="mt-5 flex-row gap-2">
                <Pressable
                  onPress={
                    closeWithdraw
                  }
                  className="h-11 flex-1 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] active:bg-white/[0.05]"
                >
                  <Text className="text-xs font-semibold text-white/60">
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  disabled={
                    withdrawing ||
                    walletWithdrawing ||
                    !Number(amount) ||
                    !selectedBankId
                  }
                  onPress={
                    handleSubmitWithdrawal
                  }
                  className="h-11 flex-1 items-center justify-center rounded-xl bg-[#FFD84D] active:bg-[#FFE066] disabled:opacity-40"
                >
                  {withdrawing ||
                  walletWithdrawing ? (
                    <ActivityIndicator
                      size="small"
                      color="#000000"
                    />
                  ) : (
                    <Text className="text-xs font-semibold text-black">
                      Withdraw
                    </Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* BANK SELECTOR */}

      <Modal
        visible={
          bankSelectorOpen
        }
        transparent
        animationType="slide"
        onRequestClose={() =>
          setBankSelectorOpen(
            false,
          )
        }
      >
        <View className="flex-1 justify-end bg-black/70">
          <View className="max-h-[70%] rounded-t-2xl bg-[#151515] p-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-semibold text-white">
                Select payout account
              </Text>

              <Pressable
                onPress={() =>
                  setBankSelectorOpen(
                    false,
                  )
                }
                className="h-8 w-8 items-center justify-center rounded-lg"
              >
                <Text className="text-xl text-white/40">
                  ×
                </Text>
              </Pressable>
            </View>

            <ScrollView
              className="mt-4"
              showsVerticalScrollIndicator={
                false
              }
            >
              {bankAccounts?.length ? (
                bankAccounts.map(
                  (
                    account: any,
                  ) => {
                    const accountId =
                      String(
                        account.id,
                      );

                    const selected =
                      String(
                        selectedBankId,
                      ) ===
                      accountId;

                    return (
                      <Pressable
                        key={
                          account.id
                        }
                        onPress={() => {
                          setSelectedBankId(
                            accountId,
                          );
                          setBankSelectorOpen(
                            false,
                          );
                        }}
                        className={`mb-2 rounded-xl border p-4 ${
                          selected
                            ? "border-[#FFD84D]/40 bg-[#FFD84D]/10"
                            : "border-white/[0.08] bg-white/[0.025]"
                        }`}
                      >
                        <Text className="text-sm font-semibold text-white">
                          {getBankName(
                            account,
                          )}
                        </Text>

                        <Text className="mt-1 text-xs text-white/40">
                          ••••
                          {getLastFour(
                            account,
                          )}
                        </Text>
                      </Pressable>
                    );
                  },
                )
              ) : (
                <View className="items-center py-8">
                  <Text className="text-sm text-white/40">
                    No payout accounts
                    available.
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* REVENUE SOURCE DETAILS */}

      <Modal
        visible={
          !!selectedRevenueSource
        }
        transparent
        animationType="slide"
        onRequestClose={() =>
          setSelectedRevenueSource(
            null,
          )
        }
      >
        <View className="flex-1 justify-end bg-black/70">
          <View className="rounded-t-2xl border border-white/[0.08] bg-[#151515] p-5">
            <Text className="text-base font-semibold text-white">
              {selectedRevenueSource?.name}
            </Text>

            <Text className="mt-2 text-xs leading-5 text-white/40">
              Revenue source details
              and performance will
              appear here.
            </Text>

            <Pressable
              onPress={() =>
                setSelectedRevenueSource(
                  null,
                )
              }
              className="mt-5 h-10 items-center justify-center rounded-xl bg-[#FFD84D] active:bg-[#FFE066]"
            >
              <Text className="text-xs font-semibold text-black">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* PAYOUT DETAILS */}

      <Modal
        visible={
          payoutDetailsOpen &&
          !!selectedPayout
        }
        transparent
        animationType="slide"
        onRequestClose={() =>
          setPayoutDetailsOpen(
            false,
          )
        }
      >
        <View className="flex-1 justify-end bg-black/70">
          <View className="max-h-[80%] rounded-t-2xl border border-white/[0.08] bg-[#151515] p-5">
            <Text className="text-base font-semibold text-white">
              Payout details
            </Text>

            <ScrollView className="mt-4">
              <Text className="rounded-xl bg-black/30 p-3 text-[10px] leading-4 text-white/40">
                {JSON.stringify(
                  selectedPayout,
                  null,
                  2,
                )}
              </Text>
            </ScrollView>

            <Pressable
              onPress={() =>
                setPayoutDetailsOpen(
                  false,
                )
              }
              className="mt-5 h-10 items-center justify-center rounded-xl bg-[#FFD84D] active:bg-[#FFE066]"
            >
              <Text className="text-xs font-semibold text-black">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* GOAL MODAL */}

      <Modal
        visible={goalModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setGoalModalOpen(
            false,
          )
        }
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-4">
          <View className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#151515] p-5">
            <Text className="text-base font-semibold text-white">
              Create earnings goal
            </Text>

            <Text className="mt-2 text-xs leading-5 text-white/40">
              Set a target for your
              Tribe monetization
              earnings.
            </Text>

            <Pressable
              onPress={() =>
                setGoalModalOpen(
                  false,
                )
              }
              className="mt-5 h-10 items-center justify-center rounded-xl bg-[#FFD84D] active:bg-[#FFE066]"
            >
              <Text className="text-xs font-semibold text-black">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}