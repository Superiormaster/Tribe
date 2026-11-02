"use client";

import { useMemo, useRef, useState } from "react";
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
} from "lucide-react";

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
      giftReferenceRef.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `gift_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    }
  
    return giftReferenceRef.current;
  }

  const availableBalance = Number(
    balance?.total_balance ?? 0
  );

  const giftAmount = Number(draft.amount);

  const formattedBalance = useMemo(
    () => formatAmount(availableBalance),
    [availableBalance]
  );

  const formattedGiftAmount = useMemo(
    () => formatAmount(giftAmount),
    [giftAmount]
  );

  function updateDraft(
    field: keyof GiftDraft,
    value: string
  ) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
  }

  function handlePreview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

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
      setError("Your gift amount is greater than your displayed TRBC balance.");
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
    if (sending) return;
  
    const recipient = draft.recipient.trim();
    const amount = draft.amount.trim();
    const message = draft.message.trim();
  
    if (!recipient) {
      setError("Enter the recipient's Tribe username or user ID.");
      return;
    }
  
    if (!amount || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setError("Enter a valid gift amount greater than zero.");
      return;
    }
  
    if (Number(amount) > availableBalance) {
      setError("Your gift amount is greater than your displayed TRBC balance.");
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
  
      // Leave the review screen open so the user can see confirmation.
      setReviewing(true);
  
      await refresh();
    } catch (err: any) {
      const responseData = err?.response?.data;
  
      const backendMessage =
        responseData?.error ||
        responseData?.detail ||
        responseData?.message ||
        (typeof responseData === "string" ? responseData : "");
  
      setError(
        backendMessage ||
          err?.message || err?.detail ||
          "We couldn't send your gift. Please try again."
      );
    } finally {
      setSending(false);
    }
  }

  function handleEdit() {
    setReviewing(false);
    setError("");
  }

  function handleBack() {
    push("/main/coins");
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-6 text-gray-800 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">
        {/* Back navigation */}
        <button
          type="button"
          onClick={handleBack}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-gray-900 dark:text-white/40 dark:hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Tribe Coins
        </button>

        {/* Page heading */}
        <header className="mb-7">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
              <Gift size={23} />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-500 dark:text-indigo-400">
                Tribe Economy
              </p>

              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Send a Gift
              </h1>
            </div>
          </div>

          <p className="mt-4 max-w-xl text-sm leading-6 text-gray-500 dark:text-white/40">
            Send TRBC to another creator on Tribe and include a
            message to show your appreciation.
          </p>
        </header>

        {/* Balance card */}
        <section className="mb-6 overflow-hidden rounded-2xl border border-indigo-500/15 bg-white dark:bg-[#111111]">
          <div className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                <Wallet size={19} />
              </div>

              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-white/40">
                  Available TRBC balance
                </p>

                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? "—" : formattedBalance}
                  </span>

                  <span className="text-xs font-bold text-indigo-500 dark:text-indigo-400">
                    TRBC
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBack}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 transition hover:bg-gray-50 dark:border-white/10 dark:text-white/60 dark:hover:bg-white/5"
            >
              View wallet
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="border-t border-gray-100 bg-gray-50 px-5 py-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <p className="flex items-start gap-2 text-[11px] leading-5 text-gray-500 dark:text-white/35">
              <Info
                size={14}
                className="mt-0.5 shrink-0 text-indigo-500 dark:text-indigo-400"
              />
              This balance is displayed for guidance. The server
              will need to verify your available balance before
              any gift can be sent.
            </p>
          </div>
        </section>

        {/* Progress indicator */}
        <div className="mb-6 grid grid-cols-2 gap-3">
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
        </div>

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
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <InfoCard
            icon={<ShieldCheck size={18} />}
            title="Balance verification"
            description="A gift must be checked against your actual available TRBC balance before it can be processed."
          />

          <InfoCard
            icon={<Sparkles size={18} />}
            title="Support creators"
            description="Use gifts to appreciate creators and recognize the content they share on Tribe."
          />
        </div>
      </div>
    </main>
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
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
    >
      <div className="border-b border-gray-100 px-5 py-5 dark:border-white/[0.06] sm:px-6">
        <h2 className="text-base font-bold">
          Gift details
        </h2>

        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
          Choose who you want to gift and how much TRBC to send.
        </p>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {/* Recipient */}
        <div>
          <label
            htmlFor="gift-recipient"
            className="mb-2 block text-xs font-bold text-gray-600 dark:text-white/60"
          >
            Recipient username or user ID
          </label>

          <div className="relative">
            <UserRound
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/25"
            />

            <input
              id="gift-recipient"
              type="text"
              value={draft.recipient}
              onChange={(event) =>
                onChange("recipient", event.target.value)
              }
              placeholder="Enter Tribe username or user ID"
              autoComplete="off"
              maxLength={100}
              className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 pl-11 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-[#090909] dark:text-white dark:placeholder:text-white/20"
            />
          </div>

          <p className="mt-2 text-[10px] leading-4 text-gray-400 dark:text-white/25">
            The recipient will be verified by Tribe before your gift is processed.
          </p>
        </div>

        {/* Gift amount */}
        <div>
          <label
            htmlFor="gift-amount"
            className="mb-2 block text-xs font-bold text-gray-600 dark:text-white/60"
          >
            Gift amount
          </label>

          <div className="relative">
            <Gift
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/25"
            />

            <input
              id="gift-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={draft.amount}
              onChange={(event) =>
                onChange("amount", event.target.value)
              }
              placeholder="0.00"
              className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 pl-11 pr-20 text-sm font-semibold text-gray-800 outline-none transition placeholder:font-normal placeholder:text-gray-400 focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-[#090909] dark:text-white dark:placeholder:text-white/20"
            />

            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-indigo-500 dark:text-indigo-400">
              TRBC
            </span>
          </div>

          <p className="mt-2 text-[10px] leading-4 text-gray-400 dark:text-white/25">
            Tribe will verify your available balance before transferring TRBC.
          </p>
        </div>

        {/* Optional message */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label
              htmlFor="gift-message"
              className="text-xs font-bold text-gray-600 dark:text-white/60"
            >
              Message
              <span className="ml-1 font-normal text-gray-400 dark:text-white/25">
                (optional)
              </span>
            </label>

            <span className="text-[10px] text-gray-400 dark:text-white/25">
              {draft.message.length}/180
            </span>
          </div>

          <div className="relative">
            <MessageCircle
              size={17}
              className="pointer-events-none absolute left-3.5 top-3.5 text-gray-400 dark:text-white/25"
            />

            <textarea
              id="gift-message"
              value={draft.message}
              onChange={(event) =>
                onChange(
                  "message",
                  event.target.value.slice(0, 180)
                )
              }
              placeholder="Write a short message for the creator..."
              rows={4}
              maxLength={180}
              className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm leading-6 text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-[#090909] dark:text-white dark:placeholder:text-white/20"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/20 bg-red-500/[0.05] px-4 py-3 text-xs leading-5 text-red-600 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {/* Preview button */}
        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Search size={16} />
          Preview gift
          <ArrowRight size={16} />
        </button>

        <p className="text-center text-[10px] leading-5 text-gray-400 dark:text-white/25">
          Previewing a gift does not send TRBC or create a
          transaction.
        </p>
      </div>
    </form>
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
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]">
      <div className="border-b border-gray-100 px-5 py-5 dark:border-white/[0.06] sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <h2 className="text-base font-bold">
              Review your gift
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-white/35">
              Check the details before continuing.
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {/* Gift preview card */}
        <div className="rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.04] p-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
            <Gift size={27} />
          </div>

          <p className="mt-4 text-xs font-medium text-gray-500 dark:text-white/40">
            Gift amount
          </p>

          <p className="mt-1 text-3xl font-black tracking-tight text-gray-900 dark:text-white">
            {formattedAmount}
            <span className="ml-2 text-sm font-bold text-indigo-500 dark:text-indigo-400">
              TRBC
            </span>
          </p>

          <p className="mt-3 text-xs text-gray-500 dark:text-white/40">
            To{" "}
            <span className="font-bold text-gray-800 dark:text-white">
              {draft.recipient}
            </span>
          </p>
        </div>

        {/* Review rows */}
        <div className="mt-5 divide-y divide-gray-100 dark:divide-white/[0.06]">
          <ReviewRow
            label="Recipient"
            value={draft.recipient}
          />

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
            value="Preview only — not sent"
          />
        </div>

        {/* Transaction feedback */}
        {successMessage ? (
          <div
            role="status"
            className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4"
          >
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-emerald-500"
            />
        
            <div>
              <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                Gift sent successfully
              </p>
        
              <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
                {successMessage}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
            <ShieldCheck
              size={17}
              className="mt-0.5 shrink-0 text-indigo-500"
            />
        
            <p className="text-xs leading-5 text-gray-600 dark:text-white/45">
              Your gift will be processed by Tribe's server. The server
              checks the recipient and your available TRBC before
              transferring any coins.
            </p>
          </div>
        )}
        
        {/* Backend error */}
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-500/20 bg-red-500/[0.05] px-4 py-3 text-xs leading-5 text-red-600 dark:text-red-300"
          >
            {error}
          </div>
        )}
        
        {/* Actions */}
        {!successMessage && (
          <button
            type="button"
            onClick={onSend}
            disabled={sending}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Gift size={17} />
            {sending ? "Sending gift..." : "Send gift"}
          </button>
        )}
        
        <button
          type="button"
          onClick={onEdit}
          disabled={sending}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-bold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-white/60 dark:hover:bg-white/[0.04]"
        >
          <ArrowLeft size={16} />
          {successMessage ? "Back to gift details" : "Edit gift details"}
        </button>
      </div>
    </section>
  );
}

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
  return (
    <div
      className={`flex items-center gap-3 rounded-xl border p-3 ${
        active || complete
          ? "border-indigo-500/25 bg-indigo-500/[0.05]"
          : "border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
      }`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
          active || complete
            ? "bg-indigo-500 text-white"
            : "bg-gray-100 text-gray-400 dark:bg-white/[0.05] dark:text-white/25"
        }`}
      >
        {complete ? <CheckCircle2 size={16} /> : number}
      </div>

      <span
        className={`text-xs font-bold ${
          active || complete
            ? "text-gray-800 dark:text-white"
            : "text-gray-400 dark:text-white/30"
        }`}
      >
        {title}
      </span>
    </div>
  );
}

function InfoCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
          {icon}
        </div>

        <h3 className="text-xs font-bold text-gray-800 dark:text-white/80">
          {title}
        </h3>
      </div>

      <p className="mt-3 text-xs leading-5 text-gray-500 dark:text-white/35">
        {description}
      </p>
    </div>
  );
}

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
    <div className="flex items-start justify-between gap-4 py-4">
      <span className="shrink-0 text-xs text-gray-500 dark:text-white/35">
        {label}
      </span>

      <span
        className={`max-w-[65%] break-words text-right text-xs leading-5 ${
          highlighted
            ? "font-black text-indigo-500 dark:text-indigo-400"
            : "font-semibold text-gray-800 dark:text-white/75"
        }`}
      >
        {value}
      </span>
    </div>
  );
}