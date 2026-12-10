import {
  useEffect,
  useState,
  useContext,
  useRef,
  useCallback,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { UserContext } from "@/components/UserContext";
import { apiRequest } from "@/utils/api";

type TrendingItem = {
  query: string;
  count: number;
  unique_users: number;
};

type SearchResultsData = {
  users: any[];
  tribes: any[];
  communities: any[];
  posts: any[];
};

export type SearchTab =
  | "all"
  | "people"
  | "tribes"
  | "communities"
  | "posts";

const emptyResults: SearchResultsData = {
  users: [],
  tribes: [],
  communities: [],
  posts: [],
};

const categoryMap: Record<
  Exclude<SearchTab, "all">,
  keyof SearchResultsData
> = {
  people: "users",
  tribes: "tribes",
  communities: "communities",
  posts: "posts",
};

const searchTypeMap: Record<SearchTab, string> = {
  all: "all",
  people: "users",
  tribes: "tribes",
  communities: "communities",
  posts: "posts",
};

const getItemKey = (item: any, category: string) => {
  if (category === "posts") {
    return `${item.feed_type || item.type || "post"}-${item.id}`;
  }

  return `${category}-${item.id}`;
};

const mergeUnique = (
  existing: any[],
  incoming: any[],
  category: string
) => {
  const map = new Map<string, any>();

  [...existing, ...incoming].forEach((item) => {
    if (!item || item.id == null) return;

    map.set(getItemKey(item, category), item);
  });

  return Array.from(map.values());
};

export default function useSearch() {
  const [query, setQuery] = useState("");

  const { user } = useContext(UserContext) || {};

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] =
    useState<SearchTab>("all");

  const [results, setResults] =
    useState<SearchResultsData>(emptyResults);

  const [history, setHistory] = useState<string[]>([]);
  const [trending, setTrending] = useState<TrendingItem[]>([]);

  // Current query and request tracking.
  const queryRef = useRef("");
  const generationRef = useRef(0);

  // Track requests separately for each category.
  const requestIdsRef = useRef<Record<string, number>>({
    all: 0,
    people: 0,
    tribes: 0,
    communities: 0,
    posts: 0,
  });

  // Pagination state is maintained independently per category.
  const pagesRef = useRef<Record<string, number>>({
    all: 1,
    people: 1,
    tribes: 1,
    communities: 1,
    posts: 1,
  });

  const hasMoreRef = useRef<Record<string, boolean>>({
    all: false,
    people: false,
    tribes: false,
    communities: false,
    posts: false,
  });

  const loadedRef = useRef<Record<string, boolean>>({
    all: false,
    people: false,
    tribes: false,
    communities: false,
    posts: false,
  });

  const loadingMoreRef = useRef(false);

  // LOAD HISTORY
  useEffect(() => {
    let mounted = true;

    const loadHistory = async () => {
      try {
        const saved = await AsyncStorage.getItem("searchHistory");

        if (!mounted) return;

        if (!saved) {
          setHistory([]);
          return;
        }

        const parsed = JSON.parse(saved);

        setHistory(
          Array.isArray(parsed) ? parsed : []
        );
      } catch (err) {
        console.error("Failed to load search history:", err);

        if (mounted) {
          setHistory([]);
        }
      }
    };

    loadHistory();

    return () => {
      mounted = false;
    };
  }, []);

  // LOAD TRENDING
  const fetchTrending = useCallback(async () => {
    try {
      const data = await apiRequest("api/search/trending/");

      setTrending(
        Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : []
      );
    } catch (err) {
      console.error("Failed to load trending:", err);
    }
  }, []);

  useEffect(() => {
    fetchTrending();
  }, [fetchTrending]);

  // SAVE SEARCH HISTORY
  const saveSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();

    if (!trimmed) return;

    setHistory((previous) => {
      const updated = [
        trimmed,
        ...previous.filter((item) => item !== trimmed),
      ].slice(0, 10);

      AsyncStorage.setItem(
        "searchHistory",
        JSON.stringify(updated)
      ).catch((err) => {
        console.error("Failed to save search:", err);
      });

      return updated;
    });
  }, []);

  // RESET PAGINATION FOR A NEW QUERY
  const resetSearchState = useCallback(() => {
    pagesRef.current = {
      all: 1,
      people: 1,
      tribes: 1,
      communities: 1,
      posts: 1,
    };

    hasMoreRef.current = {
      all: false,
      people: false,
      tribes: false,
      communities: false,
      posts: false,
    };

    loadedRef.current = {
      all: false,
      people: false,
      tribes: false,
      communities: false,
      posts: false,
    };

    loadingMoreRef.current = false;

    setResults(emptyResults);
    setPage(1);
    setHasMore(false);
    setLoadingMore(false);
    setLoading(false);
  }, []);

  // FETCH SEARCH RESULTS
  const fetchResults = useCallback(
    async (
      q: string,
      tab: SearchTab,
      pageNumber = 1,
      append = false,
      generation = generationRef.current
    ) => {
      const trimmed = q.trim();

      if (!trimmed) return;

      if (
        append &&
        (
          loadingMoreRef.current ||
          !hasMoreRef.current[tab]
        )
      ) {
        return;
      }

      if (append) {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else if (!append && pageNumber === 1) {
        setLoading(true);
      }

      const requestId =
        ++requestIdsRef.current[tab];

      try {
        const searchType = searchTypeMap[tab];

        const data = await apiRequest(
          `api/search/?q=${encodeURIComponent(trimmed)}&page=${pageNumber}&type=${searchType}`
        );

        // Ignore responses from an older search.
        if (
          generation !== generationRef.current ||
          trimmed !== queryRef.current ||
          requestId !== requestIdsRef.current[tab]
        ) {
          return;
        }

        let incoming: any[] = [];

        if (tab === "all") {
          const normalized: SearchResultsData = {
            users: Array.isArray(data?.users)
              ? data.users
              : [],

            tribes: Array.isArray(data?.tribes)
              ? data.tribes
              : [],

            communities: Array.isArray(data?.communities)
              ? data.communities
              : [],

            posts: Array.isArray(data?.posts)
              ? data.posts
              : [],
          };

          setResults(normalized);

          pagesRef.current.all = 1;
          hasMoreRef.current.all = false;
          loadedRef.current.all = true;

          setPage(1);
          setHasMore(false);

        } else {
          const category = categoryMap[tab];
        
          if (Array.isArray(data?.results)) {
            incoming = data.results;
          } else if (Array.isArray(data?.[category])) {
            incoming = data[category];
          }
        
          const nextHasMore = Boolean(data?.next);
        
          hasMoreRef.current[tab] = nextHasMore;
          pagesRef.current[tab] = pageNumber;
          loadedRef.current[tab] = true;
        
          setResults((previous) => ({
            ...previous,
            [category]: append
              ? mergeUnique(
                  previous[category],
                  incoming,
                  category
                )
              : incoming,
          }));
        
          if (activeTab === tab) {
            setPage(pageNumber);
            setHasMore(nextHasMore);
          }
        }

        await saveSearch(trimmed);

      } catch (err) {
        if (
          generation === generationRef.current &&
          requestId === requestIdsRef.current[tab]
        ) {
          console.error(
            `Search request failed (${tab}):`,
            err
          );
        }
      } finally {
        if (
          generation === generationRef.current &&
          requestId === requestIdsRef.current[tab]
        ) {
          if (append) {
            loadingMoreRef.current = false;
            setLoadingMore(false);
          } else if (activeTab === tab) {
            setLoading(false);
          }
        }
      }
    },
    [activeTab, saveSearch]
  );

  // SEARCH WHEN QUERY CHANGES
  useEffect(() => {
    const trimmed = query.trim();

    queryRef.current = trimmed;

    // Invalidate all outstanding requests.
    generationRef.current++;

    const generation = generationRef.current;

    Object.keys(requestIdsRef.current).forEach((key) => {
      requestIdsRef.current[key]++;
    });

    resetSearchState();

    if (!trimmed) return;

    const timer = setTimeout(() => {
      fetchResults(
        trimmed,
        activeTab,
        1,
        false,
        generation
      );
    }, 400);

    return () => {
      clearTimeout(timer);
    };
  }, [
    query,
    activeTab,
    fetchResults,
    resetSearchState,
  ]);

  // LOAD MORE FOR THE ACTIVE CATEGORY
  const loadMore = useCallback(async () => {
    const trimmed = queryRef.current;

    if (
      !trimmed ||
      activeTab === "all" ||
      loadingMoreRef.current ||
      !hasMoreRef.current[activeTab]
    ) {
      return;
    }

    const nextPage = pagesRef.current[activeTab] + 1;

    await fetchResults(
      trimmed,
      activeTab,
      nextPage,
      true,
      generationRef.current
    );
  }, [activeTab, fetchResults]);

  // SYNC PAGINATION WHEN SWITCHING TABS
  useEffect(() => {
    setPage(pagesRef.current[activeTab] || 1);
    setHasMore(Boolean(hasMoreRef.current[activeTab]));
    setLoadingMore(false);
    loadingMoreRef.current = false;
  }, [activeTab]);

  // CLEAR HISTORY
  const clearHistory = async () => {
    try {
      await AsyncStorage.removeItem("searchHistory");
    } catch (err) {
      console.error("Failed to clear search history:", err);
    }

    setHistory([]);
  };

  return {
    query,
    setQuery,

    results,
    loading,
    loadingMore,

    page,
    hasMore,

    activeTab,
    setActiveTab,

    history,
    trending,
    user,

    clearHistory,
    loadMore,
  };
}