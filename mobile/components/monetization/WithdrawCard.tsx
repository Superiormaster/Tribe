import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Loader2,
  LockKeyhole,
  Wallet,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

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

  onWithdraw?: (amount: number) => void;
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
  return account.bankName || "Bank account";
}

function getAccountName(account: BankAccount) {
  return account.accountName || "";
}

function getAccountNumber(account: BankAccount) {
  return account.accountNumber || "";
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
  const [accountOpen, setAccountOpen] =
    useState(false);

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
    if (!canWithdraw || !onWithdraw) {
      return;
    }

    onWithdraw(numericAmount);
  };

  return (
    <View
      className={[
        "relative w-full overflow-hidden",
        "rounded-2xl border border-white/[0.08]",
        "bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Tribe accent */}
      <View
        pointerEvents="none"
        className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#FFD84D]/[0.06]"
      />

      <View className="relative">
        {/* Header */}
        <View className="flex-row items-start justify-between gap-4 border-b border-white/[0.07] px-4 py-4">
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFD84D]/10">
              <Wallet size={20} color="#FFD84D" />
            </View>

            <View className="flex-1">
              <Text className="text-base font-semibold text-white">
                Withdraw earnings
              </Text>

              <Text className="mt-1 text-xs text-white/40">
                Transfer your available Tribe earnings
              </Text>
            </View>
          </View>

          <View className="hidden flex-row items-center gap-1.5 rounded-lg bg-white/[0.04] px-2.5 py-1.5">
            <LockKeyhole
              size={14}
              color="rgba(255,255,255,0.30)"
            />

            <Text className="text-[10px] font-medium text-white/35">
              Secure payout
            </Text>
          </View>
        </View>

        <View className="p-4">
          {/* Balance */}
          <View className="rounded-2xl border border-[#FFD84D]/10 bg-[#FFD84D]/[0.04] p-4">
            <View className="flex-row items-center justify-between gap-4">
              <View className="flex-1">
                <Text className="text-xs text-white/40">
                  Available balance
                </Text>

                <Text className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                  {formatCurrency(
                    availableBalance,
                    currency
                  )}
                </Text>
              </View>

              <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                <CreditCard
                  size={20}
                  color="#FFD84D"
                />
              </View>
            </View>
          </View>

          {/* Amount */}
          <View className="mt-5">
            <View className="mb-2 flex-row items-center justify-between gap-3">
              <Text className="text-xs font-medium text-white/55">
                Withdrawal amount
              </Text>

              <Pressable
                onPress={setMaxAmount}
                disabled={
                  availableBalance <= 0 ||
                  submitting
                }
                className="active:opacity-70"
              >
                <Text
                  className={[
                    "text-[11px] font-semibold text-[#FFD84D]",
                    availableBalance <= 0 ||
                    submitting
                      ? "opacity-30"
                      : "",
                  ].join(" ")}
                >
                  Max
                </Text>
              </Pressable>
            </View>

            <View
              className={[
                "h-14 flex-row items-center rounded-xl",
                "border bg-white/[0.025]",
                amountError
                  ? "border-red-400/30"
                  : "border-white/[0.08]",
              ].join(" ")}
            >
              <Text className="pl-4 text-sm font-semibold text-white/40">
                {currency}
              </Text>

              <TextInput
                value={amount}
                onChangeText={handleAmountChange}
                placeholder="0.00"
                placeholderTextColor="rgba(255,255,255,0.15)"
                keyboardType="decimal-pad"
                autoComplete="off"
                editable={!loading && !submitting}
                className="h-full min-w-0 flex-1 px-3 text-lg font-semibold text-white"
              />
            </View>

            <View className="mt-2 flex-row items-start justify-between gap-3">
              <View className="min-h-4 flex-1">
                {amountError ? (
                  <View className="flex-row items-center gap-1.5">
                    <AlertCircle
                      size={14}
                      color="#F87171"
                    />

                    <Text className="flex-1 text-[11px] text-red-400">
                      {amountError}
                    </Text>
                  </View>
                ) : (
                  <Text className="text-[11px] text-white/30">
                    Minimum withdrawal:{" "}
                    {formatCurrency(
                      minimumWithdrawal,
                      currency
                    )}
                  </Text>
                )}
              </View>

              {numericAmount > 0 &&
                !amountError && (
                  <Text className="text-[11px] text-white/30">
                    Remaining:{" "}
                    {formatCurrency(
                      Math.max(
                        0,
                        availableBalance -
                          numericAmount
                      ),
                      currency
                    )}
                  </Text>
                )}
            </View>
          </View>

          {/* Bank account */}
          <View className="mt-5">
            <View className="mb-2 flex-row items-center justify-between gap-3">
              <Text className="text-xs font-medium text-white/55">
                Payout account
              </Text>

              {onAddBankAccount && (
                <Pressable
                  onPress={onAddBankAccount}
                  disabled={submitting}
                  className="active:opacity-70"
                >
                  <Text
                    className={[
                      "text-[11px] font-semibold text-[#FFD84D]",
                      submitting
                        ? "opacity-30"
                        : "",
                    ].join(" ")}
                  >
                    Add account
                  </Text>
                </Pressable>
              )}
            </View>

            {bankAccounts.length === 0 ? (
              <Pressable
                onPress={onAddBankAccount}
                disabled={
                  !onAddBankAccount ||
                  submitting
                }
                className={[
                  "w-full flex-row items-center gap-3 rounded-xl",
                  "border border-dashed border-white/[0.12]",
                  "bg-white/[0.02] p-4",
                  "active:border-[#FFD84D]/25 active:bg-[#FFD84D]/[0.03]",
                  !onAddBankAccount ||
                  submitting
                    ? "opacity-50"
                    : "",
                ].join(" ")}
              >
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/[0.05]">
                  <Building2
                    size={16}
                    color="rgba(255,255,255,0.40)"
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <Text className="text-sm font-medium text-white">
                    Add a bank account
                  </Text>

                  <Text className="mt-1 text-xs text-white/35">
                    Add your payout details to
                    withdraw your earnings.
                  </Text>
                </View>

                <ArrowRight
                  size={16}
                  color="rgba(255,255,255,0.25)"
                />
              </Pressable>
            ) : (
              <View className="relative">
                <Pressable
                  onPress={() =>
                    setAccountOpen(
                      (value) => !value
                    )
                  }
                  disabled={submitting}
                  className={[
                    "w-full flex-row items-center gap-3 rounded-xl",
                    "border border-white/[0.08]",
                    "bg-white/[0.025] p-3.5",
                    "active:border-[#FFD84D]/25",
                    submitting
                      ? "opacity-60"
                      : "",
                  ].join(" ")}
                >
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                    <Building2
                      size={16}
                      color="#FFD84D"
                    />
                  </View>

                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-sm font-medium text-white"
                    >
                      {selectedAccount
                        ? getBankName(
                            selectedAccount
                          )
                        : "Select bank account"}
                    </Text>

                    {selectedAccount && (
                      <Text
                        numberOfLines={1}
                        className="mt-1 text-xs text-white/35"
                      >
                        {getAccountName(
                          selectedAccount
                        )}
                        {getAccountName(
                          selectedAccount
                        )
                          ? " • "
                          : ""}
                        {maskAccountNumber(
                          getAccountNumber(
                            selectedAccount
                          )
                        )}
                      </Text>
                    )}
                  </View>

                  <ChevronDown
                    size={16}
                    color="rgba(255,255,255,0.30)"
                    style={{
                      transform: [
                        {
                          rotate: accountOpen
                            ? "180deg"
                            : "0deg",
                        },
                      ],
                    }}
                  />
                </Pressable>

                {accountOpen && (
                  <View className="absolute left-0 right-0 top-14 z-20 overflow-hidden rounded-xl border border-white/[0.08] bg-[#171717] p-1.5">
                    {bankAccounts.map(
                      (account) => {
                        const selected =
                          selectedAccount?.id ===
                          account.id;

                        return (
                          <Pressable
                            key={account.id}
                            onPress={() => {
                              onSelectBankAccount?.(
                                account
                              );
                              setAccountOpen(false);
                            }}
                            className={[
                              "w-full flex-row items-center gap-3 rounded-lg p-3",
                              selected
                                ? "bg-[#FFD84D]/10"
                                : "active:bg-white/[0.05]",
                            ].join(" ")}
                          >
                            <View className="h-9 w-9 items-center justify-center rounded-lg bg-white/[0.05]">
                              <Building2
                                size={16}
                                color="rgba(255,255,255,0.50)"
                              />
                            </View>

                            <View className="min-w-0 flex-1">
                              <Text
                                numberOfLines={1}
                                className="text-xs font-medium text-white"
                              >
                                {getBankName(
                                  account
                                )}
                              </Text>

                              <Text
                                numberOfLines={1}
                                className="mt-1 text-[11px] text-white/30"
                              >
                                {getAccountName(
                                  account
                                )}
                                {getAccountName(
                                  account
                                )
                                  ? " • "
                                  : ""}
                                {maskAccountNumber(
                                  getAccountNumber(
                                    account
                                  )
                                )}
                              </Text>
                            </View>

                            {selected && (
                              <CheckCircle2
                                size={16}
                                color="#FFD84D"
                              />
                            )}
                          </Pressable>
                        );
                      }
                    )}
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Error */}
          {error && (
            <View className="mt-4 flex-row items-start gap-2.5 rounded-xl border border-red-400/10 bg-red-400/[0.05] p-3">
              <AlertCircle
                size={16}
                color="#F87171"
              />

              <Text className="flex-1 text-xs leading-5 text-red-300">
                {error}
              </Text>
            </View>
          )}

          {/* Success */}
          {success && (
            <View className="mt-4 flex-row items-start gap-2.5 rounded-xl border border-emerald-400/10 bg-emerald-400/[0.05] p-3">
              <CheckCircle2
                size={16}
                color="#34D399"
              />

              <Text className="flex-1 text-xs leading-5 text-emerald-300">
                {success}
              </Text>
            </View>
          )}

          {/* Submit */}
          <Pressable
            onPress={handleWithdraw}
            disabled={!canWithdraw}
            accessibilityRole="button"
            accessibilityLabel="Withdraw earnings"
            className={[
              "mt-5 h-12 w-full flex-row items-center justify-center gap-2 rounded-xl",
              canWithdraw
                ? "bg-[#FFD84D] active:bg-[#FFE066]"
                : "bg-white/[0.06] opacity-50",
            ].join(" ")}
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
                <Text className="text-sm font-semibold text-black">
                  Withdraw
                  {numericAmount > 0 &&
                    !amountError && (
                      <>
                        {" "}
                        {formatCurrency(
                          numericAmount,
                          currency
                        )}
                      </>
                    )}
                </Text>

                <ArrowRight
                  size={16}
                  color="#000000"
                />
              </>
            )}
          </Pressable>

          {/* Security note */}
          <View className="mt-4 flex-row items-start gap-2">
            <LockKeyhole
              size={12}
              color="rgba(255,255,255,0.25)"
            />

            <Text className="flex-1 text-[10px] leading-4 text-white/25">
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