import React from "react";
import { View } from "react-native";
import useSearch from "@/lib/useSearch";

import SearchInput from "./SearchInput";
import SearchTabs from "./SearchTabs";
import SearchResults from "./SearchResults";
import SearchHistory from "./SearchHistory";
import TrendingSearches from "./TrendingSearches";

export default function GlobalSearch() {
  const {
    query,
    setQuery,

    results,
    loading,
    user,

    activeTab,
    setActiveTab,

    history,
    trending,

    clearHistory,
  } = useSearch();

  return (
    <View className="my-20 w-full gap-4">
      <SearchInput
        value={query}
        onChange={setQuery}
      />

      <SearchTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {!query && (
        <>
          <TrendingSearches
            trending={trending}
            onSelect={setQuery}
          />

          <SearchHistory
            history={history}
            onSelect={setQuery}
            onClear={clearHistory}
          />
        </>
      )}

      <SearchResults
        query={query}
        results={results}
        loading={loading}
        currentUser={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />
    </View>
  );
}