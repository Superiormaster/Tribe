"use client";

import { useEffect, useState } from "react";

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
} from "lucide-react";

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

export default function MonetizationSettingsPage() {
  const { back, push } = useNavigation();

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

        const settings =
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
      } catch (error: any) {
        if (!mounted) {
          return;
        }

        setError(
          error?.message ||
            "Unable to load monetization settings."
        );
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

      window.setTimeout(() => {
        setSaved(false);
      }, 2500);
    } catch (error: any) {
      setError(
        error?.message ||
          "Unable to save monetization settings."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">

        {/* Header */}
        <div className="mb-6">
          <button
            type="button"
            onClick={back}
            className="mb-4 flex items-center gap-1.5 text-xs font-medium text-gray-600 transition hover:text-gray-900 dark:text-white/45 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10">
              <Settings className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                Creator Monetization
              </p>

              <h1 className="mt-1 text-xl font-semibold text-gray-800 dark:text-white sm:text-2xl">
                Settings
              </h1>
            </div>
          </div>

          <p className="mt-3 max-w-2xl text-xs leading-5 text-gray-600 dark:text-white/35">
            Manage your creator payout, reward and
            monetization preferences.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600 dark:border-red-400/20 dark:bg-red-500/5 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Monetization status */}
        {isMonetized && (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-400/10 dark:bg-emerald-500/[0.05]">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
  
                <div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">
                    Monetization active
                  </p>
  
                  <p className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
                    Your creator monetization are
                    available.
                  </p>
                </div>
              </div>
  
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[9px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
                Active
              </span>
            </div>
          </section>
        )}

        {/* Currency */}
        <SettingsSection
          icon={
            <CreditCard className="h-4 w-4 text-yellow-600 dark:text-[#FFD84D]" />
          }
          title="Payout currency"
          description="Choose the currency used when displaying your monetary earnings."
        >
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/[0.07] dark:bg-white/[0.025]">
            <label className="text-[10px] font-semibold uppercase tracking-wide text-gray-800 dark:text-white/30">
              Display currency
            </label>

            <select
              value={currency}
              disabled={loading || saving}
              onChange={(event) =>
                setCurrency(
                  event.target.value as MonetizationCurrency
                )
              }
              className="mt-2 w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-3 text-xs text-gray-800 outline-none focus:border-yellow-300 dark:border-white/[0.07] dark:bg-[#171717] dark:text-white dark:focus:border-[#FFD84D]/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="NGN">
                Nigerian Naira (NGN)
              </option>

              <option value="USD">
                US Dollar (USD)
              </option>

              <option value="GBP">
                British Pound (GBP)
              </option>

              <option value="EUR">
                Euro (EUR)
              </option>
            </select>

            <p className="mt-2 text-[10px] leading-4 text-gray-500 dark:text-white/20">
              This controls how supported monetary values
              are displayed. Actual payout availability
              depends on supported payout methods and
              backend rules.
            </p>
          </div>
        </SettingsSection>

        {/* Payout accounts */}
        <SettingsSection
          icon={
            <Wallet className="h-4 w-4 text-yellow-600 dark:text-[#FFD84D]" />
          }
          title="Payout accounts"
          description="Manage the bank accounts or payout destinations used for withdrawals."
        >
          <SettingsLink
            icon={
              <CreditCard className="h-4 w-4" />
            }
            title="Manage payout accounts"
            description="Add or update your payout destination."
            onPress={() =>
              push(
                "/main/monetization/bank-accounts"
              )
            }
          />
        </SettingsSection>

        {/* Withdrawal */}
        <SettingsSection
          icon={
            <Wallet className="h-4 w-4 text-yellow-600 dark:text-[#FFD84D]" />
          }
          title="Withdrawals"
          description="Review the settings that affect creator withdrawals."
        >
          <div className="space-y-2">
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
          </div>

          <button
            type="button"
            onClick={() =>
              push(
                "/main/monetization/wallet"
              )
            }
            className="mt-3 flex w-full items-center justify-between rounded-xl bg-yellow-50 px-3 py-3 text-left transition hover:bg-yellow-100 dark:bg-[#FFD84D]/[0.06] dark:hover:bg-[#FFD84D]/[0.1]"
          >
            <div>
              <p className="text-xs font-semibold text-yellow-700 dark:text-[#FFD84D]">
                Open creator wallet
              </p>

              <p className="mt-1 text-[10px] text-yellow-600 dark:text-white/25">
                View balance and withdrawal options.
              </p>
            </div>

            <ChevronRight className="h-4 w-4 text-yellow-600 dark:text-[#FFD84D]" />
          </button>
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection
          icon={
            <Bell className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
          }
          title="Notifications"
          description="Choose which monetization events should notify you."
        >
          <div className="space-y-1">
            <ToggleRow
              title="Reward notifications"
              description="Notify me when I receive TRBC or eligible reward activity."
              enabled={rewardNotifications}
              onChange={setRewardNotifications}
            />

            <ToggleRow
              title="Payout notifications"
              description="Notify me when a withdrawal or payout changes status."
              enabled={payoutNotifications}
              onChange={setPayoutNotifications}
            />
          </div>
        </SettingsSection>

        {/* Coins */}
        <SettingsSection
          icon={
            <Coins className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
          }
          title="Tribe Coins"
          description="TRBC rewards are separate from withdrawable monetary earnings."
        >
          <SettingsLink
            icon={
              <Coins className="h-4 w-4" />
            }
            title="View rewards"
            description="View your TRBC reward activity and audience rewards."
            onPress={() =>
              push(
                "/main/monetization/rewards"
              )
            }
          />

          <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-400/10 dark:bg-indigo-500/[0.05]">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-300" />

              <p className="text-[10px] leading-4 text-gray-500 dark:text-white/30">
                TRBC is an internal Tribe economy unit.
                Any future TRBC-to-cash conversion will use
                the rate supplied by the Tribe backend.
              </p>
            </div>
          </div>
        </SettingsSection>

        {/* Transactions */}
        <SettingsSection
          icon={
            <CreditCard className="h-4 w-4 text-gray-500 dark:text-white/50" />
          }
          title="Activity"
          description="Review your monetization transaction history."
        >
          <SettingsLink
            icon={
              <CreditCard className="h-4 w-4" />
            }
            title="Transaction history"
            description="View earnings, payouts and other monetary activity."
            onPress={() =>
              push(
                "/main/monetization/transactions"
              )
            }
          />
        </SettingsSection>

        {/* Save */}
        <div className="mt-5">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 text-xs font-bold text-black transition hover:bg-indigo-400 dark:bg-[#FFD84D] dark:hover:bg-[#FFE066] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />

            {loading
              ? "Loading settings..."
              : saving
              ? "Saving..."
              : saved
              ? "Settings saved"
              : "Save settings"}
          </button>
        </div>

        {/* Footer */}
        <p className="mt-5 pb-5 text-center text-[10px] leading-5 text-gray-500 dark:text-white/20">
          Some monetization settings may require account
          verification or backend approval before they take
          effect.
        </p>
      </div>
    </main>
  );
}

function SettingsSection({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#121212]">
      <div className="border-b border-gray-200 px-4 py-4 sm:px-5 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-white/[0.04]">
            {icon}
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
              {title}
            </h2>

            <p className="mt-1 text-[10px] leading-4 text-gray-500 dark:text-white/30">
              {description}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {children}
      </div>
    </section>
  );
}

function SettingsLink({
  icon,
  title,
  description,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex w-full items-center gap-3 rounded-xl bg-gray-50 p-3 text-left transition hover:bg-gray-100 dark:bg-white/[0.025] dark:hover:bg-white/[0.05]"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 dark:bg-white/[0.04] dark:text-white/50">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-gray-700 dark:text-white">
          {title}
        </p>

        <p className="mt-1 text-[10px] leading-4 text-gray-500 dark:text-white/25">
          {description}
        </p>
      </div>

      <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 dark:text-white/25" />
    </button>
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
    <div className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-3 dark:bg-white/[0.025]">
      <span className="text-[10px] text-gray-500 dark:text-white/30">
        {label}
      </span>

      <span className="text-[10px] font-semibold text-gray-700 dark:text-white/60">
        {value}
      </span>
    </div>
  );
}

function ToggleRow({
  title,
  description,
  enabled,
  onChange,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-gray-50 p-3 dark:bg-white/[0.025]">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-gray-700 dark:text-white">
          {title}
        </p>

        <p className="mt-1 text-[10px] leading-4 text-gray-500 dark:text-white/25">
          {description}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onChange(!enabled)}
        aria-pressed={enabled}
        className={[
          "relative h-6 w-11 shrink-0 rounded-full transition",
          enabled
            ? "bg-indigo-500 dark:bg-indigo-400"
            : "bg-gray-300 dark:bg-white/[0.1]",
          "disabled:cursor-not-allowed disabled:opacity-50",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-1 h-4 w-4 rounded-full transition-all",
            enabled
              ? "left-6 bg-white dark:bg-black"
              : "left-1 bg-white/70 dark:bg-white/50",
          ].join(" ")}
        />
      </button>
    </div>
  );
}