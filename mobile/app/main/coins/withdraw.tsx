import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  ArrowLeft,
  Coins,
  Wallet,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import {
  getTribeCoinBalance,
  getTribeCoinWithdrawalLimits,
  withdrawTribeCoins,
} from "@/utils/monetization/services/monetization";

import type {
  TribeCoinBalance,
  TribeCoinWithdrawalResponse,
  TribeCoinWithdrawalLimits,
} from "@/utils/monetization/types/monetization";

type WithdrawalBalanceType =
  | "earnings"
  | "reward";

export default function TribeCoinWithdrawPage() {
  const { push } = useNavigation();

  const [balance, setBalance] =
    useState<TribeCoinBalance | null>(null);

  const [balanceType, setBalanceType] =
    useState<WithdrawalBalanceType>("earnings");

  const [withdrawalLimits, setWithdrawalLimits] =
    useState<TribeCoinWithdrawalLimits | null>(null);

  const [amount, setAmount] = useState("");

  const [loading, setLoading] = useState(true);

  const [withdrawing, setWithdrawing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<TribeCoinWithdrawalResponse | null>(
      null
    );

  /*
   * LOAD BALANCE AND WITHDRAWAL LIMITS
   */

  useEffect(() => {
    let mounted = true;

    async function loadBalance() {
      setLoading(true);
      setError(null);

      try {
        const [
          balanceData,
          limitsData,
        ] = await Promise.all([
          getTribeCoinBalance(),
          getTribeCoinWithdrawalLimits(),
        ]);

        if (!mounted) return;

        setBalance(balanceData);
        setWithdrawalLimits(limitsData);
      } catch (err: unknown) {
        if (!mounted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your Tribe Coin balance."
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadBalance();

    return () => {
      mounted = false;
    };
  }, []);

  /*
   * FORMAT CURRENCY
   */

  const formatMoney = (
    value: number | string,
    currency: string
  ) => {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(value));
    } catch {
      return `${currency} ${Number(value).toLocaleString()}`;
    }
  };

  /*
   * WITHDRAWABLE BALANCE
   */

  const withdrawableBalance = useMemo(() => {
    if (!balance) return 0;

    return Number(
      balanceType === "earnings"
        ? balance.earnings_balance ?? 0
        : balance.reward_balance ?? 0
    );
  }, [balance, balanceType]);

  const numericAmount = Number(amount || 0);

  const estimatedUsd =
    numericAmount > 0
      ? numericAmount * 0.007
      : 0;

  /*
   * MAX AMOUNT
   */

  function handleMax() {
    setAmount(String(withdrawableBalance));
    setError(null);
  }

  /*
   * WITHDRAWAL
   */

  async function handleWithdraw() {
    setError(null);
    setSuccess(null);

    if (!amount) {
      setError(
        "Enter the amount of TRBC you want to withdraw."
      );
      return;
    }

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setError(
        "Withdrawal amount must be greater than zero."
      );
      return;
    }

    if (
      numericAmount > withdrawableBalance
    ) {
      setError(
        "You do not have enough earned TRBC to withdraw."
      );
      return;
    }

    setWithdrawing(true);

    try {
      const response = await withdrawTribeCoins(
        amount,
        balanceType
      );

      setSuccess(response);
      setAmount("");

      const refreshed =
        await getTribeCoinBalance();

      setBalance(refreshed);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete the withdrawal."
      );
    } finally {
      setWithdrawing(false);
    }
  }

  /*
   * SUCCESS SCREEN
   */

  if (success) {
    const withdrawal = success.withdrawal;

    return (
      <ScrollView
        className="flex-1 bg-gray-200 dark:bg-[#090909]"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingVertical: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full self-center max-w-xl">
          <Pressable
            onPress={() => push("/main/coins")}
            className="mb-6 flex-row items-center gap-2 self-start active:opacity-60"
          >
            <ArrowLeft
              size={16}
              color="#9ca3af"
            />

            <Text className="text-xs text-gray-500 dark:text-white/50">
              Back to Tribe Coins
            </Text>
          </Pressable>

          <View className="rounded-2xl border border-gray-300 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
            <View className="mx-auto h-14 w-14 items-center justify-center rounded-full bg-indigo-500/10">
              <Wallet
                size={26}
                color="#6366f1"
              />
            </View>

            <Text className="mt-4 text-center text-xl font-semibold text-gray-800 dark:text-white">
              Withdrawal Successful
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-white/40">
              Your earned TRBC has been converted
              to your Tribe wallet.
            </Text>

            <View className="mt-6 gap-3 rounded-xl bg-gray-100 p-4 dark:bg-white/[0.04]">
              <Row
                label="TRBC withdrawn"
                value={`${Number(
                  withdrawal.trbc_amount
                ).toLocaleString()} TRBC`}
              />

              <Row
                label="USD value"
                value={`$${Number(
                  withdrawal.usd_amount
                ).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />

              <Row
                label="USD / NGN rate"
                value={`₦${Number(
                  withdrawal.usd_ngn_rate
                ).toLocaleString(undefined, {
                  maximumFractionDigits: 2,
                })}`}
              />

              <View className="my-2 border-t border-gray-200 dark:border-white/10" />

              <Row
                label="Added to wallet"
                value={`₦${Number(
                  withdrawal.wallet_amount
                ).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
                strong
              />
            </View>

            <Text
              numberOfLines={2}
              className="mt-4 text-center text-[10px] text-gray-400 dark:text-white/25"
            >
              Reference: {withdrawal.reference}
            </Text>

            <Pressable
              onPress={() => push("/main/coins")}
              className="mt-6 items-center rounded-xl bg-indigo-600 px-4 py-3 active:opacity-80"
            >
              <Text className="text-sm font-semibold text-white">
                Back to Tribe Coins
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    );
  }

  /*
   * MAIN WITHDRAWAL SCREEN
   */

  return (
    <ScrollView
      className="flex-1 bg-gray-200 dark:bg-[#090909]"
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 16,
        paddingVertical: 24,
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full pb-14 self-center max-w-xl">
        {/* BACK BUTTON */}

        <Pressable
          onPress={() => push("/main/coins")}
          className="mb-6 flex-row items-center gap-2 self-start active:opacity-60"
        >
          <ArrowLeft
            size={16}
            color="#9ca3af"
          />

          <Text className="text-xs text-gray-500 dark:text-white/50">
            Back to Tribe Coins
          </Text>
        </Pressable>

        {/* HEADER */}

        <View className="mb-6">
          <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-400">
            Tribe Economy
          </Text>

          <Text className="mt-1 text-2xl font-semibold text-gray-800 dark:text-white">
            Withdraw Tribe Coins
          </Text>

          <Text className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/35">
            Convert your earned TRBC into your
            real Tribe wallet balance.
          </Text>
        </View>

        {/* WITHDRAWABLE BALANCE */}

        <View className="rounded-2xl border border-gray-300 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-white/30">
                Withdrawable
              </Text>

              <View className="mt-2 flex-row items-center gap-2">
                <Coins
                  size={18}
                  color="#818cf8"
                />

                {loading ? (
                  <View className="h-7 w-28 rounded bg-gray-200 dark:bg-white/10" />
                ) : (
                  <Text className="text-2xl font-bold text-gray-800 dark:text-white">
                    {withdrawableBalance.toLocaleString()}

                    <Text className="ml-1 text-sm font-medium text-indigo-400">
                      {" "}TRBC
                    </Text>
                  </Text>
                )}
              </View>
            </View>

            <Pressable
              disabled={
                loading ||
                withdrawableBalance <= 0
              }
              onPress={handleMax}
              className="rounded-lg border border-indigo-500/30 px-3 py-2 active:bg-indigo-500/10 disabled:opacity-40"
            >
              <Text className="text-[11px] font-semibold text-indigo-500">
                MAX
              </Text>
            </Pressable>
          </View>

          <View className="mt-4 rounded-xl bg-indigo-500/5 p-3">
            <Text className="text-[11px] leading-5 text-gray-500 dark:text-white/40">
              Only <Text className="font-bold">earned TRBC</Text> can
              be withdrawn. Purchased TRBC cannot
              be converted into wallet money.
            </Text>
          </View>
        </View>

        {/* BALANCE TYPE */}

        <View className="mt-5 rounded-2xl border border-gray-300 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
          <Text className="text-sm font-semibold text-gray-800 dark:text-white">
            Select balance
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            Choose which TRBC balance you want
            to withdraw.
          </Text>

          <View className="mt-4 flex-row gap-3">
            {/* EARNINGS */}

            <Pressable
              onPress={() => {
                setBalanceType("earnings");
                setAmount("");
                setError(null);
              }}
              className={[
                "flex-1 rounded-xl border p-3",
                balanceType === "earnings"
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-gray-300 bg-gray-50 dark:border-white/10 dark:bg-white/[0.02]",
              ].join(" ")}
            >
              <Text className="text-xs font-semibold text-gray-800 dark:text-white">
                Earnings
              </Text>

              <Text className="mt-2 text-sm font-bold text-indigo-500">
                {Number(
                  balance?.earnings_balance ?? 0
                ).toLocaleString()} TRBC
              </Text>

              <Text className="mt-1 text-[10px] text-gray-500 dark:text-white/40">
                Challenge earnings
              </Text>
            </Pressable>

            {/* REWARDS */}

            <Pressable
              onPress={() => {
                setBalanceType("reward");
                setAmount("");
                setError(null);
              }}
              className={[
                "flex-1 rounded-xl border p-3",
                balanceType === "reward"
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-gray-300 bg-gray-50 dark:border-white/10 dark:bg-white/[0.02]",
              ].join(" ")}
            >
              <Text className="text-xs font-semibold text-gray-800 dark:text-white">
                Rewards
              </Text>

              <Text className="mt-2 text-sm font-bold text-indigo-500">
                {Number(
                  balance?.reward_balance ?? 0
                ).toLocaleString()} TRBC
              </Text>

              <Text className="mt-1 text-[10px] text-gray-500 dark:text-white/40">
                Eligible creator rewards
              </Text>
            </Pressable>
          </View>

          {balanceType === "reward" && (
            <Text className="mt-3 text-[11px] leading-5 text-amber-600 dark:text-amber-400">
              Reward withdrawals require active
              monetization.
            </Text>
          )}
        </View>

        {/* WITHDRAWAL FORM */}

        <View className="mt-5 rounded-2xl border border-gray-300 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
          <Text className="text-xs font-semibold text-gray-600 dark:text-white/60">
            TRBC amount
          </Text>

          <View className="mt-2 flex-row items-center rounded-xl border border-gray-300 bg-gray-50 px-4 dark:border-white/10 dark:bg-white/[0.04]">
            <TextInput
              value={amount}
              onChangeText={(value) => {
                setAmount(value);
                setError(null);
              }}
              placeholder="Enter amount"
              placeholderTextColor="#9ca3af"
              keyboardType="decimal-pad"
              editable={!withdrawing}
              className="flex-1 py-3 text-lg font-semibold text-gray-800 dark:text-white"
            />

            <Text className="text-xs font-semibold text-indigo-400">
              TRBC
            </Text>
          </View>

          {/* USD ESTIMATE */}

          <View className="mt-4 flex-row items-center justify-between">
            <Text className="text-xs text-gray-400 dark:text-white/30">
              Reference value
            </Text>

            <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
              $
              {estimatedUsd.toLocaleString(
                undefined,
                {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }
              )}
            </Text>
          </View>

          {/* MINIMUM WITHDRAWAL */}

          <View className="mt-3 flex-row items-center justify-between gap-3 rounded-xl bg-gray-100 px-3 py-3 dark:bg-white/[0.04]">
            <Text className="flex-1 text-xs text-gray-500 dark:text-white/40">
              Minimum withdrawal
            </Text>

            <Text className="text-sm font-semibold text-gray-700 dark:text-white/80">
              {withdrawalLimits
                ? formatMoney(
                    withdrawalLimits.minimum,
                    withdrawalLimits.currency
                  )
                : "Loading..."}
            </Text>
          </View>

          <Text className="mt-2 text-[10px] leading-5 text-gray-400 dark:text-white/25">
            Final amount is calculated using
            Tribe's current exchange rate when
            the withdrawal is processed.
          </Text>

          {/* ERROR */}

          {error && (
            <View className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3">
              <Text className="text-xs leading-5 text-red-500">
                {error}
              </Text>
            </View>
          )}

          {/* WITHDRAW BUTTON */}

          <Pressable
            onPress={handleWithdraw}
            disabled={
              withdrawing ||
              loading ||
              !amount ||
              !Number.isFinite(numericAmount) ||
              numericAmount <= 0 ||
              numericAmount > withdrawableBalance
            }
            className="mt-5 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 active:opacity-80 disabled:opacity-40"
          >
            {withdrawing ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#ffffff"
                />

                <Text className="text-sm font-semibold text-white">
                  Processing...
                </Text>
              </>
            ) : (
              <>
                <Wallet
                  size={17}
                  color="#ffffff"
                />

                <Text className="text-sm font-semibold text-white">
                  Withdraw TRBC
                </Text>
              </>
            )}
          </Pressable>
        </View>

        {/* HOW WITHDRAWAL WORKS */}

        <View className="mt-5 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <Text className="text-sm font-semibold text-gray-800 dark:text-white">
            How withdrawal works
          </Text>

          <View className="mt-4 gap-3">
            <Step
              number="1."
              text="You select earned TRBC."
            />

            <Step
              number="2."
              text="Tribe converts TRBC to USD using the fixed withdrawal value."
            />

            <Step
              number="3."
              text="The current exchange rate is applied."
            />

            <Step
              number="4."
              text="The resulting amount is added to your real Tribe wallet."
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

/*
 * SUCCESS RECEIPT ROW
 */

function Row({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between gap-4">
      <Text className="flex-1 text-xs text-gray-500 dark:text-white/40">
        {label}
      </Text>

      <Text
        className={
          strong
            ? "text-sm font-bold text-indigo-500"
            : "text-xs font-semibold text-gray-700 dark:text-white/70"
        }
      >
        {value}
      </Text>
    </View>
  );
}

/*
 * WITHDRAWAL INSTRUCTION
 */

function Step({
  number,
  text,
}: {
  number: string;
  text: string;
}) {
  return (
    <View className="flex-row items-start gap-2">
      <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
        {number}
      </Text>

      <Text className="flex-1 text-xs leading-5 text-gray-500 dark:text-white/40">
        {text}
      </Text>
    </View>
  );
}