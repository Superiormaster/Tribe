// src/components/monetization/WithdrawCard.tsx

import {
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  LockKeyhole,
  Wallet,
} from "lucide-react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  BankAccount,
  MonetizationCurrency,
} from "@/utils/monetization/types/monetization";

interface WithdrawCardProps {
  availableBalance: number;
  currency?: MonetizationCurrency;
  minimumWithdrawal?: number;
  bankAccounts?: BankAccount[];
  selectedBankAccount?: BankAccount | null;

  loading?: boolean;
  submitting?: boolean;
  error?: string | null;
  success?: string | null;

  onWithdraw?: (
    amount: number,
    bankAccountId: number
  ) => void;
  onAddBankAccount?: () => void;
  onSelectBankAccount?: (
    account: BankAccount
  ) => void;

  className?: string;
}

function maskAccountNumber(
  accountNumber?: string | null
) {
  if (!accountNumber) return "••••••••";

  const value = String(accountNumber);

  if (value.length <= 4) {
    return value;
  }

  return `•••• ${value.slice(-4)}`;
}

function getBankName(account: BankAccount) {
  return account.bank_name || "Bank account";
}

function getAccountName(account: BankAccount) {
  return account.account_name || "";
}

function getAccountNumber(account: BankAccount) {
  return account.account_number || "";
}

