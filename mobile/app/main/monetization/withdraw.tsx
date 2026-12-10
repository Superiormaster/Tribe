import {
  useCallback,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import { useMonetization } from "@/hooks/monetization/useMonetization";
import { useWallet } from "@/hooks/monetization/useWallet";
import { useWithdraw } from "@/hooks/monetization/useWithdraw";
import { usePayouts } from "@/hooks/monetization/usePayouts";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  BankAccount,
} from "@/utils/monetization/types/monetization";

function maskAccountNumber(value?: string | null) {
  if (!value) return "••••••••";

  const number = String(value);

  return number.length <= 4
    ? number
    : `•••• ${number.slice(-4)}`;
}

function getBankAccountDetails(account: BankAccount) {
  // Supports both native camelCase and backend snake_case fields.
  const data = account as BankAccount & {
    bank_name?: string;
    account_name?: string;
    account_number?: string;
    is_default?: boolean;
  };

  return {
    bankName: data.bankName ?? data.bank_name ?? "Bank account",
    accountName: data.accountName ?? data.account_name ?? "",
    accountNumber: data.accountNumber ?? data.account_number ?? "",
    isDefault: data.isDefault ?? data.is_default ?? false,
  };
}

function getPayoutStatus(status?: string) {
  switch ((status ?? "").toLowerCase()) {
    case "completed":
      return {
        label: "Completed",
        textClass: "text-emerald-400",
        backgroundClass: "bg-emerald-500/15",
      };

    case "failed":
      return {
        label: "Failed",
        textClass: "text-red-400",
        backgroundClass: "bg-red-500/15",
      };

    case "cancelled":
      return {
        label: "Cancelled",
        textClass: "text-white/50",
        backgroundClass: "bg-white/10",
      };

    case "processing":
      return {
        label: "Processing",
        textClass: "text-blue-400",
        backgroundClass: "bg-blue-500/15",
      };

    default:
      return {
        label: "Pending",
        textClass: "text-amber-400",
        backgroundClass: "bg-amber-500/15",
      };
  }
}

