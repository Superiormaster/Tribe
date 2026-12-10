import React from "react";
import { ScrollView, View } from "react-native";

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
    loadingMore,
    hasMore,
    loadMore,
    user,
    activeTab,
    setActiveTab,
    history,
    trending,
    clearHistory,
  } = useSearch();

  const hasQuery = Boolean(query.trim());

  return (
    <View className="mt-3 w-full flex-1">

      {/* FIXED SEARCH CONTROLS */}
      <View className="gap-4">
        <SearchInput
          value={query}
          onChange={setQuery}
        />

        {hasQuery && (
          <SearchTabs
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
        )}
      </View>

      {/* SEARCH RESULTS */}
      {hasQuery ? (
        <SearchResults
          query={query}
          results={results}
          loading={loading}
          loadingMore={loadingMore}
          hasMore={hasMore}
          loadMore={loadMore}
          currentUser={user}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingBottom: 40,
          }}
        >
          <View className="mt-4 gap-4">
            <TrendingSearches
              trending={trending}
              onSelect={setQuery}
            />

            <SearchHistory
              history={history}
              onSelect={setQuery}
              onClear={clearHistory}
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}