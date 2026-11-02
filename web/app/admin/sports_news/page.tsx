"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";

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
};

type NewsItem = {
  id: number;
  title: string;
  slug?: string;
  excerpt?: string;
  image?: string | null;

  superiorNewsUrl?: string | null;

  category?: string;
  tags?: string[];

  team?: number | null;
  competition?: number | null;
  match?: number | null;

  teamInfo?: Team | null;
  competitionInfo?: Competition | null;
  matchInfo?: Match | null;

  status: "draft" | "published";
  featured?: boolean;

  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

type PaginatedResponse = {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: NewsItem[];
};

export default function SportsNewsPage() {
  const { push } = useNavigation();

  const [news, setNews] = useState<NewsItem[]>(
    []
  );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] =
    useState(1);

  const [searchInput, setSearchInput] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState("");

  const [activeMenuId, setActiveMenuId] =
    useState<number | null>(null);

  const [actionModal, setActionModal] =
    useState<NewsItem | null>(null);

  const [deleteModal, setDeleteModal] =
    useState<NewsItem | null>(null);

  const [processing, setProcessing] =
    useState(false);

  useEffect(() => {
    loadNews();
  }, [page, search, statusFilter]);

  async function loadNews() {
    setLoading(true);
    setError("");

    try {
      const params =
        new URLSearchParams();

      params.set(
        "page",
        String(page)
      );

      params.set(
        "page_size",
        String(pageSize)
      );

      if (search.trim()) {
        params.set(
          "search",
          search.trim()
        );
      }

      if (statusFilter) {
        params.set(
          "status",
          statusFilter
        );
      }

      const response: PaginatedResponse =
        await apiRequest(
          `api/admin/news/?${params.toString()}`
        );

      setNews(
        Array.isArray(
          response?.results
        )
          ? response.results
          : []
      );

      const count =
        Number(response?.count) || 0;

      setTotalPages(
        Math.max(
          1,
          Math.ceil(
            count / pageSize
          )
        )
      );
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load sports news."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(
    event: React.FormEvent
  ) {
    event.preventDefault();

    setPage(1);
    setSearch(
      searchInput.trim()
    );
  }

  function openActions(
    article: NewsItem
  ) {
    setActiveMenuId(null);
    setActionModal(article);
  }

  function updateNews(
    article: NewsItem
  ) {
    setActionModal(null);

    push(
      `/admin/sports_news/create?edit=${article.id}`
    );
  }

  async function publishNews(
    article: NewsItem
  ) {
    if (
      article.status !== "draft"
    ) {
      return;
    }

    try {
      setProcessing(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `api/admin/news/${article.id}/update/`,
        {
          method: "PATCH",
          data: {
            status: "published",
          },
        }
      );

      setSuccess(
        "Sports news published successfully."
      );

      setActionModal(null);

      await loadNews();
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to publish sports news."
      );
    } finally {
      setProcessing(false);
    }
  }

  async function deleteNews(
    article: NewsItem
  ) {
    try {
      setProcessing(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `api/admin/news/${article.id}/delete/`,
        {
          method: "DELETE",
        }
      );

      setSuccess(
        "Sports news deleted successfully."
      );

      setDeleteModal(null);
      setActionModal(null);

      /*
       * If the deleted article was
       * the last article on this page,
       * move back one page.
       */
      if (
        news.length === 1 &&
        page > 1
      ) {
        setPage(
          (current) =>
            current - 1
        );
      } else {
        await loadNews();
      }
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete sports news."
      );
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">

      {/* Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-2xl font-bold">
            Sports News
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage published sports stories and drafts.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            push(
              "/admin/sports_news/create"
            )
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus size={17} />
          Create Sports News
        </button>

      </div>

      {/* Messages */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
          {success}
        </div>
      )}

      {/* Filters */}

      <section className="rounded-2xl bg-white p-4 shadow dark:bg-zinc-900 sm:p-5">

        <div className="flex flex-col gap-3 md:flex-row">

          <form
            onSubmit={
              handleSearch
            }
            className="flex flex-1 gap-2"
          >
            <div className="relative flex-1">

              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={
                  searchInput
                }
                onChange={(e) =>
                  setSearchInput(
                    e.target.value
                  )
                }
                placeholder="Search sports news..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-zinc-950"
              />

            </div>

            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Search
            </button>
          </form>

          <select
            value={
              statusFilter
            }
            onChange={(e) => {
              setStatusFilter(
                e.target.value
              );
              setPage(1);
            }}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none dark:border-gray-700 dark:bg-zinc-950"
          >
            <option value="">
              All Status
            </option>

            <option value="published">
              Published
            </option>

            <option value="draft">
              Draft
            </option>
          </select>

        </div>

      </section>

      {/* News list */}

      <section className="overflow-hidden rounded-2xl bg-white shadow dark:bg-zinc-900">

        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-gray-500">

            <Loader2
              size={21}
              className="mr-2 animate-spin"
            />

            Loading sports news...

          </div>
        ) : news.length === 0 ? (
          <div className="py-20 text-center">

            <ImageIcon
              size={38}
              className="mx-auto text-gray-300"
            />

            <p className="mt-4 font-medium">
              No sports news found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Try another search or create a new story.
            </p>

          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-zinc-800">

            {news.map(
              (article) => (
                <article
                  key={article.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6"
                >

                  {/* Image */}

                  <div className="h-40 w-full shrink-0 overflow-hidden rounded-xl bg-gray-100 dark:bg-zinc-800 sm:h-24 sm:w-40">

                    {article.image ? (
                      <img
                        src={
                          article.image
                        }
                        alt={
                          article.title
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-400">
                        <ImageIcon
                          size={28}
                        />
                      </div>
                    )}

                  </div>

                  {/* Content */}

                  <div className="min-w-0 flex-1">

                    <div className="flex flex-wrap items-center gap-2">

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          article.status ===
                          "published"
                            ? "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300"
                            : "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-300"
                        }`}
                      >
                        {article.status ===
                        "published"
                          ? "Published"
                          : "Draft"}
                      </span>

                      {article.featured && (
                        <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                          Featured
                        </span>
                      )}

                      {article.category && (
                        <span className="text-xs text-gray-500">
                          {
                            article.category
                          }
                        </span>
                      )}

                    </div>

                    <h2 className="mt-2 line-clamp-2 font-semibold">
                      {
                        article.title
                      }
                    </h2>

                    {article.excerpt && (
                      <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                        {
                          article.excerpt
                        }
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-400">

                      {article.teamInfo && (
                        <span>
                          {article.teamInfo.name}
                        </span>
                      )}
                      
                      {article.competitionInfo && (
                        <span>
                          {article.competitionInfo.name}
                        </span>
                      )}
                      
                      {article.matchInfo && (
                        <span>
                          {article.matchInfo.homeTeam?.name ?? "Home"}{" "}
                          vs{" "}
                          {article.matchInfo.awayTeam?.name ?? "Away"}
                        </span>
                      )}

                      {article.createdAt && (
                        <span>
                          {new Date(
                            article.createdAt
                          ).toLocaleDateString()}
                        </span>
                      )}

                    </div>

                  </div>

                  {/* Actions */}

                  <div className="relative self-start sm:self-center">

                    <button
                      type="button"
                      onClick={() =>
                        setActiveMenuId(
                          activeMenuId ===
                            article.id
                            ? null
                            : article.id
                        )
                      }
                      className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-zinc-800"
                    >
                      <MoreVertical
                        size={20}
                      />
                    </button>

                    {activeMenuId ===
                      article.id && (
                      <div className="absolute left-0 top-11 z-20 w-44 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-zinc-700 dark:bg-zinc-900">

                        <button
                          type="button"
                          onClick={() =>
                            openActions(
                              article
                            )
                          }
                          className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-gray-50 dark:hover:bg-zinc-800"
                        >
                          <MoreVertical
                            size={16}
                          />
                          Manage
                        </button>

                      </div>
                    )}

                  </div>

                </article>
              )
            )}

          </div>
        )}

        {/* Pagination */}

        {!loading &&
          news.length > 0 && (
            <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 dark:border-zinc-800">

              <span className="text-sm text-gray-500">
                Page{" "}
                <strong className="text-gray-900 dark:text-white">
                  {page}
                </strong>{" "}
                of{" "}
                <strong className="text-gray-900 dark:text-white">
                  {totalPages}
                </strong>
              </span>

              <div className="flex gap-2">

                <button
                  type="button"
                  disabled={
                    page <= 1
                  }
                  onClick={() =>
                    setPage(
                      (current) =>
                        Math.max(
                          1,
                          current - 1
                        )
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700"
                >
                  <ChevronLeft
                    size={17}
                  />
                </button>

                <button
                  type="button"
                  disabled={
                    page >=
                    totalPages
                  }
                  onClick={() =>
                    setPage(
                      (current) =>
                        Math.min(
                          totalPages,
                          current + 1
                        )
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700"
                >
                  <ChevronRight
                    size={17}
                  />
                </button>

              </div>

            </div>
          )}

      </section>

      {/* ACTION MODAL */}

      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900">

            <div className="flex items-start justify-between gap-4">

              <div className="min-w-0">

                <h3 className="font-semibold">
                  Manage Sports News
                </h3>

                <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                  {
                    actionModal.title
                  }
                </p>

              </div>

              <button
                type="button"
                onClick={() =>
                  setActionModal(
                    null
                  )
                }
                className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>

            </div>

            <div className="mt-5 space-y-2">

              {/* UPDATE */}

              <button
                type="button"
                onClick={() =>
                  updateNews(
                    actionModal
                  )
                }
                className="flex w-full items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 text-left text-sm font-medium hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-zinc-800"
              >
                <Pencil
                  size={17}
                />

                Update
              </button>

              {/* PUBLISH ONLY IF DRAFT */}

              {actionModal.status ===
                "draft" && (
                <button
                  type="button"
                  disabled={
                    processing
                  }
                  onClick={() =>
                    publishNews(
                      actionModal
                    )
                  }
                  className="flex w-full items-center gap-3 rounded-xl bg-indigo-600 px-4 py-3 text-left text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {processing ? (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Save
                      size={17}
                    />
                  )}

                  Publish
                </button>
              )}

              {/* DELETE */}

              <button
                type="button"
                disabled={
                  processing
                }
                onClick={() => {
                  setDeleteModal(
                    actionModal
                  );

                  setActionModal(
                    null
                  );
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-red-200 px-4 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30"
              >
                <Trash2
                  size={17}
                />

                Delete
              </button>

            </div>

          </div>

        </div>
      )}

      {/* DELETE CONFIRMATION */}

      {deleteModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900">

            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/40">
              <Trash2 size={20} />
            </div>

            <h3 className="mt-4 text-lg font-semibold">
              Delete sports news?
            </h3>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              This action cannot be undone.
            </p>

            <p className="mt-2 font-medium">
              {
                deleteModal.title
              }
            </p>

            <div className="mt-6 flex gap-3">

              <button
                type="button"
                disabled={
                  processing
                }
                onClick={() =>
                  setDeleteModal(
                    null
                  )
                }
                className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-medium dark:border-gray-700"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  processing
                }
                onClick={() =>
                  deleteNews(
                    deleteModal
                  )
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {processing && (
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                )}

                Delete
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}