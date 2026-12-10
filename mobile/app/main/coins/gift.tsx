import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import type { ReactNode } from "react";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Gift,
  Info,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { useTribeCoins } from "@/hooks/coins/useTribeCoins";
import { apiRequest } from "@/utils/api";

type GiftDraft = {
  recipient: string;
  amount: string;
  message: string;
};

function formatAmount(amount: string | number) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return "0";
  }

  return new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 2,
  }).format(value);
}

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null) {
    const err = error as {
      message?: string;
      detail?: string;
      response?: {
        data?: {
          error?: string;
          detail?: string;
          message?: string;
        } | string;
      };
    };

    const responseData = err.response?.data;

    if (typeof responseData === "string") {
      return responseData;
    }

    return (
      responseData?.error ||
      responseData?.detail ||
      responseData?.message ||
      err.message ||
      err.detail ||
      "We couldn't send your gift. Please try again."
    );
  }

  return "We couldn't send your gift. Please try again.";
}

export default function GiftTribeCoinPage() {
  const { push } = useNavigation();

  const { balance, refresh, loading } = useTribeCoins();

  const [draft, setDraft] = useState<GiftDraft>({
    recipient: "",
    amount: "",
    message: "",
  });

  const [sending, setSending] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  const giftReferenceRef = useRef<string | null>(null);

  function getGiftReference() {
    if (!giftReferenceRef.current) {
      giftReferenceRef.current = `gift_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 12)}`;
    }

    return giftReferenceRef.current;
  }

  const availableBalance = Number(balance?.total_balance ?? 0);
  const giftAmount = Number(draft.amount);

  const formattedBalance = useMemo(
    () => formatAmount(availableBalance),
    [availableBalance]
  );

  const formattedGiftAmount = useMemo(
    () => formatAmount(giftAmount),
    [giftAmount]
  );

  function updateDraft(field: keyof GiftDraft, value: string) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
  }

  function handlePreview() {
    const recipient = draft.recipient.trim();

    if (!recipient) {
      setError("Enter the recipient's Tribe username or user ID.");
      return;
    }

    if (!draft.amount.trim()) {
      setError("Enter the amount of TRBC you want to gift.");
      return;
    }

    if (!Number.isFinite(giftAmount) || giftAmount <= 0) {
      setError("Enter a valid gift amount greater than zero.");
      return;
    }

    if (giftAmount > availableBalance) {
      setError(
        "Your gift amount is greater than your displayed TRBC balance."
      );
      return;
    }

    setDraft((current) => ({
      ...current,
      recipient,
    }));

    setReviewing(true);
    setError("");
  }

  async function handleSendGift() {
    if (sending || successMessage) return;

    const recipient = draft.recipient.trim();
    const amount = draft.amount.trim();
    const message = draft.message.trim();

    if (!recipient) {
      setError("Enter the recipient's Tribe username or user ID.");
      return;
    }

    if (
      !amount ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
    ) {
      setError("Enter a valid gift amount greater than zero.");
      return;
    }

    if (Number(amount) > availableBalance) {
      setError(
        "Your gift amount is greater than your displayed TRBC balance."
      );
      return;
    }

    setSending(true);
    setError("");
    setSuccessMessage("");

    const reference = getGiftReference();

    try {
      const response = await apiRequest("api/wallets/coins/gift/", {
        method: "POST",
        data: {
          recipient,
          amount,
          message,
          reference,
        },
      });

      setSuccessMessage(
        response?.message || "Your TRBC gift was sent successfully."
      );

      // Keep the review screen open to display confirmation.
      setReviewing(true);

      await refresh();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  function handleEdit() {
    if (sending) return;

    setReviewing(false);
    setError("");
  }

  function handleBack() {
    push("/main/coins");
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-100 dark:bg-[#090909]"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 48,
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-3xl self-center">
        {/* Back navigation */}
        <Pressable
          onPress={handleBack}
          className="mb-6 flex-row items-center gap-2 self-start"
          hitSlop={8}
        >
          <ArrowLeft size={17} color="#9CA3AF" />

          <Text className="text-sm font-semibold text-gray-500 dark:text-white/40">
            Back to Tribe Coins
          </Text>
        </Pressable>

        {/* Page heading */}
        <View className="mb-7">
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10">
              <Gift size={23} color="#6366F1" />
            </View>

            <View className="flex-1">
              <Text className="text-[10px] font-bold uppercase tracking-[2px] text-indigo-500 dark:text-indigo-400">
                Tribe Economy
              </Text>

              <Text className="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Send a Gift
              </Text>
            </View>
          </View>

          <Text className="mt-4 max-w-xl text-sm leading-6 text-gray-500 dark:text-white/40">
            Send TRBC to another creator on Tribe and include a
            message to show your appreciation.
          </Text>
        </View>

        {/* Balance card */}
        <View className="mb-6 overflow-hidden rounded-2xl border border-indigo-500/15 bg-white dark:bg-[#111111]">
          <View className="flex-row items-center justify-between gap-3 p-5">
            <View className="flex-1 flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
                <Wallet size={19} color="#6366F1" />
              </View>

              <View className="flex-1">
                <Text className="text-xs font-medium text-gray-500 dark:text-white/40">
                  Available TRBC balance
                </Text>

                <View className="mt-1 flex-row items-baseline gap-2">
                  <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? "—" : formattedBalance}
                  </Text>

                  <Text className="text-xs font-bold text-indigo-500 dark:text-indigo-400">
                    TRBC
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              onPress={handleBack}
              className="shrink-0 flex-row items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 dark:border-white/10"
            >
              <Text className="text-xs font-bold text-gray-600 dark:text-white/60">
                View wallet
              </Text>

              <ArrowRight size={14} color="#9CA3AF" />
            </Pressable>
          </View>

          <View className="flex-row items-start gap-2 border-t border-gray-100 bg-gray-50 px-5 py-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <Info
              size={14}
              color="#6366F1"
              style={{ marginTop: 2 }}
            />

            <Text className="flex-1 text-[11px] leading-5 text-gray-500 dark:text-white/35">
              This balance is displayed for guidance. The server
              will need to verify your available balance before
              any gift can be sent.
            </Text>
          </View>
        </View>

        {/* Progress indicator */}
        <View className="mb-6 flex-row gap-3">
          <ProgressStep
            number="01"
            title="Gift details"
            active={!reviewing}
            complete={reviewing}
          />

          <ProgressStep
            number="02"
            title="Review gift"
            active={reviewing}
            complete={false}
          />
        </View>

        {!reviewing ? (
          <GiftDetailsForm
            draft={draft}
            error={error}
            loading={loading}
            onChange={updateDraft}
            onSubmit={handlePreview}
          />
        ) : (
          <GiftReview
            draft={draft}
            formattedAmount={formattedGiftAmount}
            sending={sending}
            error={error}
            successMessage={successMessage}
            onSend={handleSendGift}
            onEdit={handleEdit}
          />
        )}

        {/* Information cards */}
        <View className="mt-6 gap-4">
          <InfoCard
            icon={<ShieldCheck size={18} color="#6366F1" />}
            title="Balance verification"
            description="A gift must be checked against your actual available TRBC balance before it can be processed."
          />

          <InfoCard
            icon={<Sparkles size={18} color="#6366F1" />}
            title="Support creators"
            description="Use gifts to appreciate creators and recognize the content they share on Tribe."
          />
        </View>
      </View>
    </ScrollView>
  );
}

/* ============================================================
   GIFT DETAILS FORM
============================================================ */

function GiftDetailsForm({
  draft,
  error,
  loading,
  onChange,
  onSubmit,
}: {
  draft: GiftDraft;
  error: string;
  loading: boolean;
  onChange: (field: keyof GiftDraft, value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]">
      <View className="border-b border-gray-100 px-5 py-5 dark:border-white/[0.06]">
        <Text className="text-base font-bold text-gray-900 dark:text-white">
          Gift details
        </Text>

        <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
          Choose who you want to gift and how much TRBC to send.
        </Text>
      </View>

      <View className="gap-5 p-5">
        {/* Recipient */}
        <View>
          <Text className="mb-2 text-xs font-bold text-gray-600 dark:text-white/60">
            Recipient username or user ID
          </Text>

          <View className="flex-row items-center rounded-xl border border-gray-200 bg-gray-50 px-3.5 dark:border-white/10 dark:bg-[#090909]">
            <UserRound size={17} color="#9CA3AF" />

            <TextInput
              value={draft.recipient}
              onChangeText={(value) => onChange("recipient", value)}
              placeholder="Enter Tribe username or user ID"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={100}
              className="h-12 flex-1 pl-3 text-sm text-gray-800 dark:text-white"
            />
          </View>

          <Text className="mt-2 text-[10px] leading-4 text-gray-400 dark:text-white/25">
            The recipient will be verified by Tribe before your gift is processed.
          </Text>
        </View>

        {/* Gift amount */}
        <View>
          <Text className="mb-2 text-xs font-bold text-gray-600 dark:text-white/60">
            Gift amount
          </Text>

          <View className="flex-row items-center rounded-xl border border-gray-200 bg-gray-50 px-3.5 dark:border-white/10 dark:bg-[#090909]">
            <Gift size={17} color="#9CA3AF" />

            <TextInput
              value={draft.amount}
              onChangeText={(value) => onChange("amount", value)}
              placeholder="0.00"
              placeholderTextColor="#9CA3AF"
              keyboardType="decimal-pad"
              className="h-12 flex-1 pl-3 text-sm font-semibold text-gray-800 dark:text-white"
            />

            <Text className="text-xs font-bold text-indigo-500 dark:text-indigo-400">
              TRBC
            </Text>
          </View>

          <Text className="mt-2 text-[10px] leading-4 text-gray-400 dark:text-white/25">
            Tribe will verify your available balance before transferring TRBC.
          </Text>
        </View>

        {/* Optional message */}
        <View>
          <View className="mb-2 flex-row items-center justify-between gap-3">
            <View className="flex-row items-center">
              <Text className="text-xs font-bold text-gray-600 dark:text-white/60">
                Message
              </Text>

              <Text className="ml-1 text-xs text-gray-400 dark:text-white/25">
                (optional)
              </Text>
            </View>

            <Text className="text-[10px] text-gray-400 dark:text-white/25">
              {draft.message.length}/180
            </Text>
          </View>

          <View className="flex-row items-start rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3 dark:border-white/10 dark:bg-[#090909]">
            <MessageCircle
              size={17}
              color="#9CA3AF"
              style={{ marginTop: 3 }}
            />

            <TextInput
              value={draft.message}
              onChangeText={(value) =>
                onChange("message", value.slice(0, 180))
              }
              placeholder="Write a short message for the creator..."
              placeholderTextColor="#9CA3AF"
              multiline
              maxLength={180}
              textAlignVertical="top"
              className="min-h-[90px] flex-1 pl-3 text-sm leading-6 text-gray-800 dark:text-white"
            />
          </View>
        </View>

        {/* Error */}
        {error ? (
          <View className="rounded-xl border border-red-500/20 bg-red-500/[0.05] px-4 py-3">
            <Text className="text-xs leading-5 text-red-600 dark:text-red-300">
              {error}
            </Text>
          </View>
        ) : null}

        {/* Preview button */}
        <Pressable
          onPress={onSubmit}
          disabled={loading}
          className={`h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 ${
            loading ? "opacity-50" : "active:opacity-80"
          }`}
        >
          <Search size={16} color="#FFFFFF" />

          <Text className="text-sm font-bold text-white">
            Preview gift
          </Text>

          <ArrowRight size={16} color="#FFFFFF" />
        </Pressable>

        <Text className="text-center text-[10px] leading-5 text-gray-400 dark:text-white/25">
          Previewing a gift does not send TRBC or create a transaction.
        </Text>
      </View>
    </View>
  );
}

/* ============================================================
   GIFT REVIEW
============================================================ */

function GiftReview({
  draft,
  formattedAmount,
  sending,
  error,
  successMessage,
  onSend,
  onEdit,
}: {
  draft: GiftDraft;
  formattedAmount: string;
  sending: boolean;
  error: string;
  successMessage: string;
  onSend: () => void;
  onEdit: () => void;
}) {
  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]">
      <View className="border-b border-gray-100 px-5 py-5 dark:border-white/[0.06]">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
            <CheckCircle2 size={20} color="#6366F1" />
          </View>

          <View className="flex-1">
            <Text className="text-base font-bold text-gray-900 dark:text-white">
              Review your gift
            </Text>

            <Text className="mt-1 text-xs text-gray-500 dark:text-white/35">
              Check the details before continuing.
            </Text>
          </View>
        </View>
      </View>

      <View className="p-5">
        {/* Gift preview card */}
        <View className="items-center rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.04] p-5">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10">
            <Gift size={27} color="#6366F1" />
          </View>

          <Text className="mt-4 text-xs font-medium text-gray-500 dark:text-white/40">
            Gift amount
          </Text>

          <View className="mt-1 flex-row items-baseline">
            <Text className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
              {formattedAmount}
            </Text>

            <Text className="ml-2 text-sm font-bold text-indigo-500 dark:text-indigo-400">
              TRBC
            </Text>
          </View>

          <Text className="mt-3 text-xs text-gray-500 dark:text-white/40">
            To{" "}
            <Text className="font-bold text-gray-800 dark:text-white">
              {draft.recipient}
            </Text>
          </Text>
        </View>

        {/* Review rows */}
        <View className="mt-5">
          <ReviewRow label="Recipient" value={draft.recipient} />

          <ReviewRow
            label="Gift amount"
            value={`${formattedAmount} TRBC`}
            highlighted
          />

          <ReviewRow
            label="Message"
            value={draft.message.trim() || "No message added"}
          />

          <ReviewRow
            label="Transaction status"
            value={successMessage ? "Gift sent successfully" : "Preview only — not sent"}
          />
        </View>

        {/* Transaction feedback */}
        {successMessage ? (
          <View className="mt-5 flex-row items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
            <CheckCircle2
              size={18}
              color="#10B981"
              style={{ marginTop: 2 }}
            />

            <View className="flex-1">
              <Text className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                Gift sent successfully
              </Text>

              <Text className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
                {successMessage}
              </Text>
            </View>
          </View>
        ) : (
          <View className="mt-5 flex-row items-start gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
            <ShieldCheck
              size={17}
              color="#6366F1"
              style={{ marginTop: 2 }}
            />

            <Text className="flex-1 text-xs leading-5 text-gray-600 dark:text-white/45">
              Your gift will be processed by Tribe's server. The server
              checks the recipient and your available TRBC before
              transferring any coins.
            </Text>
          </View>
        )}

        {/* Backend error */}
        {error ? (
          <View className="mt-4 rounded-xl border border-red-500/20 bg-red-500/[0.05] px-4 py-3">
            <Text className="text-xs leading-5 text-red-600 dark:text-red-300">
              {error}
            </Text>
          </View>
        ) : null}

        {/* Send action */}
        {!successMessage ? (
          <Pressable
            onPress={onSend}
            disabled={sending}
            className={`mt-5 h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 ${
              sending ? "opacity-50" : "active:opacity-80"
            }`}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Gift size={17} color="#FFFFFF" />
            )}

            <Text className="text-sm font-bold text-white">
              {sending ? "Sending gift..." : "Send gift"}
            </Text>
          </Pressable>
        ) : null}

        {/* Edit action */}
        <Pressable
          onPress={onEdit}
          disabled={sending}
          className={`mt-3 h-11 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 dark:border-white/10 ${
            sending ? "opacity-50" : "active:bg-gray-50 dark:active:bg-white/[0.04]"
          }`}
        >
          <ArrowLeft size={16} color="#9CA3AF" />

          <Text className="text-sm font-bold text-gray-600 dark:text-white/60">
            {successMessage ? "Back to gift details" : "Edit gift details"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================
   PROGRESS STEP
============================================================ */

function ProgressStep({
  number,
  title,
  active,
  complete,
}: {
  number: string;
  title: string;
  active: boolean;
  complete: boolean;
}) {
  const highlighted = active || complete;

  return (
    <View
      className={`min-w-0 flex-1 flex-row items-center gap-2 rounded-xl border p-3 ${
        highlighted
          ? "border-indigo-500/25 bg-indigo-500/[0.05]"
          : "border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
      }`}
    >
      <View
        className={`h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          highlighted
            ? "bg-indigo-500"
            : "bg-gray-100 dark:bg-white/[0.05]"
        }`}
      >
        {complete ? (
          <CheckCircle2 size={16} color="#FFFFFF" />
        ) : (
          <Text
            className={`text-xs font-black ${
              highlighted
                ? "text-white"
                : "text-gray-400 dark:text-white/25"
            }`}
          >
            {number}
          </Text>
        )}
      </View>

      <Text
        numberOfLines={1}
        className={`flex-1 text-xs font-bold ${
          highlighted
            ? "text-gray-800 dark:text-white"
            : "text-gray-400 dark:text-white/30"
        }`}
      >
        {title}
      </Text>
    </View>
  );
}

/* ============================================================
   INFORMATION CARD
============================================================ */

function InfoCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]">
      <View className="flex-row items-center gap-2.5">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10">
          {icon}
        </View>

        <Text className="flex-1 text-xs font-bold text-gray-800 dark:text-white/80">
          {title}
        </Text>
      </View>

      <Text className="mt-3 text-xs leading-5 text-gray-500 dark:text-white/35">
        {description}
      </Text>
    </View>
  );
}

/* ============================================================
   REVIEW ROW
============================================================ */

function ReviewRow({
  label,
  value,
  highlighted = false,
}: {
  label: string;
  value: string;
  highlighted?: boolean;
}) {
  return (
    <View className="flex-row items-start justify-between gap-4 border-b border-gray-100 py-4 dark:border-white/[0.06]">
      <Text className="shrink-0 text-xs text-gray-500 dark:text-white/35">
        {label}
      </Text>

      <Text
        className={`max-w-[65%] flex-1 text-right text-xs leading-5 ${
          highlighted
            ? "font-black text-indigo-500 dark:text-indigo-400"
            : "font-semibold text-gray-800 dark:text-white/75"
        }`}
      >
        {value}
      </Text>
    </View>
  );
}