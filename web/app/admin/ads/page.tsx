"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import AppLink from "@/components/AppLink";

import {
  Plus,
  Search,
  Trash2,
  Edit,
  RefreshCw,
  Megaphone,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import {
  getAdminAds,
  createAd,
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

const INITIAL_FORM: AdForm = {
  name: "",
  location: "in_feed",
  type: "custom",
  title: "",
  image_url: "",
  target_url: "",
  html_code: "",
  priority: 1,
  internal: false,
  active: true,
  start_date: "",
  end_date: "",
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString();
}

function getLocationLabel(location: AdLocation) {
  return (
    LOCATIONS.find((item) => item.value === location)?.label ??
    location
  );
}

export default function AdminAdsPage() {
  const [ads, setAds] = useState<AdminAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [active, setActive] = useState("");

  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [next, setNext] = useState<string | null>(null);
  const [previous, setPrevious] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState<AdForm>(INITIAL_FORM);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  const loadAds = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAdminAds({
        page,
        location: location
          ? (location as AdLocation)
          : undefined,
        active: active === ""
          ? undefined
          : active === "true",
        search: search.trim() || undefined,
      });

      setAds(response.results);
      setCount(response.count);
      setNext(response.next);
      setPrevious(response.previous);
    } catch (err) {
      console.error("Failed to load advertisements:", err);

      setError(
        "Unable to load advertisements. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [page, location, active, search]);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  function updateForm<K extends keyof AdForm>(
    key: K,
    value: AdForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function handleCreateAd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await createAd({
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
        start_date: form.start_date || null,
        end_date: form.end_date || null,
      });

      setForm(INITIAL_FORM);
      setShowCreateModal(false);
      setPage(1);

      setSuccess("Advertisement created successfully.");

      await loadAds();
    } catch (err) {
      console.error("Failed to create advertisement:", err);

      setError(
        "Could not create advertisement. Check the form and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(ad: AdminAd) {
    try {
      setError("");
      setSuccess("");

      await updateAd(ad.id, {
        active: !ad.active,
      });

      setSuccess(
        `Advertisement ${ad.active ? "deactivated" : "activated"}.`
      );

      await loadAds();
    } catch (err) {
      console.error("Failed to update advertisement:", err);

      setError("Could not update advertisement status.");
    }
  }

  async function handleDeleteAd(ad: AdminAd) {
    const confirmed = window.confirm(
      `Delete "${ad.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteAd(ad.id);

      setSuccess("Advertisement deleted successfully.");

      await loadAds();
    } catch (err) {
      console.error("Failed to delete advertisement:", err);

      setError("Could not delete advertisement.");
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    loadAds();
  }

  function resetFilters() {
    setSearch("");
    setLocation("");
    setActive("");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-6 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-blue-400">
              <Megaphone size={22} />

              <span className="text-sm font-medium">
                Tribe Advertising
              </span>
            </div>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Advertisements
            </h1>

            <p className="mt-1 text-sm text-zinc-400">
              Manage advertising campaigns and placements across Tribe.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setForm(INITIAL_FORM);
              setError("");
              setShowCreateModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Create Advertisement
          </button>
        </div>

        {/* Notifications */}
        {error && (
          <div className="mb-5 flex items-center justify-between rounded-lg border border-red-800 bg-red-950/40 px-4 py-3 text-sm text-red-300">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center justify-between rounded-lg border border-green-800 bg-green-950/40 px-4 py-3 text-sm text-green-300">
            <span>{success}</span>

            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-400">
              Total Advertisements
            </p>

            <p className="mt-2 text-3xl font-bold">
              {count}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-400">
              Active on This Page
            </p>

            <p className="mt-2 text-3xl font-bold text-green-400">
              {ads.filter((ad) => ad.active).length}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-400">
              Inactive on This Page
            </p>

            <p className="mt-2 text-3xl font-bold text-red-400">
              {ads.filter((ad) => !ad.active).length}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
          <form
            onSubmit={handleSearch}
            className="grid grid-cols-1 gap-3 md:grid-cols-4"
          >
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search advertisements..."
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="">All Locations</option>

              {LOCATIONS.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>

            <select
              value={active}
              onChange={(event) => {
                setActive(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold hover:bg-blue-700"
              >
                <Search size={16} />
                Search
              </button>

              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                className="rounded-lg border border-zinc-700 px-3 text-zinc-300 hover:bg-zinc-800"
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </form>
        </div>

        {/* Advertisement Table */}
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
          <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
            <h2 className="font-semibold">
              Advertisement List
            </h2>

            <span className="text-xs text-zinc-500">
              {count} total records
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-60 items-center justify-center gap-3 text-sm text-zinc-400">
              <RefreshCw
                size={19}
                className="animate-spin"
              />
              Loading advertisements...
            </div>
          ) : ads.length === 0 ? (
            <div className="flex min-h-60 flex-col items-center justify-center px-4 text-center">
              <Megaphone
                size={35}
                className="mb-3 text-zinc-600"
              />

              <p className="font-medium">
                No advertisements found
              </p>

              <p className="mt-1 text-sm text-zinc-500">
                Create an advertisement or change your filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-950/60 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-5 py-4">Advertisement</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Type</th>
                    <th className="px-5 py-4">Priority</th>
                    <th className="px-5 py-4">Clicks</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Dates</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-800">
                  {ads.map((ad) => (
                    <tr
                      key={ad.id}
                      className="transition hover:bg-zinc-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="font-medium text-zinc-100">
                          {ad.name}
                        </div>

                        <div className="mt-1 max-w-52 truncate text-xs text-zinc-500">
                          {ad.title || "No title"}
                        </div>

                        {ad.internal && (
                          <span className="mt-1 inline-block text-xs text-blue-400">
                            Internal
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-zinc-300">
                        {getLocationLabel(ad.location)}
                      </td>

                      <td className="px-5 py-4 capitalize text-zinc-300">
                        {ad.type}
                      </td>

                      <td className="px-5 py-4 text-zinc-300">
                        {ad.priority}
                      </td>

                      <td className="px-5 py-4 text-zinc-300">
                        {ad.click_count ?? 0}
                      </td>

                      <td className="px-5 py-4">
                        {ad.active ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-400">
                            <CheckCircle2 size={13} />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-400">
                            <XCircle size={13} />
                            Inactive
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-xs text-zinc-400">
                        <div>
                          Start: {formatDate(ad.start_date)}
                        </div>

                        <div className="mt-1">
                          End: {formatDate(ad.end_date)}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(ad)}
                            title={ad.active ? "Deactivate" : "Activate"}
                            className="rounded-lg border border-zinc-700 p-2 text-zinc-300 hover:bg-zinc-800"
                          >
                            {ad.active ? (
                              <XCircle size={16} />
                            ) : (
                              <CheckCircle2 size={16} />
                            )}
                          </button>

                          <AppLink
                            href={`/admin/ads/${ad.id}`}
                            title="Edit advertisement"
                            className="rounded-lg border border-zinc-700 p-2 text-blue-400 hover:bg-zinc-800"
                          >
                            <Edit size={16} />
                          </AppLink>

                          <button
                            type="button"
                            onClick={() => handleDeleteAd(ad)}
                            title="Delete advertisement"
                            className="rounded-lg border border-zinc-700 p-2 text-red-400 hover:bg-zinc-800"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-800 px-5 py-4 sm:flex-row">
            <p className="text-xs text-zinc-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!previous || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Previous
              </button>

              <button
                type="button"
                disabled={!next || loading}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Create Advertisement Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold">
                  Create Advertisement
                </h2>

                <p className="mt-1 text-xs text-zinc-500">
                  Add an advertisement to Tribe.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleCreateAd}
              className="max-h-[75vh] space-y-4 overflow-y-auto p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    placeholder="Campaign name"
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
                    placeholder="Display title"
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

              {form.type === "custom" && (
                <div>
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
                </div>
              )}

              <div>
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
                    HTML / Ad Network Code *
                  </label>

                  <textarea
                    required
                    rows={7}
                    value={form.html_code}
                    onChange={(event) =>
                      updateForm("html_code", event.target.value)
                    }
                    placeholder="Paste the advertising network code here..."
                    className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 font-mono text-xs outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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

              <div className="flex flex-wrap gap-5 border-t border-zinc-800 pt-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(event) =>
                      updateForm("active", event.target.checked)
                    }
                    className="h-4 w-4 accent-blue-600"
                  />
                  Active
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
                  Internal advertisement
                </label>
              </div>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-zinc-800 pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={submitting}
                  className="rounded-lg border border-zinc-700 px-5 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting && (
                    <RefreshCw
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {submitting ? "Creating..." : "Create Advertisement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}