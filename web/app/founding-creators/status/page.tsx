"use client";

import { useContext, useEffect, useState } from "react";
import { useNavigation } from "@/utils/useNavigation";
import { UserContext } from "@/components/UserContext";
import { apiRequest } from "@/utils/api";

interface Application {
  id: number;
  creator_category: string;
  social_media_handle: string;
  audience_size: number;
  introduction: string;
  status: "pending" | "approved" | "rejected" | "withdrawn";
  review_note?: string;
  reviewed_at?: string | null;
  created_at: string;
}

interface Membership {
  username: string;
  full_name?: string;
  avatar?: string;
  creator_number: string;
  status: "active" | "inactive" | "suspended";
  approved_at?: string | null;
}

interface CreatorStatusResponse {
  application: Application | null;
  membership: Membership | null;
  is_founding_creator: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  lifestyle: "Lifestyle",
  fashion: "Fashion",
  beauty: "Beauty",
  comedy: "Comedy",
  entertainment: "Entertainment",
  football: "Football",
  sports: "Sports",
  gaming: "Gaming",
  music: "Music",
  education: "Education",
  technology: "Technology",
  influencer: "Influencer / Digital Creator",
  other: "Other",
};

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function StatusIcon({
  type,
}: {
  type: "pending" | "approved" | "rejected" | "inactive";
}) {
  const symbols = {
    pending: "◷",
    approved: "✓",
    rejected: "!",
    inactive: "•",
  };

  return (
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-3xl">
      {symbols[type]}
    </div>
  );
}

