"use client";

import { useContext, useEffect, useState } from "react";
import { useNavigation } from "@/utils/useNavigation";
import { UserContext } from "@/components/UserContext";
import { apiRequest } from "@/utils/api";

const CREATOR_CATEGORIES = [
  { value: "lifestyle", label: "Lifestyle" },
  { value: "fashion", label: "Fashion" },
  { value: "beauty", label: "Beauty" },
  { value: "comedy", label: "Comedy" },
  { value: "entertainment", label: "Entertainment" },
  { value: "football", label: "Football" },
  { value: "sports", label: "Other Sports" },
  { value: "gaming", label: "Gaming" },
  { value: "music", label: "Music" },
  { value: "education", label: "Education" },
  { value: "technology", label: "Technology" },
  { value: "influencer", label: "Influencer / Digital Creator" },
  { value: "other", label: "Other" },
];

interface ApplicationResponse {
  id: number;
  status: string;
}

function getErrorMessage(error: any): string {
  if (!error) {
    return "Something went wrong. Please try again.";
  }

  if (typeof error === "string") {
    return error;
  }

  if (error.detail) {
    return String(error.detail);
  }

  if (error.non_field_errors) {
    return Array.isArray(error.non_field_errors)
      ? error.non_field_errors.join(" ")
      : String(error.non_field_errors);
  }

  const firstField = Object.keys(error).find(
    (key) => key !== "status"
  );

  if (firstField) {
    const value = error[firstField];

    return Array.isArray(value)
      ? value.join(" ")
      : String(value);
  }

  return "Unable to submit your application. Please try again.";
}

export default function ApplicationForm() {
  const { replace, push } = useNavigation();

  const context = useContext(UserContext);

  const user = context?.user ?? null;
  const loadingUser = context?.loadingUser ?? true;
  const authReady = context?.authReady ?? false;

  const [category, setCategory] = useState("");
  const [socialMediaHandle, setSocialMediaHandle] = useState("");
  const [audienceSize, setAudienceSize] = useState("");
  const [introduction, setIntroduction] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (authReady && !loadingUser && !user) {
      const destination = "/founding-creators/apply";

      replace(
        `/auth/login?next=${encodeURIComponent(destination)}`
      );
    }
  }, [authReady, loadingUser, user, replace]);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!category) {
      setErrorMessage("Please select your creator category.");
      return;
    }

    if (introduction.trim().length < 20) {
      setErrorMessage(
        "Please tell us about yourself in at least 20 characters."
      );
      return;
    }

    if (introduction.trim().length > 1500) {
      setErrorMessage(
        "Your introduction must not exceed 1,500 characters."
      );
      return;
    }

    const parsedAudienceSize = Number(audienceSize || 0);

    if (
      !Number.isInteger(parsedAudienceSize) ||
      parsedAudienceSize < 0 ||
      parsedAudienceSize > 100000000
    ) {
      setErrorMessage(
        "Please enter a valid audience size."
      );
      return;
    }

    setSubmitting(true);

    try {
      const response = await apiRequest<ApplicationResponse>(
        "/api/founding-creators/apply/",
        {
          method: "POST",
          data: {
            creator_category: category,
            social_media_handle: socialMediaHandle.trim(),
            audience_size: parsedAudienceSize,
            introduction: introduction.trim(),
          },
        }
      );

      setSuccessMessage(
        "Your application has been submitted successfully."
      );

      push("/founding-creators/status");
    } catch (error: any) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || loadingUser) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-[#080D19] px-6">
        <div className="text-center">
          <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-[#8B5CF6]" />
          <p className="text-sm text-gray-400">
            Preparing your application...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-[#080D19] px-6">
        <p className="text-sm text-gray-400">
          Redirecting you to sign in...
        </p>
      </div>
    );
  }

  return (
    <section className="min-h-screen bg-[#080D19] px-4 py-16 text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-10 text-center">
          <span className="inline-flex rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-purple-300">
            Tribe Founding Creators
          </span>

          <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
            Apply to become a Founding Creator
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">
            Tell us about your creative work, the content you
            make, and what you hope to contribute to Tribe.
            Our team will review your application.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-black/20 sm:p-8"
        >
          <div>
            <label
              htmlFor="creator-category"
              className="mb-2 block text-sm font-semibold text-gray-200"
            >
              Creator category
              <span className="ml-1 text-red-400">*</span>
            </label>

            <select
              id="creator-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white outline-none transition focus:border-purple-500"
            >
              <option value="">Select your category</option>

              {CREATOR_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="social-media"
              className="mb-2 block text-sm font-semibold text-gray-200"
            >
              Social media handle or profile link
            </label>

            <input
              id="social-media"
              type="text"
              value={socialMediaHandle}
              onChange={(event) =>
                setSocialMediaHandle(event.target.value)
              }
              maxLength={255}
              placeholder="@yourusername or profile URL"
              className="w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-purple-500"
            />

            <p className="mt-2 text-xs text-gray-500">
              Optional. You can share a profile where we can
              learn more about your work.
            </p>
          </div>

          <div>
            <label
              htmlFor="audience-size"
              className="mb-2 block text-sm font-semibold text-gray-200"
            >
              Approximate audience size
            </label>

            <input
              id="audience-size"
              type="number"
              min="0"
              max="100000000"
              step="1"
              value={audienceSize}
              onChange={(event) =>
                setAudienceSize(event.target.value)
              }
              placeholder="e.g. 2500"
              className="w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-purple-500"
            />

            <p className="mt-2 text-xs text-gray-500">
              You can enter zero if you are just starting out.
              Audience size does not guarantee acceptance.
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label
                htmlFor="introduction"
                className="block text-sm font-semibold text-gray-200"
              >
                Tell us about yourself
                <span className="ml-1 text-red-400">*</span>
              </label>

              <span className="text-xs text-gray-500">
                {introduction.length}/1500
              </span>
            </div>

            <textarea
              id="introduction"
              value={introduction}
              onChange={(event) =>
                setIntroduction(event.target.value)
              }
              required
              minLength={20}
              maxLength={1500}
              rows={7}
              placeholder="What kind of content do you create? What inspires your work? What would you like to bring to Tribe?"
              className="w-full resize-y rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm leading-7 text-white outline-none transition placeholder:text-gray-600 focus:border-purple-500"
            />

            <p className="mt-2 text-xs text-gray-500">
              Write at least 20 characters. Maximum 1,500
              characters.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-300"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-300"
            >
              {successMessage}
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs leading-6 text-gray-400">
              Submitting an application does not automatically
              make you a Founding Creator. Applications are
              reviewed by the Tribe team. Membership and the
              Founding Creator badge are granted only after
              approval.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center rounded-xl bg-purple-600 px-6 py-4 text-sm font-bold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? "Submitting application..."
              : "Submit application"}
          </button>

          <p className="text-center text-xs text-gray-500">
            By applying, you agree to follow Tribe's community
            guidelines and platform policies.
          </p>
        </form>
      </div>
    </section>
  );
}
