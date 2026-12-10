import {
  ArrowDownToLine,
  BarChart3,
  ChevronLeft,
  CircleHelp,
  Coins,
  Settings,
  Sparkles,
  Wallet,
} from "lucide-react-native";

import {
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

interface MonetizationHeaderProps {
  title?: string;
  subtitle?: string;
  isMonetized?: boolean;

  availableBalance?: number;
  currency?: string;

  showBackButton?: boolean;
  showWallet?: boolean;
  showSettings?: boolean;
  showHelp?: boolean;

  onBack?: () => void;
  onWithdraw?: () => void;
  onWalletClick?: () => void;
  onAnalytics?: () => void;
  onSettings?: () => void;
  onCoins?: () => void;
  onHelp?: () => void;

  loading?: boolean;
  className?: string;
}

function formatBalance(
  amount: number,
  currency: string
) {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 8,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function HeaderAction({
  onPress,
  children,
  accessibilityLabel,
}: {
  onPress?: () => void;
  children: React.ReactNode;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.025]"
    >
      {children}
    </Pressable>
  );
}

export default function MonetizationHeader({
  title = "Monetization",
  subtitle = "Manage your earnings, rewards and creator revenue.",
  availableBalance = 0,
  currency = "NGN",
  showBackButton = false,
  showWallet = true,
  showSettings = true,
  showHelp = false,
  isMonetized = false,
  onBack,
  onWithdraw,
  onWalletClick,
  onSettings,
  onCoins,
  onAnalytics,
  onHelp,
  loading = false,
  className = "",
}: MonetizationHeaderProps) {
  return (
    <View
      className={[
        "relative overflow-hidden",
        "border-b border-gray-200 dark:border-white/[0.07]",
        "bg-gray-100 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Tribe ambient glow */}
      <View
        pointerEvents="none"
        className="absolute -right-24 -top-28 h-64 w-64 rounded-full bg-[#FFD84D]/[0.07]"
      />

      <View
        pointerEvents="none"
        className="absolute -left-20 -bottom-[100px] h-48 w-48 rounded-full bg-[#FFD84D]/[0.025]"
      />

      <View className="w-full px-4 py-5 sm:px-6 lg:px-8">
        {/* Main header */}
        <View className="gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Left */}
          <View className="min-w-0 flex-row items-start gap-3">
            {showBackButton && (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                className="mt-0.5 h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-white/[0.025]"
              >
                <ChevronLeft
                  size={16}
                  color="#9CA3AF"
                />
              </Pressable>
            )}

            <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
              <Coins
                size={20}
                color="#CA8A04"
              />
            </View>

            <View className="min-w-0 flex-1">
              <View className="flex-row flex-wrap items-center gap-2">
                <Text className="text-xl font-bold tracking-tight text-gray-800 dark:text-white sm:text-2xl">
                  {title}
                </Text>

                <View className="flex-row items-center gap-1 rounded-full border border-yellow-200 bg-yellow-50 px-2 py-1 dark:border-[#FFD84D]/15 dark:bg-[#FFD84D]/[0.06]">
                  <Sparkles
                    size={12}
                    color="#CA8A04"
                  />

                  <Text className="text-[9px] font-semibold text-yellow-700 dark:text-[#FFD84D]">
                    Creator
                  </Text>
                </View>
              </View>

              <Text className="mt-1.5 max-w-xl text-xs leading-5 text-gray-500 dark:text-white/40 sm:text-sm">
                {subtitle}
              </Text>
            </View>
          </View>

          {/* Right actions */}
          <View className="flex-row flex-wrap items-center gap-2">
            {/* Wallet balance */}
            {showWallet && (
              <Pressable
                onPress={onWalletClick}
                disabled={!onWalletClick}
                accessibilityRole="button"
                accessibilityLabel="Available wallet balance"
                className="min-h-11 flex-row items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3 dark:border-white/[0.08] dark:bg-white/[0.025]"
              >
                <View className="h-7 w-7 items-center justify-center rounded-lg bg-yellow-50 dark:bg-[#FFD84D]/10">
                  <Wallet
                    size={14}
                    color="#CA8A04"
                  />
                </View>

                <View>
                  <Text className="text-[9px] font-medium uppercase tracking-wide text-gray-400 dark:text-white/25">
                    Available
                  </Text>

                  {loading ? (
                    <View className="mt-1 h-3 w-20 rounded bg-gray-200 dark:bg-white/[0.08]" />
                  ) : (
                    <Text className="mt-0.5 text-xs font-semibold text-gray-800 dark:text-white">
                      {formatBalance(
                        availableBalance,
                        currency
                      )}
                    </Text>
                  )}
                </View>
              </Pressable>
            )}

            {/* Withdraw */}
            {onWithdraw && (
              <Pressable
                onPress={onWithdraw}
                disabled={
                  loading ||
                  availableBalance <= 0
                }
                accessibilityRole="button"
                className={[
                  "h-11 flex-row items-center justify-center gap-2 rounded-xl px-4",
                  loading || availableBalance <= 0
                    ? "bg-gray-100 dark:bg-white/[0.06]"
                    : "bg-[#FFD84D] active:bg-[#FFE066]",
                ].join(" ")}
              >
                <ArrowDownToLine
                  size={16}
                  color={
                    loading || availableBalance <= 0
                      ? "#9CA3AF"
                      : "#000000"
                  }
                />

                <Text
                  className={[
                    "text-xs font-semibold",
                    loading || availableBalance <= 0
                      ? "text-gray-400 dark:text-white/25"
                      : "text-black",
                  ].join(" ")}
                >
                  Withdraw
                </Text>
              </Pressable>
            )}

            {/* Analytics */}
            <HeaderAction
              onPress={onAnalytics}
              accessibilityLabel="View earnings analytics"
            >
              <BarChart3
                size={16}
                color="#9CA3AF"
              />
            </HeaderAction>

            {/* Help */}
            {showHelp && (
              <HeaderAction
                onPress={onHelp}
                accessibilityLabel="Monetization help"
              >
                <CircleHelp
                  size={16}
                  color="#9CA3AF"
                />
              </HeaderAction>
            )}

            {/* Settings */}
            {showSettings && isMonetized && (
              <HeaderAction
                onPress={onSettings}
                accessibilityLabel="Monetization settings"
              >
                <Settings
                  size={16}
                  color="#9CA3AF"
                />
              </HeaderAction>
            )}

            {/* Coins */}
            <HeaderAction
              onPress={onCoins}
              accessibilityLabel="Tribe coins"
            >
              <Coins
                size={16}
                color="#CA8A04"
              />
            </HeaderAction>
          </View>
        </View>

        {/* Mobile quick status */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-5 lg:hidden"
          contentContainerStyle={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingBottom: 2,
          }}
        >
          {/* Coin economy */}
          <Pressable
            onPress={onCoins}
            className="shrink-0 flex-row items-center gap-1.5 rounded-lg bg-yellow-50 px-2.5 py-1.5 dark:bg-white/[0.025]"
          >
            <Coins
              size={12}
              color="#CA8A04"
            />

            <Text className="text-[10px] text-gray-500 dark:text-white/40">
              Coin Economy
            </Text>
          </Pressable>

          {/* Analytics */}
          <Pressable
            onPress={onAnalytics}
            className="shrink-0 flex-row items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1.5 dark:bg-white/[0.025]"
          >
            <BarChart3
              size={12}
              color="#9CA3AF"
            />

            <Text className="text-[10px] text-gray-500 dark:text-white/40">
              Analytics
            </Text>
          </Pressable>

          {/* Monetization status */}
          <View
            className={[
              "shrink-0 flex-row items-center gap-1.5 rounded-lg px-2.5 py-1.5",
              isMonetized
                ? "bg-yellow-50 dark:bg-[#FFD84D]/[0.06]"
                : "bg-gray-100 dark:bg-white/[0.025]",
            ].join(" ")}
          >
            <Coins
              size={12}
              color={isMonetized ? "#CA8A04" : "#9CA3AF"}
            />

            <Text
              className={[
                "text-[10px] font-medium",
                isMonetized
                  ? "text-yellow-700 dark:text-[#FFD84D]/80"
                  : "text-gray-500 dark:text-white/40",
              ].join(" ")}
            >
              {isMonetized ? "Monetized" : "Not monetized"}
            </Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}