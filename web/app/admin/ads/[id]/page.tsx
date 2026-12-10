"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import AppLink from "@/components/AppLink";
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";
import { getAdminAd } from "@/lib/ads/api";

import {
  ArrowLeft,
  Save,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import {
  getAdminAds,
  updateAd,
  deleteAd,
} from "@/lib/ads";

import type {
  AdminAd,
  AdLocation,
  AdType,
} from "@/lib/ads";

const LOCATIONS: {
  value: AdLocation;
  label: string;
}[] = [
  { value: "in_feed", label: "In Feed" },
  { value: "community_feed", label: "Community Feed" },
  { value: "sports", label: "Sports" },
  { value: "challenges", label: "Challenges" },
  { value: "full_page", label: "Full Page" },
];

const AD_TYPES: {
  value: AdType;
  label: string;
}[] = [
  { value: "custom", label: "Custom" },
  { value: "adsense", label: "Google AdSense" },
  { value: "monetag", label: "Monetag" },
  { value: "adsterra", label: "Adsterra" },
  { value: "html", label: "HTML" },
];

type AdForm = {
  name: string;
  location: AdLocation;
  type: AdType;
  title: string;
  image_url: string;
  target_url: string;
  html_code: string;
  priority: number;
  internal: boolean;
  active: boolean;
  start_date: string;
  end_date: string;
};

function toDateTimeLocal(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
}

function toISOString(value: string) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

function getInitialForm(ad: AdminAd): AdForm {
  return {
    name: ad.name ?? "",
    location: ad.location,
    type: ad.type,
    title: ad.title ?? "",
    image_url: ad.image_url ?? "",
    target_url: ad.target_url ?? "",
    html_code: ad.html_code ?? "",
    priority: ad.priority ?? 1,
    internal: ad.internal ?? false,
    active: ad.active ?? false,
    start_date: toDateTimeLocal(ad.start_date),
    end_date: toDateTimeLocal(ad.end_date),
  };
}

export default function EditAdvertisementPage() {
  const params = useParams();
  const { push, replace } = useNavigation();

  const id = Number(params.id);

  const [ad, setAd] = useState<AdminAd | null>(null);
  const [form, setForm] = useState<AdForm | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAdvertisement = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0) {
      setError("Invalid advertisement ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await getAdminAd(id);

      setAd(result);
      setForm(getInitialForm(result));
    } catch (err) {
      console.error("Failed to load advertisement:", err);
      setError("Could not load this advertisement.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAdvertisement();
  }, [loadAdvertisement]);

  function updateForm<K extends keyof AdForm>(
    key: K,
    value: AdForm[K]
  ) {
    setForm((current) => {
      if (!current) return current;

      return {
        ...current,
        [key]: value,
      };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form || !ad) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await updateAd(ad.id, {
        name: form.name.trim(),
        location: form.location,
        type: form.type,
        title: form.title.trim(),
        image_url: form.image_url.trim() || null,
        target_url: form.target_url.trim(),
        html_code: form.html_code.trim() || null,
        priority: form.priority,
        internal: form.internal,
        active: form.active,
        start_date: toISOString(form.start_date),
        end_date: toISOString(form.end_date),
      });

      setSuccess("Advertisement updated successfully.");

      await loadAdvertisement();
    } catch (err) {
      console.error("Failed to update advertisement:", err);
      setError("Could not update advertisement. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!ad) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${ad.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await deleteAd(ad.id);

      push("/admin/ads");
    } catch (err) {
      console.error("Failed to delete advertisement:", err);
      setError("Could not delete advertisement.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <RefreshCw className="mr-3 animate-spin" size={20} />
        Loading advertisement...
      </div>
    );
  }

  if (!form || !ad) {
    return (
      <div className="min-h-screen bg-zinc-950 px-4 py-10 text-zinc-100">
        <div className="mx-auto max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <AlertCircle className="mb-3 text-red-400" size={28} />

          <h1 className="text-xl font-bold">
            Advertisement not found
          </h1>

          <p className="mt-2 text-sm text-zinc-400">
            {error || "This advertisement may have been deleted or is unavailable."}
          </p>

          <AppLink
            href="/admin/ads"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-700"
          >
            <ArrowLeft size={16} />
            Back to Advertisements
          </AppLink>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-6 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <AppLink
              href="/admin/ads"
              className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to Advertisements
            </AppLink>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Edit Advertisement
            </h1>

            <p className="mt-1 text-sm text-zinc-400">
              Update campaign details and advertising settings.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                ad.active
                  ? "bg-green-500/10 text-green-400"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              {ad.active ? "Active" : "Inactive"}
            </span>

            <span className="text-xs text-zinc-500">
              ID: {ad.id}
            </span>
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-800 bg-red-950/40 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-green-800 bg-green-950/40 px-4 py-3 text-sm text-green-300">
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          {/* Basic Information */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="mb-5 text-lg font-semibold">
              Basic Information
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm text-zinc-300">
                  Advertisement Name *
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    updateForm("name", event.target.value)
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-zinc-300">
                  Advertisement Title
                </label>

                <input
                  value={form.title}
                  onChange={(event) =>
                    updateForm("title", event.target.value)
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-zinc-300">
                  Location *
                </label>

                <select
                  value={form.location}
                  onChange={(event) =>
                    updateForm(
                      "location",
                      event.target.value as AdLocation
                    )
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                  {LOCATIONS.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-zinc-300">
                  Advertisement Type *
                </label>

                <select
                  value={form.type}
                  onChange={(event) =>
                    updateForm(
                      "type",
                      event.target.value as AdType
                    )
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                  {AD_TYPES.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Advertisement Content */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="mb-5 text-lg font-semibold">
              Advertisement Content
            </h2>

            {form.type === "custom" && (
              <div className="mb-5">
                <label className="mb-1.5 block text-sm text-zinc-300">
                  Image URL
                </label>

                <input
                  type="url"
                  value={form.image_url}
                  onChange={(event) =>
                    updateForm("image_url", event.target.value)
                  }
                  placeholder="https://example.com/banner.jpg"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />

                {form.image_url && (
                  <div className="mt-4 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-950 p-2">
                    <p className="mb-2 text-xs text-zinc-500">
                      Image Preview
                    </p>

                    <img
                      src={form.image_url}
                      alt={form.title || form.name}
                      className="max-h-64 w-full rounded-md object-contain"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="mb-5">
              <label className="mb-1.5 block text-sm text-zinc-300">
                Target URL
              </label>

              <input
                type="url"
                value={form.target_url}
                onChange={(event) =>
                  updateForm("target_url", event.target.value)
                }
                placeholder="https://example.com"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {form.type !== "custom" && (
              <div>
                <label className="mb-1.5 block text-sm text-zinc-300">
                  HTML / Advertising Network Code
                </label>

                <textarea
                  rows={10}
                  value={form.html_code}
                  onChange={(event) =>
                    updateForm("html_code", event.target.value)
                  }
                  placeholder="Paste the advertising network code..."
                  className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 font-mono text-xs outline-none focus:border-blue-500"
                />

                <p className="mt-2 text-xs text-zinc-500">
                  Only use trusted advertising code. This code may execute JavaScript in visitors' browsers.
                </p>
              </div>
            )}
          </section>

          {/* Campaign Settings */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="mb-5 text-lg font-semibold">
              Campaign Settings
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm text-zinc-300">
                  Priority
                </label>

                <input
                  type="number"
                  min={0}
                  value={form.priority}
                  onChange={(event) =>
                    updateForm(
                      "priority",
                      Number(event.target.value)
                    )
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-zinc-300">
                  Start Date
                </label>

                <input
                  type="datetime-local"
                  value={form.start_date}
                  onChange={(event) =>
                    updateForm("start_date", event.target.value)
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-zinc-300">
                  End Date
                </label>

                <input
                  type="datetime-local"
                  value={form.end_date}
                  onChange={(event) =>
                    updateForm("end_date", event.target.value)
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-6 border-t border-zinc-800 pt-5">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) =>
                    updateForm("active", event.target.checked)
                  }
                  className="h-4 w-4 accent-blue-600"
                />
                Advertisement Active
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.internal}
                  onChange={(event) =>
                    updateForm("internal", event.target.checked)
                  }
                  className="h-4 w-4 accent-blue-600"
                />
                Internal Advertisement
              </label>
            </div>
          </section>

          {/* Metadata */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="mb-4 text-lg font-semibold">
              Advertisement Information
            </h2>

            <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-zinc-500">
                  Advertisement ID
                </p>

                <p className="mt-1 text-zinc-300">
                  {ad.id}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">
                  Total Clicks
                </p>

                <p className="mt-1 text-zinc-300">
                  {ad.click_count ?? 0}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">
                  Created
                </p>

                <p className="mt-1 text-zinc-300">
                  {new Date(ad.created_at).toLocaleString()}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">
                  Last Updated
                </p>

                <p className="mt-1 text-zinc-300">
                  {new Date(ad.updated_at).toLocaleString()}
                </p>
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col-reverse justify-between gap-3 pb-8 sm:flex-row">
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting || saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-800 px-5 py-3 text-sm font-semibold text-red-400 hover:bg-red-950/40 disabled:opacity-50"
            >
              {deleting ? (
                <RefreshCw size={17} className="animate-spin" />
              ) : (
                <Trash2 size={17} />
              )}

              {deleting ? "Deleting..." : "Delete Advertisement"}
            </button>

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <AppLink
                href="/admin/ads"
                className="rounded-lg border border-zinc-700 px-5 py-3 text-center text-sm text-zinc-300 hover:bg-zinc-800"
              >
                Cancel
              </AppLink>

              <button
                type="submit"
                disabled={saving || deleting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}

                {saving ? "Saving Changes..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}