export default function FoundingCreatorStatusPage() {
  const { replace, push } = useNavigation();

  const context = useContext(UserContext);

  const user = context?.user ?? null;
  const loadingUser = context?.loadingUser ?? true;
  const authReady = context?.authReady ?? false;

  const [data, setData] =
    useState<CreatorStatusResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authReady && !loadingUser && !user) {
      replace(
        `/auth/login?next=${encodeURIComponent(
          "/founding-creators/status"
        )}`
      );
    }
  }, [authReady, loadingUser, user, replace]);

  useEffect(() => {
    if (!authReady || loadingUser || !user) {
      return;
    }

    let cancelled = false;

    const loadStatus = async () => {
      setLoading(true);
      setError("");

      try {
        const response =
          await apiRequest<CreatorStatusResponse>(
            "/api/founding-creators/me/",
            {
              method: "GET",
            }
          );

        if (!cancelled) {
          setData(response);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.detail ||
              "We couldn't load your application status. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadStatus();

    return () => {
      cancelled = true;
    };
  }, [authReady, loadingUser, user]);

  if (!authReady || loadingUser || !user || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080D19] px-6 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-purple-500" />
          <p className="text-sm text-gray-400">
            Loading your Founding Creator status...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080D19] px-5 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
          <h1 className="text-xl font-bold">
            Unable to load your status
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            {error}
          </p>

          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold hover:bg-purple-500"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  const membership = data?.membership;
  const application = data?.application;

  return (
    <main className="min-h-screen bg-[#080D19] px-4 py-16 text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-10 text-center">
          <span className="inline-flex rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-purple-300">
            Tribe Founding Creators
          </span>

          <h1 className="mt-6 text-3xl font-bold sm:text-4xl">
            Your creator journey
          </h1>

          <p className="mt-3 text-sm leading-7 text-gray-400">
            View your application and membership status.
          </p>
        </div>

        {data?.is_founding_creator &&
        membership?.status === "active" ? (
          <section className="rounded-2xl border border-green-500/20 bg-green-500/[0.06] p-6 text-center sm:p-9">
            <StatusIcon type="approved" />

            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-green-300">
              Membership active
            </p>

            <h2 className="mt-3 text-2xl font-bold">
              Welcome, Founding Creator!
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-300">
              Your application has been approved. You are
              officially part of the Tribe Founding Creators
              programme.
            </p>

            <div className="mt-7 rounded-xl border border-white/10 bg-black/20 p-5">
              <p className="text-xs text-gray-400">
                Your Founding Creator number
              </p>

              <p className="mt-2 text-xl font-bold tracking-wider text-green-300">
                {membership.creator_number}
              </p>

              {membership.approved_at && (
                <p className="mt-3 text-xs text-gray-500">
                  Approved on {formatDate(membership.approved_at)}
                </p>
              )}
            </div>

            <button
              onClick={() => push("/main/home")}
              className="mt-7 w-full rounded-xl bg-purple-600 px-6 py-4 text-sm font-bold hover:bg-purple-500 sm:w-auto"
            >
              Explore Tribe
            </button>
          </section>
        ) : membership ? (
          <section className="rounded-2xl border border-yellow-500/20 bg-yellow-500/[0.05] p-6 text-center sm:p-9">
            <StatusIcon type="inactive" />

            <h2 className="mt-5 text-2xl font-bold">
              Membership currently inactive
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              Your Founding Creator membership is currently{" "}
              {membership.status}. Please contact the Tribe team
              if you need clarification.
            </p>

            <button
              onClick={() => push("/")}
              className="mt-7 rounded-xl border border-white/10 px-6 py-3 text-sm font-semibold hover:bg-white/5"
            >
              Return home
            </button>
          </section>
        ) : application?.status === "pending" ? (
          <section className="rounded-2xl border border-yellow-500/20 bg-yellow-500/[0.05] p-6 text-center sm:p-9">
            <StatusIcon type="pending" />

            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-yellow-300">
              Application pending
            </p>

            <h2 className="mt-3 text-2xl font-bold">
              Your application is under review
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              Thank you for applying to become a Tribe Founding
              Creator. Our team will review your application.
              You can return here to check for updates.
            </p>

            <div className="mt-7 rounded-xl border border-white/10 bg-black/20 p-5 text-left">
              <p className="text-xs text-gray-500">
                APPLICATION REFERENCE
              </p>

              <p className="mt-1 font-semibold">
                #{application.id}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">
                    Category
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {CATEGORY_LABELS[application.creator_category] ||
                      application.creator_category}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Submitted
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {formatDate(application.created_at)}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => push("/")}
              className="mt-7 rounded-xl border border-white/10 px-6 py-3 text-sm font-semibold hover:bg-white/5"
            >
              Return home
            </button>
          </section>
        ) : application?.status === "rejected" ? (
          <section className="rounded-2xl border border-red-500/20 bg-red-500/[0.05] p-6 text-center sm:p-9">
            <StatusIcon type="rejected" />

            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
              Application not approved
            </p>

            <h2 className="mt-3 text-2xl font-bold">
              Thank you for your interest
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              Your application was not approved at this time.
              We appreciate your interest in the Tribe Founding
              Creators programme.
            </p>

            {application.review_note && (
              <div className="mt-6 rounded-xl border border-white/10 bg-black/20 p-5 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Review feedback
                </p>

                <p className="mt-3 text-sm leading-7 text-gray-300">
                  {application.review_note}
                </p>
              </div>
            )}

            <button
              onClick={() => push("/founding-creators")}
              className="mt-7 rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold hover:bg-purple-500"
            >
              Back to Founding Creators
            </button>
          </section>
        ) : application?.status === "withdrawn" ? (
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-7 text-center">
            <h2 className="text-2xl font-bold">
              Application withdrawn
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              Your previous application has been withdrawn.
              Contact the Tribe team if you would like to
              discuss applying again.
            </p>
          </section>
        ) : (
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-7 text-center sm:p-9">
            <h2 className="text-2xl font-bold">
              You haven't applied yet
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              Your Founding Creator journey starts with an
              application. Tell us about your creative work
              and what you would bring to Tribe.
            </p>

            <button
              onClick={() =>
                push("/founding-creators/apply")
              }
              className="mt-7 rounded-xl bg-purple-600 px-6 py-4 text-sm font-bold hover:bg-purple-500"
            >
              Start your application
            </button>
          </section>
        )}

        <div className="mt-8 text-center">
          <button
            onClick={() => push("/founding-creators")}
            className="text-sm text-gray-500 transition hover:text-white"
          >
            ← Back to Founding Creators
          </button>
        </div>
      </div>
    </main>
  );
}