export default function PayoutsScreen() {
  const { back, push } = useNavigation();

  const {
    currency,
    dashboard,
    refresh: refreshDashboard,
  } = useMonetization();

  const {
    wallet,
    bankAccounts,
    loading: walletLoading,
    withdrawing: walletWithdrawing,
    error: walletError,
    withdrawalError,
    refresh: refreshWallet,
  } = useWallet();

  const {
    withdrawing,
    success: withdrawalSuccess,
    error: withdrawalSubmitError,
    submitWithdrawal,
  } = useWithdraw();

  const {
    payouts,
    count: payoutCount,
    loading: payoutsLoading,
    error: payoutsError,
    refresh: refreshPayouts,
  } = usePayouts({ pageSize: 10 });

  const [amount, setAmount] = useState("");
  const [selectedBankId, setSelectedBankId] =
    useState<string | null>(null);
  const [bankPickerOpen, setBankPickerOpen] =
    useState(false);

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

  const minimumWithdrawal =
    dashboard?.minimumWithdrawal ?? 0;

  const selectedBankAccount =
    bankAccounts?.find(
      (account: BankAccount) =>
        String(account.id) === String(selectedBankId)
    ) ??
    bankAccounts?.find(
      (account: BankAccount) =>
        getBankAccountDetails(account).isDefault
    ) ??
    bankAccounts?.[0] ??
    null;

  const busy =
    walletLoading ||
    payoutsLoading ||
    withdrawing ||
    walletWithdrawing;

  const refresh = useCallback(async () => {
    await Promise.allSettled([
      refreshDashboard(),
      refreshWallet(),
      refreshPayouts(),
    ]);
  }, [
    refreshDashboard,
    refreshWallet,
    refreshPayouts,
  ]);

  const numericAmount = Number(amount);

  const amountError =
    amount.length === 0
      ? null
      : !Number.isFinite(numericAmount) ||
          numericAmount <= 0
        ? "Enter a valid withdrawal amount."
        : numericAmount < minimumWithdrawal
          ? `Minimum withdrawal: ${formatCurrency(
              minimumWithdrawal,
              currency
            )}`
          : numericAmount > availableBalance
            ? "The amount exceeds your available balance."
            : null;

  const handleWithdraw = async () => {
    if (busy) return;

    if (!selectedBankAccount) {
      Alert.alert(
        "Payout account required",
        "Add or select a bank account before withdrawing."
      );
      return;
    }

    if (amountError || numericAmount <= 0) {
      Alert.alert(
        "Check withdrawal amount",
        amountError ?? "Enter a valid amount."
      );
      return;
    }

    const result = await submitWithdrawal({
      amount: numericAmount,
      bankAccountId: selectedBankAccount.id,
      currency: "NGN",
    });

    if (result) {
      setAmount("");
      setBankPickerOpen(false);

      await refresh();

      Alert.alert(
        "Withdrawal submitted",
        "Your withdrawal request was submitted successfully."
      );
    }
  };

  const setMaxAmount = () => {
    if (availableBalance > 0 && !busy) {
      setAmount(Number(availableBalance).toFixed(2));
    }
  };

  return (
    <View className="flex-1 bg-[#0D0D0D]">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-10 pt-5"
        refreshControl={
          <RefreshControl
            refreshing={busy}
            onRefresh={() => void refresh()}
            tintColor="#FFD84D"
          />
        }
        keyboardShouldPersistTaps="handled"
      >
        {/* Page header */}
        <View className="mb-6 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center">
            <Pressable
              onPress={back}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              className="mr-3 h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]"
            >
              <Text className="text-xl text-white">‹</Text>
            </Pressable>

            <View className="flex-1">
              <Text className="text-xl font-bold text-white">
                Payouts
              </Text>

              <Text className="mt-1 text-xs text-white/40">
                Manage withdrawals and payout history.
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => void refresh()}
            disabled={busy}
            accessibilityRole="button"
            className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2"
          >
            {busy ? (
              <ActivityIndicator color="#FFD84D" size="small" />
            ) : (
              <Text className="text-xs font-semibold text-[#FFD84D]">
                Refresh
              </Text>
            )}
          </Pressable>
        </View>

        {/* Wallet summary */}
        <View className="mb-5 overflow-hidden rounded-2xl border border-[#FFD84D]/20 bg-[#121212] p-5">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-medium uppercase tracking-wide text-white/40">
                Tribe wallet
              </Text>

              <Text className="mt-1 text-sm font-medium text-white">
                Creator earnings
              </Text>
            </View>

            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFD84D]/10">
              <Text className="text-xl text-[#FFD84D]">
                ₿
              </Text>
            </View>
          </View>

          <Text className="mt-6 text-xs text-white/40">
            Available balance
          </Text>

          <Text className="mt-1 text-3xl font-bold text-white">
            {formatCurrency(availableBalance, currency)}
          </Text>

          <View className="mt-5 flex-row">
            <View className="mr-3 flex-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
              <Text className="text-[10px] font-medium uppercase tracking-wide text-white/35">
                Pending
              </Text>

              <Text className="mt-2 text-sm font-semibold text-white">
                {formatCurrency(pendingBalance, currency)}
              </Text>
            </View>

            <View className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
              <Text className="text-[10px] font-medium uppercase tracking-wide text-white/35">
                Total earned
              </Text>

              <Text className="mt-2 text-sm font-semibold text-white">
                {formatCurrency(totalEarnings, currency)}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() =>
              push("/main/monetization/transactions")
            }
            accessibilityRole="button"
            className="mt-4 items-center rounded-xl border border-white/10 bg-white/[0.03] py-3"
          >
            <Text className="text-xs font-semibold text-white/70">
              View transactions
            </Text>
          </Pressable>
        </View>

        {/* Withdrawal form */}
        <View className="mb-5 rounded-2xl border border-white/[0.08] bg-[#121212] p-4">
          <Text className="text-base font-semibold text-white">
            Withdraw earnings
          </Text>

          <Text className="mt-1 text-xs leading-5 text-white/40">
            Transfer your available earnings to your payout account.
          </Text>

          <View className="mt-5 rounded-xl border border-[#FFD84D]/10 bg-[#FFD84D]/[0.04] p-4">
            <Text className="text-xs text-white/40">
              Available to withdraw
            </Text>

            <Text className="mt-1 text-2xl font-bold text-white">
              {formatCurrency(availableBalance, currency)}
            </Text>
          </View>

          {/* Withdrawal amount */}
          <View className="mt-5">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-xs font-medium text-white/60">
                Withdrawal amount
              </Text>

              <Pressable
                onPress={setMaxAmount}
                disabled={availableBalance <= 0 || busy}
              >
                <Text className="text-xs font-semibold text-[#FFD84D]">
                  Max
                </Text>
              </Pressable>
            </View>

            <View className="flex-row items-center rounded-xl border border-white/10 bg-white/[0.03] px-4">
              <Text className="mr-3 text-xs font-semibold text-white/40">
                {currency}
              </Text>

              <TextInput
                value={amount}
                onChangeText={(value) => {
                  if (/^\d*\.?\d{0,2}$/.test(value)) {
                    setAmount(value);
                  }
                }}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="#555555"
                editable={!busy}
                className="h-14 flex-1 text-lg font-semibold text-white"
              />
            </View>

            {amountError ? (
              <Text className="mt-2 text-xs text-red-400">
                {amountError}
              </Text>
            ) : (
              <Text className="mt-2 text-[11px] text-white/35">
                Minimum withdrawal:{" "}
                {formatCurrency(minimumWithdrawal, currency)}
              </Text>
            )}
          </View>

          {/* Bank account selector */}
          <View className="mt-5">
            <Text className="mb-2 text-xs font-medium text-white/60">
              Payout account
            </Text>

            {bankAccounts?.length ? (
              <>
                <Pressable
                  onPress={() =>
                    setBankPickerOpen((value) => !value)
                  }
                  disabled={busy}
                  accessibilityRole="button"
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <Text className="text-sm font-semibold text-white">
                    {selectedBankAccount
                      ? getBankAccountDetails(selectedBankAccount).bankName
                      : "Select bank account"}
                  </Text>

                  <Text className="mt-1 text-xs text-white/40">
                    {selectedBankAccount
                      ? getBankAccountDetails(selectedBankAccount).accountName
                      : ""}
                    {selectedBankAccount &&
                    getBankAccountDetails(selectedBankAccount).accountName
                      ? " • "
                      : ""}
                    {maskAccountNumber(
                      selectedBankAccount
                        ? getBankAccountDetails(selectedBankAccount).accountNumber
                        : ""
                    )}
                  </Text>

                  <Text className="mt-2 text-[10px] font-semibold text-[#FFD84D]">
                    {bankPickerOpen
                      ? "Close account list"
                      : "Choose another account"}
                  </Text>
                </Pressable>

                {bankPickerOpen && (
                  <View className="mt-2 rounded-xl border border-white/10 bg-[#181818] p-2">
                    {bankAccounts.map((account: BankAccount) => {
                      const details = getBankAccountDetails(account);
                      const isSelected =
                        String(account.id) ===
                        String(selectedBankAccount?.id);

                      return (
                        <Pressable
                          key={String(account.id)}
                          onPress={() => {
                            setSelectedBankId(String(account.id));
                            setBankPickerOpen(false);
                          }}
                          className="rounded-lg p-3"
                        >
                          <Text className="text-sm font-medium text-white">
                            {details.bankName}
                          </Text>

                          <Text className="mt-1 text-xs text-white/40">
                            {details.accountName} •{" "}
                            {maskAccountNumber(details.accountNumber)}
                          </Text>

                          {isSelected && (
                            <Text className="mt-1 text-[10px] font-semibold text-[#FFD84D]">
                              Selected
                            </Text>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </>
            ) : (
              <View className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-4">
                <Text className="text-sm font-medium text-white">
                  No bank account added
                </Text>

                <Text className="mt-1 text-xs leading-5 text-white/40">
                  Add a payout account before submitting a withdrawal.
                </Text>

                <Pressable
                  onPress={() =>
                    push("/main/monetization/settings")
                  }
                  className="mt-3 self-start rounded-lg bg-[#FFD84D] px-4 py-2.5"
                >
                  <Text className="text-xs font-bold text-black">
                    Add bank account
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Withdrawal errors */}
          {(withdrawalSubmitError ||
            withdrawalError ||
            walletError) && (
            <Text className="mt-4 text-xs leading-5 text-red-400">
              {withdrawalSubmitError ??
                withdrawalError ??
                walletError}
            </Text>
          )}

          {/* Withdrawal success */}
          {withdrawalSuccess && (
            <Text className="mt-4 text-xs leading-5 text-emerald-400">
              Your withdrawal request was submitted.
            </Text>
          )}

          {/* Submit withdrawal */}
          <Pressable
            onPress={() => void handleWithdraw()}
            disabled={
              busy ||
              !selectedBankAccount ||
              numericAmount <= 0 ||
              !!amountError
            }
            accessibilityRole="button"
            className={`mt-5 h-12 flex-row items-center justify-center rounded-xl ${
              busy ||
              !selectedBankAccount ||
              numericAmount <= 0 ||
              !!amountError
                ? "bg-white/[0.07]"
                : "bg-[#FFD84D]"
            }`}
          >
            {withdrawing || walletWithdrawing ? (
              <>
                <ActivityIndicator color="#FFD84D" />

                <Text className="ml-2 text-sm font-semibold text-white">
                  Processing withdrawal...
                </Text>
              </>
            ) : (
              <Text
                className={`text-sm font-bold ${
                  !selectedBankAccount ||
                  numericAmount <= 0 ||
                  !!amountError
                    ? "text-white/30"
                    : "text-black"
                }`}
              >
                Withdraw
                {numericAmount > 0 && !amountError
                  ? ` ${formatCurrency(numericAmount, currency)}`
                  : ""}
              </Text>
            )}
          </Pressable>

          <Text className="mt-4 text-[10px] leading-4 text-white/30">
            Check your payout account details before confirming.
            A submitted request may still need to be reviewed or processed.
          </Text>
        </View>

        {/* Payout history */}
        <View className="rounded-2xl border border-white/[0.08] bg-[#121212] p-4">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-base font-semibold text-white">
                Payout history
              </Text>

              <Text className="mt-1 text-xs text-white/40">
                Review your withdrawal requests and payout statuses.
              </Text>
            </View>

            <Text className="rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[11px] text-white/50">
              {payoutCount}{" "}
              {payoutCount === 1 ? "payout" : "payouts"}
            </Text>
          </View>

          {payoutsLoading ? (
            <View className="items-center py-8">
              <ActivityIndicator color="#FFD84D" />

              <Text className="mt-3 text-xs text-white/40">
                Loading payouts...
              </Text>
            </View>
          ) : payoutsError ? (
            <View className="rounded-xl bg-red-500/[0.06] p-4">
              <Text className="text-xs leading-5 text-red-300">
                {payoutsError}
              </Text>

              <Pressable
                onPress={() => void refreshPayouts()}
                className="mt-3 self-start rounded-lg bg-white/[0.06] px-3 py-2"
              >
                <Text className="text-xs font-semibold text-white">
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : payouts.length === 0 ? (
            <View className="items-center rounded-xl border border-dashed border-white/10 px-4 py-8">
              <Text className="text-sm font-medium text-white/70">
                No payouts yet
              </Text>

              <Text className="mt-2 text-center text-xs leading-5 text-white/35">
                Your withdrawal history will appear here after you submit a request.
              </Text>
            </View>
          ) : (
            <View>
              {payouts.map((payout: any) => {
                const status = getPayoutStatus(payout.status);

                return (
                  <Pressable
                    key={String(payout.id ?? payout.reference)}
                    onPress={() =>
                      push(
                        `/main/monetization/payouts/${encodeURIComponent(
                          String(payout.id)
                        )}`
                      )
                    }
                    className="mb-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-4"
                  >
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 pr-3">
                        <Text className="text-sm font-semibold text-white">
                          {formatCurrency(
                            Number(
                              payout.amount ??
                              payout.sourceAmount ??
                              0
                            ),
                            payout.currency ?? currency
                          )}
                        </Text>

                        <Text className="mt-1 text-xs text-white/40">
                          {payout.createdAt
                            ? new Date(
                                payout.createdAt
                              ).toLocaleDateString()
                            : "Payout request"}
                        </Text>
                      </View>

                      <View
                        className={`rounded-lg px-2.5 py-1.5 ${status.backgroundClass}`}
                      >
                        <Text
                          className={`text-[10px] font-semibold ${status.textClass}`}
                        >
                          {status.label}
                        </Text>
                      </View>
                    </View>

                    {!!payout.reference && (
                      <Text className="mt-3 text-[10px] text-white/30">
                        Reference: {payout.reference}
                      </Text>
                    )}

                    <Text className="mt-3 text-[10px] font-semibold text-[#FFD84D]">
                      View payout details →
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* Payout notice */}
        <Text className="mt-4 text-center text-[10px] leading-5 text-white/30">
          Tribe will respond to withdrawal requests within seven days.
          Requests are reviewed before processing, and the response
          deadline is not a guarantee of bank settlement within that
          period. Where currency conversion applies, the final payout
          amount may change with the applicable exchange rate.
        </Text>
      </ScrollView>
    </View>
  );
}