import {
  ArrowDownToLine,
  Building2,
  ChevronRight,
  CreditCard,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import MonetizationHeader from "@/components/monetization/MonetizationHeader";

import { useWallet } from "@/hooks/monetization/useWallet";
import { usePayouts } from "@/hooks/monetization/usePayouts";
import { useTransactions } from "@/hooks/monetization/useTransactions";
import { useMonetization } from "@/hooks/monetization/useMonetization";

export default function MonetizationWalletScreen() {
  const { push, back } = useNavigation();

  const {
    wallet,
    bankAccounts,
    loading: walletLoading,
    withdrawing,
    error: walletError,
  } = useWallet();

  const {
    dashboard,
    currency,
  } = useMonetization();

  const {
    transactions,
    loading: transactionsLoading,
    refresh,
  } = useTransactions({
    currency,
    pageSize: 5,
  });

  const {
    payouts,
    loading: payoutsLoading,
  } = usePayouts({
    pageSize: 5,
  });

  const loading =
    walletLoading ||
    transactionsLoading ||
    payoutsLoading;

  const availableBalance =
    wallet?.availableBalance ??
    dashboard?.availableBalance ??
    0;

  const pendingBalance =
    wallet?.pendingBalance ??
    dashboard?.pendingBalance ??
    0;

  const totalEarnings =
    wallet?.lifetimeEarnings ??
    dashboard?.totalEarnings ??
    0;

  function formatMoney(amount: number) {
    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString()}`;
    }
  }

  function formatPayoutMoney(
    amount: number,
    payoutCurrency: string
  ) {
    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: payoutCurrency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${payoutCurrency} ${amount.toLocaleString()}`;
    }
  }

  function handleWithdraw() {
    if (
      withdrawing ||
      availableBalance <= 0
    ) {
      return;
    }

    push("/main/monetization/withdraw");
  }

  function handleRefresh() {
    if (!loading) {
      refresh();
    }
  }

  return (
    <View className="flex-1 bg-gray-200 dark:bg-[#0D0D0D]">
      <MonetizationHeader
        title="Creator Wallet"
        subtitle="Manage your available earnings, payouts and payment accounts."
        availableBalance={Number(availableBalance)}
        currency={currency}
        loading={loading}
        showBackButton
        onBack={back}
        onWithdraw={handleWithdraw}
        onWalletClick={() => {}}
        onSettings={() =>
          push("/main/monetization/settings")
        }
        onAnalytics={() =>
          push("/main/monetization/analytics")
        }
        onCoins={() =>
          push("/main/coins")
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pt-5 pb-10"
        showsVerticalScrollIndicator={false}
      >
        {/* Error */}
        {walletError && (
          <View className="mb-5 flex-row items-center justify-between gap-3 rounded-xl border border-red-400/10 bg-red-400/[0.04] px-4 py-3">
            <Text className="flex-1 text-xs text-red-400 dark:text-red-300">
              {walletError}
            </Text>

            <Pressable
              onPress={handleRefresh}
              disabled={loading}
              accessibilityRole="button"
              className="px-2 py-1"
            >
              <Text className="text-xs font-semibold text-red-400">
                Retry
              </Text>
            </Pressable>
          </View>
        )}

        {/* Balance overview */}
        <View className="rounded-2xl border border-white/[0.07] bg-white p-5 dark:bg-[#151515]">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-3">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/5 dark:bg-[#FFD84D]/10">
                <Wallet
                  size={16}
                  color="#FFD84D"
                />
              </View>

              <View>
                <Text className="text-sm font-semibold text-gray-700 dark:text-white">
                  Wallet balance
                </Text>

                <Text className="mt-0.5 text-[10px] text-gray-600 dark:text-white/30">
                  Creator earnings
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handleRefresh}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Refresh wallet"
              className="h-9 w-9 items-center justify-center rounded-lg dark:hover:bg-white/[0.04]"
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFD84D"
                />
              ) : (
                <RefreshCw
                  size={16}
                  color="#E5E7EB"
                />
              )}
            </Pressable>
          </View>

          <View className="mt-6 gap-3">
            <BalanceItem
              label="Available"
              value={formatMoney(
                Number(availableBalance)
              )}
              highlight
            />

            <BalanceItem
              label="Pending"
              value={formatMoney(
                Number(pendingBalance)
              )}
            />

            <BalanceItem
              label="Total earned"
              value={formatMoney(
                Number(totalEarnings)
              )}
            />
          </View>

          <Pressable
            onPress={handleWithdraw}
            disabled={
              withdrawing ||
              availableBalance <= 0
            }
            accessibilityRole="button"
            className="mt-5 h-11 flex-row items-center justify-center gap-2 rounded-xl bg-[#FFD84D] disabled:opacity-40"
          >
            {withdrawing ? (
              <ActivityIndicator
                size="small"
                color="#000000"
              />
            ) : (
              <ArrowDownToLine
                size={16}
                color="#000000"
              />
            )}

            <Text className="text-xs font-bold text-black">
              {withdrawing
                ? "Processing..."
                : "Withdraw"}
            </Text>
          </Pressable>
        </View>

        {/* Payout accounts */}
        <View className="mt-5 overflow-hidden rounded-2xl border border-white/[0.07] bg-white dark:bg-[#151515]">
          <View className="flex-row items-center justify-between gap-3 border-b border-white/[0.06] p-5">
            <View className="flex-1">
              <Text className="text-sm font-semibold text-gray-700 dark:text-white">
                Payout accounts
              </Text>

              <Text className="mt-1 text-xs text-gray-600 dark:text-white/30">
                Where your creator earnings are sent.
              </Text>
            </View>

            <Pressable
              onPress={() =>
                push("/main/monetization/bank-accounts")
              }
              accessibilityRole="button"
              className="flex-row items-center gap-1.5 rounded-lg bg-white/[0.04] px-3 py-2"
            >
              <Plus
                size={14}
                color="#FFFFFF"
              />

              <Text className="text-[10px] font-semibold text-gray-700 dark:text-white/60">
                Add bank account
              </Text>
            </Pressable>
          </View>

          <View className="p-5">
            {!bankAccounts ||
            bankAccounts.length === 0 ? (
              <View className="items-center rounded-xl border border-dashed border-white/[0.08] px-4 py-7">
                <Building2
                  size={24}
                  color="rgba(255,255,255,0.20)"
                />

                <Text className="mt-3 text-xs font-medium text-gray-600 dark:text-white/50">
                  No payout accounts yet
                </Text>

                <Text className="mt-1 text-center text-[10px] leading-5 text-gray-500 dark:text-white/25">
                  Add a bank account before requesting
                  a withdrawal.
                </Text>

                <Pressable
                  onPress={() =>
                    push("/main/monetization/bank-accounts")
                  }
                  className="mt-4 rounded-lg bg-[#FFD84D] px-4 py-2.5"
                >
                  <Text className="text-[10px] font-bold text-black">
                    Add bank account
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View className="gap-2">
                {bankAccounts.map(
                  (account: any) => (
                    <View
                      key={account.id}
                      className="flex-row items-center justify-between rounded-xl border border-white/[0.06] bg-gray-100 p-3 dark:bg-white/[0.02]"
                    >
                      <View className="min-w-0 flex-1 flex-row items-center gap-3">
                        <View className="h-9 w-9 items-center justify-center rounded-lg bg-gray-300 dark:bg-white/[0.05]">
                          <CreditCard
                            size={16}
                            color="rgba(255,255,255,0.50)"
                          />
                        </View>

                        <View className="min-w-0 flex-1">
                          <Text
                            numberOfLines={1}
                            className="text-xs font-semibold text-gray-700 dark:text-white"
                          >
                            {account.bankName ??
                              account.bank_name ??
                              "Bank account"}
                          </Text>

                          <Text className="mt-0.5 text-[10px] text-gray-600 dark:text-white/30">
                            ••••{" "}
                            {account.last4 ??
                              account.accountNumber?.slice(-4) ??
                              account.account_number?.slice(-4) ??
                              ""}
                          </Text>
                        </View>
                      </View>

                      <View className="ml-2 rounded-full bg-emerald-400/10 px-2 py-1">
                        <Text className="text-[9px] font-semibold text-emerald-400">
                          Payout account
                        </Text>
                      </View>
                    </View>
                  )
                )}
              </View>
            )}
          </View>
        </View>

        {/* Recent payouts */}
        <View className="mt-5 overflow-hidden rounded-2xl border border-white/[0.07] bg-white dark:bg-[#151515]">
          <View className="flex-row items-center justify-between border-b border-white/[0.06] p-5">
            <View>
              <Text className="text-sm font-semibold text-gray-700 dark:text-white">
                Recent payouts
              </Text>

              <Text className="mt-1 text-xs text-gray-600 dark:text-white/30">
                Your latest withdrawal activity.
              </Text>
            </View>

            <ArrowDownToLine
              size={16}
              color="rgba(255,255,255,0.20)"
            />
          </View>

          <View className="p-5">
            {payouts.length === 0 ? (
              <View className="items-center py-7">
                <ArrowDownToLine
                  size={24}
                  color="rgba(255,255,255,0.15)"
                />

                <Text className="mt-3 text-xs text-gray-500 dark:text-white/35">
                  No payouts yet
                </Text>
              </View>
            ) : (
              <View className="gap-2">
                {payouts
                  .slice(0, 5)
                  .map((payout: any) => (
                    <View
                      key={payout.id}
                      className="flex-row items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-gray-100 p-3 dark:bg-white/[0.02]"
                    >
                      <View className="min-w-0 flex-1">
                        <Text className="text-xs font-medium text-gray-700 dark:text-white">
                          {formatPayoutMoney(
                            Number(payout.amount ?? 0),
                            payout.currency ?? currency
                          )}
                        </Text>

                        <Text className="mt-1 text-[10px] capitalize text-gray-600 dark:text-white/25">
                          {payout.status ??
                            "Processing"}
                        </Text>
                      </View>

                      <Text
                        numberOfLines={1}
                        className="max-w-[45%] text-right text-[10px] text-gray-500 dark:text-white/25"
                      >
                        {payout.createdAt ??
                          payout.created_at ??
                          ""}
                      </Text>
                    </View>
                  ))}
              </View>
            )}
          </View>
        </View>

        {/* Transactions */}
        <Pressable
          onPress={() =>
            push("/main/monetization/transactions")
          }
          accessibilityRole="button"
          className="mt-5 flex-row items-center justify-between rounded-2xl border border-white/[0.07] bg-white p-5 dark:bg-[#151515]"
        >
          <View className="min-w-0 flex-1 pr-4">
            <Text className="text-sm font-semibold text-gray-700 dark:text-white">
              View transactions
            </Text>

            <Text className="mt-1 text-xs text-gray-600 dark:text-white/30">
              See all earnings and wallet activity.
            </Text>
          </View>

          <ChevronRight
            size={16}
            color="rgba(255,255,255,0.30)"
          />
        </Pressable>

        <View className="h-8" />
      </ScrollView>
    </View>
  );
}

function BalanceItem({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View
      className={[
        "rounded-xl border p-4",
        highlight
          ? "border-[#FFD84D]/10 bg-gray-200 dark:bg-[#FFD84D]/[0.035]"
          : "border-white/[0.06] bg-gray-100 dark:bg-white/[0.02]",
      ].join(" ")}
    >
      <Text className="text-[10px] uppercase tracking-wide text-gray-700 dark:text-white/25">
        {label}
      </Text>

      <Text
        className={[
          "mt-2 text-lg font-bold",
          highlight
            ? "text-yellow-600 dark:text-[#FFD84D]"
            : "text-gray-600 dark:text-white",
        ].join(" ")}
      >
        {value}
      </Text>
    </View>
  );
}