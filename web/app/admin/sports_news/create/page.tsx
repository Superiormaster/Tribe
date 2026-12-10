"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Image as ImageIcon,
  Loader2,
  Save,
  X,
} from "lucide-react";

import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";
import { uploadFile } from "@/utils/mediaUpload/uploadFile";

type Team = {
  id: number;
  name: string;
  shortName?: string;
  code?: string;
};

type Competition = {
  id: number;
  name: string;
  shortName?: string;
};

type Match = {
  id: number;
  homeTeam?: {
    id: number;
    name: string;
  };
  awayTeam?: {
    id: number;
    name: string;
  };
  kickoffTime?: string;
  date?: string;
};

type FormData = {
  title: string;
  excerpt: string;
  image: string;
  superiorNewsUrl: string;
  category: string;
  tags: string;
  team: string;
  competition: string;
  match: string;
  status: "draft" | "published";
  featured: boolean;
};

function normalizeUrl(value: string) {
  const url = value.trim();

  if (!url) {
    return "";
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `https://${url}`;
}

export default function CreateSportsNewsPage() {
  const { push } = useNavigation();

  const [form, setForm] = useState<FormData>({
    title: "",
    excerpt: "",
    image: "",
    superiorNewsUrl: "",
    category: "",
    tags: "",
    team: "",
    competition: "",
    match: "",
    status: "draft",
    featured: false,
  });
  
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const isEditMode = Boolean(editId);

  const [teams, setTeams] = useState<Team[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingArticle, setLoadingArticle] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadOptions();
  
    if (editId) {
      loadArticle(editId);
    }
  }, [editId]);

  async function loadArticle(articleId: string) {
    setLoadingArticle(true);
    setError("");
  
    try {
      const response = await apiRequest(
        `api/admin/news/${articleId}/`
      );
  
      console.log("SPORTS NEWS FOR EDIT:", response);
  
      const article = response;
  
      setForm({
        title: article.title ?? "",
        excerpt: article.excerpt ?? "",
        image: article.image ?? "",
        superiorNewsUrl: article.superiorNewsUrl ?? "",
        category: article.category ?? "",
        tags: Array.isArray(article.tags)
          ? article.tags.join(", ")
          : "",
        team: article.team
          ? String(article.team)
          : "",
        competition: article.competition
          ? String(article.competition)
          : "",
        match: article.match
          ? String(article.match)
          : "",
        status:
          article.status === "published"
            ? "published"
            : "draft",
        featured: Boolean(article.featured),
      });
    } catch (err) {
      console.error(err);
  
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the sports news article."
      );
    } finally {
      setLoadingArticle(false);
    }
  }

  async function loadOptions() {
    setLoadingOptions(true);
    setError("");

    try {
      const [
        teamsResponse,
        competitionsResponse,
        matchesResponse,
      ] = await Promise.all([
        apiRequest("api/sports/teams/"),
        apiRequest("api/sports/competitions/"),
        apiRequest("api/sports/matches/today/"),
      ]);

      setTeams(
        Array.isArray(teamsResponse)
          ? teamsResponse
          : teamsResponse?.results ?? []
      );

      setCompetitions(
        Array.isArray(competitionsResponse)
          ? competitionsResponse
          : competitionsResponse?.results ?? []
      );

      setMatches(
        Array.isArray(matchesResponse)
          ? matchesResponse
          : matchesResponse?.results ?? []
      );
    } catch (err) {
      console.error(err);

      setError(
        "Unable to load sports data. Please refresh and try again."
      );
    } finally {
      setLoadingOptions(false);
    }
  }

  function updateField<K extends keyof FormData>(
    field: K,
    value: FormData[K]
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleImageChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setError("");
    setSuccess("");

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);

      const result = await uploadFile({
        file,
        onProgress: setUploadProgress,
      });

      const originalUrl = Array.isArray(
        result.original_url
      )
        ? result.original_url[0]
        : result.original_url;

      if (!originalUrl) {
        throw new Error(
          "Upload completed but no image URL was returned."
        );
      }

      updateField(
        "image",
        originalUrl
      );

      setSuccess("Image uploaded successfully.");
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Image upload failed."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function removeImage() {
    updateField("image", "");
    setUploadProgress(0);
  }

  async function handleSubmit(
    submitStatus: "draft" | "published"
  ) {
    setError("");
    setSuccess("");
  
    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
  
    if (!form.excerpt.trim()) {
      setError("Caption / excerpt is required.");
      return;
    }
  
    const normalizedSuperiorNewsUrl =
      normalizeUrl(form.superiorNewsUrl);
  
    if (!normalizedSuperiorNewsUrl) {
      setError("Superior News article URL is required.");
      return;
    }
  
    try {
      new URL(normalizedSuperiorNewsUrl);
    } catch {
      setError("Please enter a valid Superior News URL.");
      return;
    }
  
    try {
      setSaving(true);
  
      const tags = form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
  
      const payload = {
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        image: form.image || "",
        superior_news_url: normalizedSuperiorNewsUrl,
        category: form.category.trim(),
        tags,
        team: form.team
          ? Number(form.team)
          : null,
        competition: form.competition
          ? Number(form.competition)
          : null,
        match: form.match
          ? Number(form.match)
          : null,
        status: submitStatus,
        featured: form.featured,
      };
  
      const endpoint = isEditMode
        ? `api/admin/news/${editId}/update/`
        : "api/admin/news/create/";
  
      const method = isEditMode
        ? "PATCH"
        : "POST";
  
      const response = await apiRequest(
        endpoint,
        {
          method,
          data: payload,
        }
      );
  
      console.log(
        isEditMode
          ? "SPORTS NEWS UPDATED:"
          : "SPORTS NEWS CREATED:",
        response
      );
  
      setSuccess(
        isEditMode
          ? submitStatus === "published"
            ? "Sports news updated and published successfully."
            : "Sports news updated and saved as draft."
          : submitStatus === "published"
            ? "Sports news published successfully."
            : "Sports news saved as draft."
      );
  
      setTimeout(() => {
        push("/admin/sports_news");
      }, 700);
    } catch (err) {
      console.error(err);
  
      setError(
        err instanceof Error
          ? err.message
          : isEditMode
            ? "Unable to update sports news."
            : "Unable to create sports news."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Header */}

      <div className="flex items-center justify-between gap-4">

        <div>
          <button
            type="button"
            onClick={() =>
              push("/admin/sports_news")
            }
            className="mb-3 flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft size={16} />
            Sports News
          </button>

          <h1 className="text-2xl font-bold">
            {isEditMode
              ? "Update Sports News"
              : "Create Sports News"}
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {isEditMode
              ? "Update this sports story on Tribe."
              : "Add a sports story from Superior News to Tribe."}
          </p>
        </div>

      </div>

      {/* Error */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Success */}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
          {success}
        </div>
      )}
  
      {loadingArticle && (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-300">
          <Loader2
            size={16}
            className="animate-spin"
          />
          Loading sports news...
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
        className="space-y-6"
      >

        {/* Main information */}

        <section className="rounded-2xl bg-white p-5 shadow dark:bg-zinc-900 sm:p-6">

          <h2 className="text-lg font-semibold">
            Story Information
          </h2>

          <div className="mt-5 space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium">
                Headline
              </label>

              <input
                value={form.title}
                onChange={(e) =>
                  updateField(
                    "title",
                    e.target.value
                  )
                }
                placeholder="Enter the sports headline"
                className="w-full rounded-xl border border-gray-200 bg-white p-3 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Caption / Excerpt
              </label>

              <textarea
                value={form.excerpt}
                onChange={(e) =>
                  updateField(
                    "excerpt",
                    e.target.value
                  )
                }
                rows={4}
                placeholder="Short description shown on Tribe"
                className="w-full resize-none rounded-xl border border-gray-200 bg-white p-3 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Superior News Article URL
              </label>

              <input
                type="text"
                value={form.superiorNewsUrl}
                onChange={(e) =>
                  updateField(
                    "superiorNewsUrl",
                    e.target.value
                  )
                }
                onBlur={() => {
                  updateField(
                    "superiorNewsUrl",
                    normalizeUrl(form.superiorNewsUrl)
                  );
                }}
                placeholder="superiornews.app/..."
                className="w-full rounded-xl border border-gray-200 bg-white p-3 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-zinc-950"
              />

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                This is where users will go when they tap the news card.
              </p>
            </div>

          </div>

        </section>

        {/* Image */}

        <section className="rounded-2xl bg-white p-5 shadow dark:bg-zinc-900 sm:p-6">

          <h2 className="text-lg font-semibold">
            News Image
          </h2>

          <div className="mt-5">

            {form.image ? (
              <div className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700">

                <img
                  src={form.image}
                  alt="News preview"
                  className="max-h-[420px] w-full object-cover"
                />

                <button
                  type="button"
                  onClick={removeImage}
                  disabled={uploading}
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black disabled:opacity-50"
                >
                  <X size={18} />
                </button>

              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 px-6 py-12 text-center hover:border-indigo-400 dark:border-gray-700">

                {uploading ? (
                  <>
                    <Loader2
                      className="animate-spin text-indigo-600"
                      size={32}
                    />

                    <p className="mt-3 text-sm font-medium">
                      Uploading image...
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {uploadProgress}%
                    </p>
                  </>
                ) : (
                  <>
                    <ImageIcon
                      size={32}
                      className="text-gray-400"
                    />

                    <p className="mt-3 text-sm font-medium">
                      Upload news image
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Select an image from your device.
                    </p>
                  </>
                )}

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleImageChange}
                />

              </label>
            )}

          </div>

        </section>

        {/* Classification */}

        <section className="rounded-2xl bg-white p-5 shadow dark:bg-zinc-900 sm:p-6">

          <h2 className="text-lg font-semibold">
            Classification
          </h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium">
                Category
              </label>

              <input
                value={form.category}
                onChange={(e) =>
                  updateField(
                    "category",
                    e.target.value
                  )
                }
                placeholder="Premier League"
                className="w-full rounded-xl border border-gray-200 bg-white p-3 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Tags
              </label>

              <input
                value={form.tags}
                onChange={(e) =>
                  updateField(
                    "tags",
                    e.target.value
                  )
                }
                placeholder="Arsenal, Premier League, Football"
                className="w-full rounded-xl border border-gray-200 bg-white p-3 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-zinc-950"
              />

              <p className="mt-1 text-xs text-gray-500">
                Separate tags with commas.
              </p>
            </div>

          </div>

        </section>

        {/* Sports relationships */}

        <section className="rounded-2xl bg-white p-5 shadow dark:bg-zinc-900 sm:p-6">

          <h2 className="text-lg font-semibold">
            Sports Information
          </h2>

          {loadingOptions ? (
            <div className="mt-5 flex items-center gap-2 text-sm text-gray-500">
              <Loader2
                size={16}
                className="animate-spin"
              />
              Loading sports data...
            </div>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Team
                </label>

                <select
                  value={form.team}
                  onChange={(e) =>
                    updateField(
                      "team",
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-zinc-950"
                >
                  <option value="">
                    No team
                  </option>

                  {teams.map((team) => (
                    <option
                      key={team.id}
                      value={team.id}
                    >
                      {team.name}
                      {team.code
                        ? ` (${team.code})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Competition
                </label>

                <select
                  value={form.competition}
                  onChange={(e) =>
                    updateField(
                      "competition",
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-zinc-950"
                >
                  <option value="">
                    No competition
                  </option>

                  {competitions.map(
                    (competition) => (
                      <option
                        key={competition.id}
                        value={competition.id}
                      >
                        {competition.name}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="sm:col-span-2">

                <label className="mb-2 block text-sm font-medium">
                  Match
                </label>

                <select
                  value={form.match}
                  onChange={(e) =>
                    updateField(
                      "match",
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-zinc-950"
                >
                  <option value="">
                    No match
                  </option>

                  {matches.map((match) => (
                    <option
                      key={match.id}
                      value={match.id}
                    >
                      {match.homeTeam?.name ??
                        "Home"}{" "}
                      vs{" "}
                      {match.awayTeam?.name ??
                        "Away"}
                    </option>
                  ))}
                </select>

              </div>

            </div>
          )}

        </section>

        {/* Publishing */}

        <section className="rounded-2xl bg-white p-5 shadow dark:bg-zinc-900 sm:p-6">

          <h2 className="text-lg font-semibold">
            Publishing
          </h2>

          <div className="mt-5 space-y-5">

            <label className="flex cursor-pointer items-center gap-3">

              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) =>
                  updateField(
                    "featured",
                    e.target.checked
                  )
                }
                className="h-4 w-4 rounded"
              />

              <div>
                <p className="text-sm font-medium">
                  Featured news
                </p>

                <p className="text-xs text-gray-500">
                  Show this story as featured in sports sections.
                </p>
              </div>

            </label>

          </div>

        </section>

        {/* Actions */}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

          <button
            type="button"
            onClick={() =>
              push("/admin")
            }
            disabled={saving}
            className="rounded-xl border border-gray-200 px-5 py-3 font-medium hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>

          <div className="flex items-center justify-between gap-3 border-t pt-6">
            <button
              type="button"
              onClick={() => handleSubmit("draft")}
              disabled={
                saving ||
                uploading ||
                loadingOptions ||
                loadingArticle
              }
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Draft
            </button>
          
            <button
              type="button"
              onClick={() => handleSubmit("published")}
              disabled={
                saving ||
                uploading ||
                loadingOptions ||
                loadingArticle
              }
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Publish
            </button>
          </div>

        </div>

      </form>
    </div>
  );
}