export default function WithdrawCard({
  availableBalance,
  currency = "NGN",
  minimumWithdrawal = 0,
  bankAccounts = [],
  selectedBankAccount = null,
  loading = false,
  submitting = false,
  error = null,
  success = null,
  onWithdraw,
  onAddBankAccount,
  onSelectBankAccount,
  className = "",
}: WithdrawCardProps) {
  const [amount, setAmount] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);

  const selectedAccount =
    selectedBankAccount ??
    bankAccounts[0] ??
    null;

  const numericAmount = Number(amount);

  const amountError = useMemo(() => {
    if (!amount) return null;

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return "Enter a valid amount.";
    }

    if (numericAmount < minimumWithdrawal) {
      return `Minimum withdrawal is ${formatCurrency(
        minimumWithdrawal,
        currency
      )}.`;
    }

    if (numericAmount > availableBalance) {
      return "Amount exceeds your available balance.";
    }

    return null;
  }, [
    amount,
    numericAmount,
    minimumWithdrawal,
    availableBalance,
    currency,
  ]);

  const canWithdraw =
    numericAmount > 0 &&
    !amountError &&
    !!selectedAccount &&
    !submitting &&
    !loading;

  const setMaxAmount = () => {
    if (availableBalance <= 0) {
      setAmount("");
      return;
    }

    setAmount(
      Number(availableBalance).toFixed(2)
    );
  };

  const handleAmountChange = (value: string) => {
    if (value === "") {
      setAmount("");
      return;
    }

    if (!/^\d*\.?\d{0,2}$/.test(value)) {
      return;
    }

    setAmount(value);
  };

  const handleWithdraw = () => {
    if (
      !canWithdraw ||
      !onWithdraw ||
      !selectedAccount
    ) {
      return;
    }

    onWithdraw(
      numericAmount,
      selectedAccount.id
    );
  };

  return (
    <View
      className={`relative w-full overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.08] dark:bg-[#121212] ${className}`}
    >
      {/* Tribe accent */}

      <View
        pointerEvents="none"
        className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#FFD84D]/[0.06]"
      />

      <View className="relative">
        {/* Header */}

        <View className="flex-row items-start justify-between gap-4 border-b border-gray-200 px-4 py-4 dark:border-white/[0.07]">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
              <Wallet
                size={20}
                color="#CA8A04"
              />
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-base font-semibold text-gray-800 dark:text-white">
                Withdraw earnings
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-white/40">
                Transfer your available Tribe earnings
              </Text>
            </View>
          </View>

          <View className="hidden flex-row items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1.5 dark:bg-white/[0.04]">
            <LockKeyhole
              size={14}
              color="#9CA3AF"
            />

            <Text className="text-[10px] font-medium text-gray-500 dark:text-white/35">
              Secure payout
            </Text>
          </View>
        </View>

        <View className="p-4">
          {/* Balance */}

          <View className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4 dark:border-[#FFD84D]/10 dark:bg-[#FFD84D]/[0.04]">
            <View className="flex-row items-center justify-between gap-4">
              <View className="flex-1">
                <Text className="text-xs text-gray-500 dark:text-white/40">
                  Available balance
                </Text>

                <Text className="mt-1.5 text-2xl font-bold tracking-tight text-gray-800 dark:text-white">
                  {formatCurrency(
                    availableBalance,
                    currency
                  )}
                </Text>
              </View>

              <View className="h-10 w-10 items-center justify-center rounded-xl bg-yellow-100 dark:bg-[#FFD84D]/10">
                <CreditCard
                  size={20}
                  color="#CA8A04"
                />
              </View>
            </View>
          </View>

          {/* Withdrawal notices */}

          <View className="mt-3 gap-3">
            {/* Processing notice */}

            <View className="flex-row items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3 dark:border-blue-400/15 dark:bg-blue-400/[0.05]">
              <View className="mt-0.5 h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-400/10">
                <LockKeyhole
                  size={16}
                  color="#2563EB"
                />
              </View>

              <View className="min-w-0 flex-1">
                <Text className="text-xs font-semibold text-blue-800 dark:text-blue-200">
                  Withdrawal processing: up to 7 days
                </Text>

                <Text className="mt-1 text-[11px] leading-5 text-blue-700 dark:text-blue-200/70">
                  Tribe will respond to your withdrawal request within seven days.
                  Requests are reviewed before processing. Submitting a request
                  does not guarantee immediate payment or mean the funds have
                  already reached your bank account.
                </Text>
              </View>
            </View>

            {/* Exchange rate notice */}

            <View className="flex-row items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-400/15 dark:bg-amber-400/[0.04]">
              <View className="mt-0.5 h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-400/10">
                <CreditCard
                  size={16}
                  color="#B45309"
                />
              </View>

              <View className="min-w-0 flex-1">
                <Text className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                  Exchange-rate notice
                </Text>

                <Text className="mt-1 text-[11px] leading-5 text-amber-700 dark:text-amber-200/70">
                  Your displayed available balance may change when the applicable
                  exchange rate changes. If currency conversion applies to your
                  payout, the final amount received may differ from the estimate
                  shown when you submit your request.
                </Text>
              </View>
            </View>
          </View>

          {/* Amount */}

          <View className="mt-5">
            <View className="mb-2 flex-row items-center justify-between gap-3">
              <Text className="text-xs font-medium text-gray-600 dark:text-white/55">
                Withdrawal amount
              </Text>

              <Pressable
                onPress={setMaxAmount}
                disabled={
                  availableBalance <= 0 ||
                  submitting
                }
                className="py-1"
              >
                <Text
                  className={`text-[11px] font-semibold ${
                    availableBalance <= 0 || submitting
                      ? "text-gray-400 opacity-40"
                      : "text-yellow-600 dark:text-[#FFD84D]"
                  }`}
                >
                  Max
                </Text>
              </Pressable>
            </View>

            <View
              className={`h-14 flex-row items-center rounded-xl border bg-gray-50 dark:bg-white/[0.025] ${
                amountError
                  ? "border-red-300 dark:border-red-400/30"
                  : "border-gray-200 dark:border-white/[0.08]"
              }`}
            >
              <Text className="pl-4 text-sm font-semibold text-gray-400 dark:text-white/40">
                {currency}
              </Text>

              <TextInput
                value={amount}
                onChangeText={handleAmountChange}
                placeholder="0.00"
                keyboardType="decimal-pad"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading && !submitting}
                placeholderTextColor="#9CA3AF"
                className="h-full min-w-0 flex-1 px-3 text-lg font-semibold text-gray-800 dark:text-white"
              />
            </View>

            <View className="mt-2 min-h-5 flex-row items-start justify-between gap-3">
              <View className="min-w-0 flex-1">
                {amountError ? (
                  <View className="flex-row items-center gap-1.5">
                    <AlertCircle
                      size={14}
                      color="#EF4444"
                    />

                    <Text className="flex-1 text-[11px] text-red-500 dark:text-red-400">
                      {amountError}
                    </Text>
                  </View>
                ) : (
                  <Text className="text-[11px] text-gray-400 dark:text-white/30">
                    Minimum withdrawal:{" "}
                    {formatCurrency(
                      minimumWithdrawal,
                      currency
                    )}
                  </Text>
                )}
              </View>

              {numericAmount > 0 && !amountError ? (
                <Text className="text-right text-[11px] text-gray-400 dark:text-white/30">
                  Remaining:{" "}
                  {formatCurrency(
                    Math.max(
                      0,
                      availableBalance - numericAmount
                    ),
                    currency
                  )}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Bank account */}

          <View className="mt-5">
            <View className="mb-2 flex-row items-center justify-between gap-3">
              <Text className="text-xs font-medium text-gray-600 dark:text-white/55">
                Payout account
              </Text>

              {onAddBankAccount ? (
                <Pressable
                  onPress={onAddBankAccount}
                  disabled={submitting}
                  className="py-1"
                >
                  <Text className="text-[11px] font-semibold text-yellow-600 dark:text-[#FFD84D]">
                    Add account
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {bankAccounts.length === 0 ? (
              <Pressable
                onPress={onAddBankAccount}
                disabled={
                  !onAddBankAccount ||
                  submitting
                }
                className="flex-row items-center gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 dark:border-white/[0.12] dark:bg-white/[0.02]"
              >
                <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/[0.05]">
                  <Building2
                    size={16}
                    color="#9CA3AF"
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <Text className="text-sm font-medium text-gray-800 dark:text-white">
                    Add a bank account
                  </Text>

                  <Text className="mt-1 text-xs text-gray-500 dark:text-white/35">
                    Add your payout details to withdraw
                    your earnings.
                  </Text>
                </View>

                <ArrowRight
                  size={16}
                  color="#9CA3AF"
                />
              </Pressable>
            ) : (
              <View className="relative">
                {/* Selected account */}

                <Pressable
                  onPress={() =>
                    setAccountOpen((value) => !value)
                  }
                  disabled={submitting}
                  className="flex-row items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.025]"
                >
                  <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
                    <Building2
                      size={16}
                      color="#CA8A04"
                    />
                  </View>

                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-sm font-medium text-gray-800 dark:text-white"
                    >
                      {selectedAccount
                        ? getBankName(selectedAccount)
                        : "Select bank account"}
                    </Text>

                    {selectedAccount ? (
                      <Text
                        numberOfLines={1}
                        className="mt-1 text-xs text-gray-500 dark:text-white/35"
                      >
                        {getAccountName(selectedAccount)}
                        {getAccountName(selectedAccount)
                          ? " • "
                          : ""}
                        {maskAccountNumber(
                          getAccountNumber(selectedAccount)
                        )}
                      </Text>
                    ) : null}
                  </View>

                  <View
                    style={{
                      transform: [
                        {
                          rotate: accountOpen
                            ? "180deg"
                            : "0deg",
                        },
                      ],
                    }}
                  >
                    <ChevronDown
                      size={16}
                      color="#9CA3AF"
                    />
                  </View>
                </Pressable>

                {/* Account dropdown */}

                {accountOpen ? (
                  <View className="mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl dark:border-white/[0.08] dark:bg-[#171717]">
                    <ScrollView
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                      style={{ maxHeight: 192 }}
                    >
                      {bankAccounts.map((account) => {
                        const selected =
                          selectedAccount?.id === account.id;

                        const bankName =
                          account.bank_name || "Bank";

                        const lastFour =
                          account.account_number?.slice(-4) || "";

                        return (
                          <Pressable
                            key={account.id}
                            onPress={() => {
                              onSelectBankAccount?.(account);
                              setAccountOpen(false);
                            }}
                            className={`flex-row items-center gap-3 rounded-lg p-3 ${
                              selected
                                ? "bg-yellow-50 dark:bg-[#FFD84D]/10"
                                : "bg-transparent"
                            }`}
                          >
                            <View className="h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-white/[0.05]">
                              <Building2
                                size={16}
                                color="#9CA3AF"
                              />
                            </View>

                            <View className="min-w-0 flex-1">
                              <Text
                                numberOfLines={1}
                                className="text-sm font-semibold text-gray-800 dark:text-white"
                              >
                                {bankName}
                              </Text>

                              <Text
                                numberOfLines={1}
                                className="mt-1 text-xs text-gray-500 dark:text-white/40"
                              >
                                {getAccountName(account) ||
                                  "Account holder"}
                              </Text>

                              <Text className="mt-1 text-[11px] text-gray-500 dark:text-white/30">
                                •••• {lastFour}
                              </Text>
                            </View>

                            {selected ? (
                              <CheckCircle2
                                size={16}
                                color="#CA8A04"
                              />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}
              </View>
            )}
          </View>

          {/* Error message */}

          {error ? (
            <View className="mt-4 flex-row items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-400/10 dark:bg-red-400/[0.05]">
              <AlertCircle
                size={16}
                color="#EF4444"
                style={{ marginTop: 2 }}
              />

              <Text className="flex-1 text-xs leading-5 text-red-600 dark:text-red-300">
                {error}
              </Text>
            </View>
          ) : null}

          {/* Success message */}

          {success ? (
            <View className="mt-4 flex-row items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-400/10 dark:bg-emerald-400/[0.05]">
              <CheckCircle2
                size={16}
                color="#059669"
                style={{ marginTop: 2 }}
              />

              <Text className="flex-1 text-xs leading-5 text-emerald-600 dark:text-emerald-300">
                {success}
              </Text>
            </View>
          ) : null}

          {/* Submit */}

          <Pressable
            onPress={handleWithdraw}
            disabled={!canWithdraw}
            className={`mt-5 h-12 flex-row items-center justify-center gap-2 rounded-xl ${
              canWithdraw
                ? "bg-[#FFD84D]"
                : "bg-gray-100 dark:bg-white/[0.06]"
            }`}
          >
            {submitting ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#000000"
                />

                <Text className="text-sm font-semibold text-black">
                  Processing withdrawal...
                </Text>
              </>
            ) : (
              <>
                <Text
                  className={`text-sm font-semibold ${
                    canWithdraw
                      ? "text-black"
                      : "text-gray-400 dark:text-white/25"
                  }`}
                >
                  Withdraw
                  {numericAmount > 0 && !amountError
                    ? ` ${formatCurrency(
                        numericAmount,
                        currency
                      )}`
                    : ""}
                </Text>

                <ArrowRight
                  size={16}
                  color={
                    canWithdraw
                      ? "#000000"
                      : "#9CA3AF"
                  }
                />
              </>
            )}
          </Pressable>

          {/* Security note */}

          <View className="mt-4 flex-row items-start gap-2">
            <LockKeyhole
              size={12}
              color="#9CA3AF"
              style={{ marginTop: 2 }}
            />

            <Text className="flex-1 text-[10px] leading-4 text-gray-400 dark:text-white/25">
              Withdrawals are processed securely. Make
              sure your payout account details are
              correct before confirming.
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}