import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Coins,
  CreditCard,
  Info,
  Save,
  Settings,
  Wallet,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { useMonetization } from "@/hooks/monetization/useMonetization";

import type {
  MonetizationSettings,
  MonetizationCurrency,
} from "@/utils/monetization/types/monetization";

import {
  getMonetizationSettings,
  updateMonetizationSettings,
} from "@/utils/monetization/services/monetization";

const CURRENCY_OPTIONS: {
  value: MonetizationCurrency;
  label: string;
}[] = [
  {
    value: "NGN",
    label: "Nigerian Naira",
  },
  {
    value: "USD",
    label: "US Dollar",
  },
  {
    value: "GBP",
    label: "British Pound",
  },
  {
    value: "EUR",
    label: "Euro",
  },
];

export default function MonetizationSettingsScreen() {
  const navigation = useNavigation();

  const [currency, setCurrency] =
    useState<MonetizationCurrency>("NGN");

  const [rewardNotifications, setRewardNotifications] =
    useState(true);

  const [payoutNotifications, setPayoutNotifications] =
    useState(true);

  const {
    monetization,
  } = useMonetization();

  const isMonetized =
    monetization?.isMonetized === true;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      try {
        setLoading(true);
        setError("");

        const settings: MonetizationSettings =
          await getMonetizationSettings();

        if (!mounted) {
          return;
        }

        setCurrency(settings.currency);

        setRewardNotifications(
          settings.rewardNotifications
        );

        setPayoutNotifications(
          settings.payoutNotifications
        );
      } catch (err: unknown) {
        if (!mounted) {
          return;
        }

        const message =
          err instanceof Error
            ? err.message
            : "Unable to load monetization settings.";

        setError(message);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleSave() {
    if (saving || loading) {
      return;
    }

    try {
      setSaving(true);
      setSaved(false);
      setError("");

      const updated =
        await updateMonetizationSettings({
          currency,
          rewardNotifications,
          payoutNotifications,
        });

      setCurrency(updated.currency);

      setRewardNotifications(
        updated.rewardNotifications
      );

      setPayoutNotifications(
        updated.payoutNotifications
      );

      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 2500);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to save monetization settings.";

      setError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="flex-1 bg-[#090909]">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-10 pt-5"
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-3xl">
          {/* Header */}
          <View className="mb-6">
            <Pressable
              onPress={() => navigation.back()}
              className="mb-4 flex-row items-center self-start"
            >
              <ArrowLeft
                size={15}
                color="#ffffff80"
              />

              <Text className="ml-1 text-xs font-medium text-white/45">
                Back
              </Text>
            </Pressable>

            <View className="flex-row items-center">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10">
                <Settings
                  size={19}
                  color="#818cf8"
                />
              </View>

              <View className="ml-3">
                <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-indigo-400">
                  Creator Monetization
                </Text>

                <Text className="mt-1 text-2xl font-semibold text-white">
                  Settings
                </Text>
              </View>
            </View>

            <Text className="mt-3 text-xs leading-5 text-white/35">
              Manage your creator payout, reward and
              monetization preferences.
            </Text>
          </View>

          {/* Error */}
          {!!error && (
            <View className="mb-4 rounded-xl border border-red-400/20 bg-red-500/[0.05] px-4 py-3">
              <Text className="text-xs leading-5 text-red-400">
                {error}
              </Text>
            </View>
          )}

          {/* Loading settings */}
          {loading && (
            <View className="mb-4 flex-row items-center rounded-xl border border-white/[0.06] bg-white/[0.025] px-4 py-3">
              <ActivityIndicator
                size="small"
                color="#818cf8"
              />

              <Text className="ml-3 text-xs text-white/40">
                Loading monetization settings...
              </Text>
            </View>
          )}

          {/* Monetization status */}
          {isMonetized && (
            <View className="rounded-2xl border border-emerald-400/10 bg-emerald-500/[0.05] p-5">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 flex-row items-center">
                  <View className="h-2.5 w-2.5 rounded-full bg-emerald-400" />

                  <View className="ml-3 flex-1">
                    <Text className="text-sm font-semibold text-white">
                      Monetization active
                    </Text>

                    <Text className="mt-1 text-[11px] text-white/30">
                      Your creator monetization settings are
                      available.
                    </Text>
                  </View>
                </View>

                <View className="rounded-full bg-emerald-400/10 px-2.5 py-1">
                  <Text className="text-[9px] font-semibold text-emerald-400">
                    Active
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Currency */}
          <SettingsSection
            icon={
              <CreditCard
                size={16}
                color="#FFD84D"
              />
            }
            title="Payout currency"
            description="Choose the currency used when displaying your monetary earnings."
          >
            <Text className="text-[10px] font-semibold uppercase tracking-wide text-white/30">
              Display currency
            </Text>

            <View className="mt-2 gap-2">
              {CURRENCY_OPTIONS.map((option) => (
                <CurrencyOption
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  selected={currency === option.value}
                  disabled={loading || saving}
                  onPress={() => setCurrency(option.value)}
                />
              ))}
            </View>

            <Text className="mt-3 text-[10px] leading-4 text-white/20">
              This controls how supported monetary values
              are displayed. Actual payout availability
              depends on supported payout methods and
              backend rules.
            </Text>
          </SettingsSection>

          {/* Payout accounts */}
          <SettingsSection
            icon={
              <Wallet
                size={16}
                color="#FFD84D"
              />
            }
            title="Payout accounts"
            description="Manage the bank accounts or payout destinations used for withdrawals."
          >
            <SettingsLink
              icon={
                <CreditCard
                  size={16}
                  color="#ffffff80"
                />
              }
              title="Manage payout accounts"
              description="Add or update your payout destination."
              onPress={() =>
                navigation.push(
                  "/main/monetization/bank-accounts"
                )
              }
            />
          </SettingsSection>

          {/* Withdrawals */}
          <SettingsSection
            icon={
              <Wallet
                size={16}
                color="#FFD84D"
              />
            }
            title="Withdrawals"
            description="Review the settings that affect creator withdrawals."
          >
            <View className="gap-2">
              <SettingsInfoRow
                label="Minimum withdrawal"
                value="Determined by Tribe"
              />

              <SettingsInfoRow
                label="Display currency"
                value={currency}
              />

              <SettingsInfoRow
                label="Processing"
                value="Subject to verification"
              />
            </View>

            <Pressable
              onPress={() =>
                navigation.push(
                  "/main/monetization/wallet"
                )
              }
              className="mt-3 flex-row items-center justify-between rounded-xl bg-[#FFD84D]/[0.06] px-3 py-3"
            >
              <View className="flex-1">
                <Text className="text-xs font-semibold text-[#FFD84D]">
                  Open creator wallet
                </Text>

                <Text className="mt-1 text-[10px] text-white/25">
                  View balance and withdrawal options.
                </Text>
              </View>

              <ChevronRight
                size={16}
                color="#FFD84D"
              />
            </Pressable>
          </SettingsSection>

          {/* Notifications */}
          <SettingsSection
            icon={
              <Bell
                size={16}
                color="#a5b4fc"
              />
            }
            title="Notifications"
            description="Choose which monetization events should notify you."
          >
            <View className="gap-2">
              <ToggleRow
                title="Reward notifications"
                description="Notify me when I receive TRBC or eligible reward activity."
                enabled={rewardNotifications}
                disabled={loading || saving}
                onChange={setRewardNotifications}
              />

              <ToggleRow
                title="Payout notifications"
                description="Notify me when a withdrawal or payout changes status."
                enabled={payoutNotifications}
                disabled={loading || saving}
                onChange={setPayoutNotifications}
              />
            </View>
          </SettingsSection>

          {/* Tribe Coins */}
          <SettingsSection
            icon={
              <Coins
                size={16}
                color="#a5b4fc"
              />
            }
            title="Tribe Coins"
            description="TRBC rewards are separate from withdrawable monetary earnings."
          >
            <SettingsLink
              icon={
                <Coins
                  size={16}
                  color="#a5b4fc"
                />
              }
              title="View rewards"
              description="View your TRBC reward activity and audience rewards."
              onPress={() =>
                navigation.push(
                  "/main/monetization/rewards"
                )
              }
            />

            <View className="mt-3 rounded-xl border border-indigo-400/10 bg-indigo-500/[0.05] p-3">
              <View className="flex-row items-start">
                <Info
                  size={14}
                  color="#a5b4fc"
                />

                <Text className="ml-2 flex-1 text-[10px] leading-4 text-white/30">
                  TRBC is an internal Tribe economy unit.
                  Any future TRBC-to-cash conversion will use
                  the rate supplied by the Tribe backend.
                </Text>
              </View>
            </View>
          </SettingsSection>

          {/* Activity */}
          <SettingsSection
            icon={
              <CreditCard
                size={16}
                color="#ffffff80"
              />
            }
            title="Activity"
            description="Review your monetization transaction history."
          >
            <SettingsLink
              icon={
                <CreditCard
                  size={16}
                  color="#ffffff80"
                />
              }
              title="Transaction history"
              description="View earnings, payouts and other monetary activity."
              onPress={() =>
                navigation.push(
                  "/main/monetization/transactions"
                )
              }
            />
          </SettingsSection>

          {/* Save */}
          <Pressable
            onPress={handleSave}
            disabled={saving || loading}
            className={[
              "mt-5 h-11 flex-row items-center justify-center rounded-xl px-4",
              saving || loading
                ? "bg-[#FFD84D]/50"
                : "bg-[#FFD84D]",
            ].join(" ")}
          >
            {saving ? (
              <ActivityIndicator
                size="small"
                color="#000000"
              />
            ) : (
              <Save
                size={16}
                color="#000000"
              />
            )}

            <Text className="ml-2 text-xs font-bold text-black">
              {loading
                ? "Loading settings..."
                : saving
                  ? "Saving..."
                  : saved
                    ? "Settings saved"
                    : "Save settings"}
            </Text>
          </Pressable>

          {/* Footer */}
          <Text className="mt-5 pb-5 text-center text-[10px] leading-5 text-white/20">
            Some monetization settings may require account
            verification or backend approval before they take
            effect.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function SettingsSection({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <View className="mt-4 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#121212]">
      <View className="border-b border-white/[0.06] px-4 py-4">
        <View className="flex-row items-center">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04]">
            {icon}
          </View>

          <View className="ml-3 flex-1">
            <Text className="text-sm font-semibold text-white">
              {title}
            </Text>

            <Text className="mt-1 text-[10px] leading-4 text-white/30">
              {description}
            </Text>
          </View>
        </View>
      </View>

      <View className="p-4">
        {children}
      </View>
    </View>
  );
}

function SettingsLink({
  icon,
  title,
  description,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center rounded-xl bg-white/[0.025] p-3"
    >
      <View className="h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04]">
        {icon}
      </View>

      <View className="ml-3 flex-1">
        <Text className="text-xs font-semibold text-white">
          {title}
        </Text>

        <Text className="mt-1 text-[10px] leading-4 text-white/25">
          {description}
        </Text>
      </View>

      <ChevronRight
        size={16}
        color="#ffffff40"
      />
    </Pressable>
  );
}

function SettingsInfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View className="flex-row items-center justify-between rounded-xl bg-white/[0.025] px-3 py-3">
      <Text className="text-[10px] text-white/30">
        {label}
      </Text>

      <Text className="text-[10px] font-semibold text-white/60">
        {value}
      </Text>
    </View>
  );
}

function ToggleRow({
  title,
  description,
  enabled,
  disabled,
  onChange,
}: {
  title: string;
  description: string;
  enabled: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View className="flex-row items-center justify-between rounded-xl bg-white/[0.025] p-3">
      <View className="flex-1 pr-3">
        <Text className="text-xs font-semibold text-white">
          {title}
        </Text>

        <Text className="mt-1 text-[10px] leading-4 text-white/25">
          {description}
        </Text>
      </View>

      <Pressable
        onPress={() => onChange(!enabled)}
        disabled={disabled}
        accessibilityRole="switch"
        accessibilityState={{
          checked: enabled,
          disabled,
        }}
        className={[
          "h-6 w-11 justify-center rounded-full",
          enabled
            ? "bg-[#FFD84D]"
            : "bg-white/[0.1]",
          disabled ? "opacity-40" : "",
        ].join(" ")}
      >
        <View
          className={[
            "h-4 w-4 rounded-full",
            enabled
              ? "ml-6 bg-black"
              : "ml-1 bg-white/50",
          ].join(" ")}
        />
      </Pressable>
    </View>
  );
}

function CurrencyOption({
  value,
  label,
  selected,
  disabled,
  onPress,
}: {
  value: MonetizationCurrency;
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{
        checked: selected,
        disabled,
      }}
      className={[
        "flex-row items-center justify-between rounded-xl border px-3 py-3",
        selected
          ? "border-[#FFD84D]/30 bg-[#FFD84D]/[0.06]"
          : "border-white/[0.06] bg-white/[0.025]",
        disabled ? "opacity-50" : "",
      ].join(" ")}
    >
      <View>
        <Text
          className={[
            "text-xs font-semibold",
            selected
              ? "text-[#FFD84D]"
              : "text-white",
          ].join(" ")}
        >
          {value}
        </Text>

        <Text className="mt-1 text-[10px] text-white/25">
          {label}
        </Text>
      </View>

      <View
        className={[
          "h-4 w-4 items-center justify-center rounded-full border",
          selected
            ? "border-[#FFD84D]"
            : "border-white/20",
        ].join(" ")}
      >
        {selected && (
          <View className="h-2 w-2 rounded-full bg-[#FFD84D]" />
        )}
      </View>
    </Pressable>
  );
}