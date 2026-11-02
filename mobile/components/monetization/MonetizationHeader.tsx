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
import { Pressable, Text, View } from "react-native";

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
  onCoins?: () => void;
  onSettings?: () => void;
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
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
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
  onCoins,
  onAnalytics,
  onBack,
  onWithdraw,
  onWalletClick,
  onSettings,
  onHelp,
  loading = false,
  className = "",
}: MonetizationHeaderProps) {
  const canWithdraw =
    availableBalance > 0 && !loading;

  return (
    <View
      className={[
        "relative overflow-hidden",
        "border-b border-white/[0.07]",
        "bg-gray-200 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Tribe ambient glow */}
      <View className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full bg-[#FFD84D]/[0.07]" />

      <View className="pointer-events-none absolute -left-20 -bottom-[100px] h-48 w-48 rounded-full bg-[#FFD84D]/[0.025]" />

      <View className="relative w-full px-4 py-5">
        {/* Main Header */}
        <View className="gap-5">
          {/* Left */}
          <View className="flex-row items-start gap-3">
            {showBackButton && (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                className="mt-0.5 h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] active:bg-white/[0.05]"
              >
                <ChevronLeft
                  size={16}
                  color="rgba(255,255,255,0.65)"
                />
              </Pressable>
            )}

            <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFD84D]/10">
              <Coins
                size={20}
                color="#FFD84D"
              />
            </View>

            <View className="min-w-0 flex-1">
              <View className="flex-row flex-wrap items-center gap-2">
                <Text className="text-xl font-bold tracking-tight text-gray-800 dark:text-white">
                  {title}
                </Text>

                <View className="flex-row items-center gap-1 rounded-full border border-[#FFD84D]/15 bg-[#FFD84D]/[0.06] px-2 py-1">
                  <Sparkles
                    size={12}
                    color="#FFD84D"
                  />

                  <Text className="text-[9px] font-semibold text-[#FFD84D]">
                    Creator
                  </Text>
                </View>
              </View>

              <Text className="mt-1.5 max-w-xl text-xs leading-5 text-gray-600 dark:text-white/40">
                {subtitle}
              </Text>
            </View>
          </View>

          {/* Right Actions */}
          <View className="flex-row flex-wrap items-center gap-2">
            {/* Wallet balance */}
            {showWallet && (
              <Pressable
                onPress={onWalletClick}
                disabled={!onWalletClick}
                accessibilityRole={
                  onWalletClick
                    ? "button"
                    : undefined
                }
                className={[
                  "min-h-11 flex-row items-center gap-2.5 rounded-xl",
                  "border border-indigo-500 dark:border-white/[0.08]",
                  "bg-white/[0.025]",
                  "px-3",
                  onWalletClick
                    ? "active:bg-white/[0.04]"
                    : "opacity-90",
                ].join(" ")}
              >
                <View className="h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 dark:bg-[#FFD84D]/10">
                  <Wallet
                    size={14}
                    color="#FFD84D"
                  />
                </View>

                <View>
                  <Text className="text-[9px] font-medium uppercase tracking-wide text-gray-600 dark:text-white/25">
                    Available
                  </Text>

                  {loading ? (
                    <View className="mt-1 h-3 w-20 rounded bg-white/[0.08]" />
                  ) : (
                    <Text className="mt-0.5 text-xs font-semibold text-gray-500 dark:text-white">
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
                disabled={!canWithdraw}
                accessibilityRole="button"
                accessibilityLabel="Withdraw"
                className={[
                  "h-11 flex-row items-center justify-center gap-2 rounded-xl px-4",
                  canWithdraw
                    ? "bg-[#FFD84D] active:bg-[#FFE066]"
                    : "bg-indigo-600/10 dark:bg-white/[0.06]",
                  !canWithdraw
                    ? "opacity-60"
                    : "",
                ].join(" ")}
              >
                <ArrowDownToLine
                  size={16}
                  color={
                    canWithdraw
                      ? "#000000"
                      : "rgba(255,255,255,0.25)"
                  }
                />

                <Text
                  className={[
                    "text-xs font-semibold",
                    canWithdraw
                      ? "text-black"
                      : "text-gray-600 dark:text-white/25",
                  ].join(" ")}
                >
                  Withdraw
                </Text>
              </Pressable>
            )}

            {/* Analytics */}
            <Pressable
              onPress={onAnalytics}
              accessibilityRole="button"
              accessibilityLabel="View earnings analytics"
              className="h-11 w-11 items-center justify-center rounded-xl border border-indigo-500 bg-white/[0.025] dark:border-white/[0.08] active:bg-white/[0.05]"
            >
              <BarChart3
                size={16}
                color="rgba(255,255,255,0.4)"
              />
            </Pressable>

            {/* Help */}
            {showHelp && (
              <Pressable
                onPress={onHelp}
                accessibilityRole="button"
                accessibilityLabel="Monetization help"
                className="h-11 w-11 items-center justify-center rounded-xl border border-indigo-500 bg-white/[0.025] dark:border-white/[0.08] active:bg-white/[0.05]"
              >
                <CircleHelp
                  size={16}
                  color="rgba(255,255,255,0.4)"
                />
              </Pressable>
            )}

            {/* Settings */}
            {showSettings && isMonetized && (
              <Pressable
                onPress={onSettings}
                accessibilityRole="button"
                accessibilityLabel="Monetization settings"
                className="h-11 w-11 items-center justify-center rounded-xl border border-indigo-600 bg-white/[0.025] dark:border-white/[0.08] active:bg-white/[0.05]"
              >
                <Settings
                  size={16}
                  color="rgba(255,255,255,0.4)"
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* Mobile quick status */}
        <View className="mt-5 flex-row items-center gap-2">
          <Pressable
            onPress={onCoins}
            accessibilityRole="button"
            accessibilityLabel="Coins Economy" 
            className="flex-row items-center gap-1.5 rounded-lg bg-indigo-600/10 px-2.5 py-1.5 dark:bg-white/[0.025]">
            <Coins
              size={12}
              color="#FFD84D"
            />

            <Text className="text-[10px] text-gray-500 dark:text-white/40">
              Coins Economy
            </Text>
          </Pressable>

          <Pressable onPress={onAnalytics}
            accessibilityRole="button"
            accessibilityLabel="Revenue Analytics" className="flex-row items-center gap-1.5 rounded-lg bg-indigo-600/10 px-2.5 py-1.5 dark:bg-white/[0.025]">
            <BarChart3
              size={12}
              color="rgba(255,255,255,0.35)"
            />

            <Text className="text-[10px] text-gray-600 dark:text-white/40">
              Analytics
            </Text>
          </Pressable>

          <View
            className={[
              "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5",
              isMonetized
                ? "bg-yellow-50 dark:bg-[#FFD84D]/[0.06]"
                : "bg-gray-100 dark:bg-white/[0.025]",
            ].join(" ")}
          >
            <Coins
              className={[
                "h-3 w-3",
                isMonetized
                  ? "text-yellow-600 dark:text-[#FFD84D]"
                  : "text-gray-400 dark:text-white/30",
              ].join(" ")}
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
        </View>
      </View>
    </View>
  );
}