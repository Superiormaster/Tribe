import React, {
  useMemo,
  useState,
} from "react";

import {
  ArrowRight,
  Gift,
  Megaphone,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import type {
  TribeCoinBalance,
  TribeCoinSpendRequest,
} from "@/utils/monetization/types/monetization";

interface TribeCoinSpendCardProps {
  balance: TribeCoinBalance | null;
  spending?: boolean;
  spendError?: string | null;
  onSpend: (
    payload: TribeCoinSpendRequest
  ) => Promise<unknown>;
  onClose?: () => void;
}

type SpendSource =
  | "boost"
  | "gift"
  | "premium"
  | "challenge";

const spendOptions = [
  {
    id: "boost" as const,
    title: "Boost content",
    description:
      "Use TRBC to increase visibility for eligible content.",
    icon: Megaphone,
  },
  {
    id: "gift" as const,
    title: "Send a gift",
    description:
      "Use TRBC to support another creator.",
    icon: Gift,
  },
  {
    id: "premium" as const,
    title: "Premium features",
    description:
      "Unlock eligible premium Tribe features.",
    icon: Sparkles,
  },
  {
    id: "challenge" as const,
    title: "Join a challenge",
    description:
      "Use TRBC for eligible Tribe challenges.",
    icon: Trophy,
  },
];

function formatAmount(amount: string) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return amount;
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

export default function TribeCoinSpendCard({
  balance,
  spending = false,
  spendError,
  onSpend,
  onClose,
}: TribeCoinSpendCardProps) {
  const [source, setSource] =
    useState<SpendSource | null>(null);

  const [amount, setAmount] =
    useState("");

  const [description, setDescription] =
    useState("");

  const selectedOption = useMemo(
    () =>
      spendOptions.find(
        (option) => option.id === source
      ),
    [source]
  );

  const numericAmount = Number(amount);

  const hasEnoughCoins =
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    numericAmount <=
      Number(balance?.total_balance ?? 0);

  const canSubmit =
    Boolean(source) &&
    numericAmount > 0 &&
    Number.isFinite(numericAmount) &&
    hasEnoughCoins &&
    !spending;

  async function handleSpend() {
    if (!source || !canSubmit) {
      return;
    }

    const payload: TribeCoinSpendRequest = {
      amount,
      source,
      ...(description.trim()
        ? {
            description:
              description.trim(),
          }
        : {}),
    };

    const result = await onSpend(payload);

    if (result) {
      setAmount("");
      setDescription("");
      setSource(null);
    }
  }

  return (
    <View className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111111]">
      <View className="flex-row items-center justify-between border-b border-white/[0.06] px-4 py-4">
        <View className="flex-row items-center gap-3">
          <View className="h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
            <Wallet
              size={18}
              color="#818CF8"
            />
          </View>

          <View>
            <Text className="text-sm font-semibold text-white">
              Spend TRBC
            </Text>

            <Text className="mt-1 text-[11px] text-white/30">
              Use your Tribe Coins inside Tribe
            </Text>
          </View>
        </View>

        {onClose && (
          <Pressable
            onPress={onClose}
            className="h-8 w-8 items-center justify-center rounded-lg"
            hitSlop={8}
          >
            <X
              size={17}
              color="#71717A"
            />
          </Pressable>
        )}
      </View>

      <View className="p-4">
        <View className="mb-5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
          <Text className="text-[10px] uppercase tracking-wider text-white/25">
            Available balance
          </Text>

          <View className="mt-1 flex-row items-baseline gap-2">
            <Text className="text-xl font-semibold text-white">
              {formatAmount(
                balance?.total_balance ?? "0"
              )}
            </Text>

            <Text className="text-xs font-medium text-indigo-400">
              TRBC
            </Text>
          </View>

          <View className="mt-2 flex-row gap-4">
            <Text className="text-[10px] text-white/30">
              Earned:{" "}
              {formatAmount(
                balance?.reward_balance ?? "0"
              )}
            </Text>

            <Text className="text-[10px] text-white/30">
              Purchased:{" "}
              {formatAmount(
                balance?.purchased_balance ?? "0"
              )}
            </Text>
          </View>
        </View>

        <Text className="mb-3 text-[11px] font-medium text-white/50">
          Choose what you want to spend on
        </Text>

        <View className="gap-2">
          {spendOptions.map((option) => {
            const Icon = option.icon;
            const active =
              source === option.id;

            return (
              <Pressable
                key={option.id}
                onPress={() =>
                  setSource(option.id)
                }
                className={[
                  "flex-row items-start gap-3 rounded-xl border p-3",
                  active
                    ? "border-indigo-400/30 bg-indigo-500/[0.08]"
                    : "border-white/[0.06] bg-white/[0.015]",
                ].join(" ")}
              >
                <View
                  className={[
                    "h-9 w-9 items-center justify-center rounded-lg",
                    active
                      ? "bg-indigo-500/15"
                      : "bg-white/[0.04]",
                  ].join(" ")}
                >
                  <Icon
                    size={17}
                    color={
                      active
                        ? "#818CF8"
                        : "#71717A"
                    }
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <Text className="text-xs font-medium text-white/75">
                    {option.title}
                  </Text>

                  <Text className="mt-1 text-[10px] leading-4 text-white/25">
                    {option.description}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {selectedOption && (
          <View className="mt-5 gap-4">
            <View>
              <Text className="mb-2 text-[11px] font-medium text-white/50">
                Amount
              </Text>

              <View className="flex-row items-center rounded-xl border border-white/[0.07] bg-white/[0.02] px-3">
                <TextInput
                  value={amount}
                  onChangeText={(value) =>
                    setAmount(
                      value.replace(
                        /[^0-9.]/g,
                        ""
                      )
                    )
                  }
                  keyboardType="decimal-pad"
                  placeholder="Enter TRBC amount"
                  placeholderTextColor="#3F3F46"
                  className="min-w-0 flex-1 py-3 text-sm text-white"
                />

                <Text className="text-xs font-semibold text-indigo-400">
                  TRBC
                </Text>
              </View>

              {amount &&
                numericAmount > 0 &&
                !hasEnoughCoins && (
                  <Text className="mt-2 text-[10px] text-red-400">
                    You don't have enough TRBC for this
                    transaction.
                  </Text>
                )}
            </View>

            <View>
              <Text className="mb-2 text-[11px] font-medium text-white/50">
                Description{" "}
                <Text className="text-white/20">
                  (optional)
                </Text>
              </Text>

              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={`What is this ${selectedOption.title.toLowerCase()} for?`}
                placeholderTextColor="#3F3F46"
                maxLength={255}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-3 text-sm text-white"
              />
            </View>

            {spendError && (
              <View className="rounded-xl border border-red-400/10 bg-red-500/[0.05] px-3 py-3">
                <Text className="text-[11px] leading-5 text-red-300">
                  {spendError}
                </Text>
              </View>
            )}

            <Pressable
              disabled={!canSubmit}
              onPress={handleSpend}
              className="flex-row items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-3 disabled:opacity-35"
            >
              <Text className="text-xs font-semibold text-white">
                {spending
                  ? "Processing..."
                  : `Spend ${amount || "0"} TRBC`}
              </Text>

              {!spending && (
                <ArrowRight
                  size={15}
                  color="#FFFFFF"
                />
              )}
            </Pressable>

            <Text className="text-center text-[9px] leading-4 text-white/20">
              Tribe will use purchased TRBC before earned
              TRBC when spending.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}