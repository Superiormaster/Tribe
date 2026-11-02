import React, {
  useMemo,
  useState,
} from "react";

import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  ArrowLeft,
  RefreshCw,
  Search,
  Users,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import SportsAd from "@/components/sports/SportsAd";
import PlayerCard from "@/components/sports/PlayerCard";

import { usePlayers } from "@/hooks/sports/usePlayers";
import type { Player } from "@/utils/sports/types/sports";

export default function SportsPlayersScreen() {
  const navigation = useNavigation();

  const [search, setSearch] = useState("");
  const [position, setPosition] = useState("all");

  const {
    players,
    loading,
    error,
    refetch,
  } = usePlayers();

  const positions = useMemo(() => {
    const values = new Set<string>();

    players.forEach((player: any) => {
      const value =
        player.position ??
        player.position_name;

      if (value) {
        values.add(String(value));
      }
    });

    return Array.from(values).sort();
  }, [players]);

  const filteredPlayers = useMemo(() => {
    let result = players;

    if (position !== "all") {
      result = result.filter((player: any) => {
        const playerPosition =
          player.position ??
          player.position_name ??
          "";

        return (
          String(playerPosition).toLowerCase() ===
          position.toLowerCase()
        );
      });
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase();

      result = result.filter((player: any) => {
        const name =
          player.name?.toLowerCase() ?? "";

        const number = String(
          player.number ?? ""
        ).toLowerCase();

        const playerPosition =
          player.position?.toLowerCase() ??
          player.position_name?.toLowerCase() ??
          "";

        const teamName =
          player.team?.name?.toLowerCase() ??
          player.team_name?.toLowerCase() ??
          "";

        return (
          name.includes(query) ||
          number.includes(query) ||
          playerPosition.includes(query) ||
          teamName.includes(query)
        );
      });
    }

    return result;
  }, [players, search, position]);

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refetch}
          />
        }
        contentContainerStyle={styles.content}
      >
        {/* Back / Refresh */}
        <View style={styles.topRow}>
          <Pressable
            onPress={() =>
              navigation.navigate("/sports")
            }
            style={styles.backButton}
          >
            <ArrowLeft
              size={18}
              color="#6b7280"
            />

            <Text style={styles.backText}>
              Back to sports
            </Text>
          </Pressable>

          <Pressable
            onPress={() => refetch()}
            style={styles.refreshButton}
          >
            <RefreshCw
              size={15}
              color="#6b7280"
            />

            <Text style={styles.refreshText}>
              Refresh
            </Text>
          </Pressable>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconBox}>
            <Users
              size={22}
              color="#4f46e5"
            />
          </View>

          <View style={styles.headerText}>
            <Text style={styles.title}>
              Players
            </Text>

            <Text style={styles.subtitle}>
              {players.length}{" "}
              {players.length === 1
                ? "player"
                : "players"}{" "}
              available
            </Text>
          </View>
        </View>

        <SportsAd />

        {/* Search */}
        <View style={styles.searchContainer}>
          <Search
            size={17}
            color="#9ca3af"
          />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search players or teams..."
            placeholderTextColor="#9ca3af"
            style={styles.searchInput}
            autoCorrect={false}
          />
        </View>

        {/* Position filters */}
        {positions.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            <PositionButton
              label="All"
              active={position === "all"}
              onPress={() =>
                setPosition("all")
              }
            />

            {positions.map((item) => (
              <PositionButton
                key={item}
                label={item}
                active={
                  position.toLowerCase() ===
                  item.toLowerCase()
                }
                onPress={() =>
                  setPosition(item)
                }
              />
            ))}
          </ScrollView>
        )}

        {/* Result count */}
        {(search || position !== "all") && (
          <Text style={styles.resultCount}>
            Showing {filteredPlayers.length}{" "}
            {filteredPlayers.length === 1
              ? "player"
              : "players"}
          </Text>
        )}

        {/* Players */}
        {filteredPlayers.length === 0 ? (
          <EmptyState
            search={search}
            position={position}
          />
        ) : (
          <View style={styles.playersList}>
            {filteredPlayers.map((player) => (
              <PlayerCard
                key={player.id}
                player={player}
              />
            ))}
          </View>
        )}

        <View style={styles.bottomAd}>
          <SportsAd />
        </View>
      </ScrollView>
    </View>
  );
}

function PositionButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.positionButton,
        active
          ? styles.positionButtonActive
          : styles.positionButtonInactive,
      ]}
    >
      <Text
        style={[
          styles.positionText,
          active
            ? styles.positionTextActive
            : styles.positionTextInactive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function LoadingState() {
  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
      >
        <View style={styles.loadingHeader}>
          <View style={styles.loadingIcon} />

          <View>
            <View style={styles.loadingTitle} />
            <View style={styles.loadingSubtitle} />
          </View>
        </View>

        <View style={styles.loadingSearch} />

        {Array.from({ length: 8 }).map(
          (_, index) => (
            <View
              key={index}
              style={styles.loadingCard}
            >
              <View style={styles.loadingAvatar} />

              <View style={styles.loadingInfo}>
                <View style={styles.loadingName} />
                <View style={styles.loadingLine} />
              </View>
            </View>
          )
        )}
      </ScrollView>
    </View>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View style={styles.container}>
      <View style={styles.errorContainer}>
        <RefreshCw
          size={34}
          color="#9ca3af"
        />

        <Text style={styles.errorTitle}>
          Unable to load players
        </Text>

        <Text style={styles.errorText}>
          We couldn't retrieve player information
          right now.
        </Text>

        <Pressable
          onPress={onRetry}
          style={styles.retryButton}
        >
          <RefreshCw
            size={15}
            color="#ffffff"
          />

          <Text style={styles.retryText}>
            Try again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function EmptyState({
  search,
  position,
}: {
  search: string;
  position: string;
}) {
  const filtered =
    search.trim() || position !== "all";

  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Users
          size={25}
          color="#9ca3af"
        />
      </View>

      <Text style={styles.emptyTitle}>
        {filtered
          ? "No players found"
          : "No players available"}
      </Text>

      <Text style={styles.emptyText}>
        {filtered
          ? "Try changing your search or position filter."
          : "Player information is not available yet."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },

  content: {
    padding: 16,
    paddingBottom: 40,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingVertical: 7,
  },

  backText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6b7280",
  },

  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#ffffff",
  },

  refreshText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6b7280",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },

  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef2ff",
    marginRight: 12,
  },

  headerText: {
    flex: 1,
  },

  title: {
    fontSize: 23,
    fontWeight: "800",
    color: "#111827",
  },

  subtitle: {
    marginTop: 3,
    fontSize: 12,
    color: "#6b7280",
  },

  searchContainer: {
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 13,
    marginTop: 20,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#ffffff",
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
  },

  filters: {
    gap: 8,
    paddingVertical: 15,
  },

  positionButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 11,
  },

  positionButtonActive: {
    backgroundColor: "#4f46e5",
  },

  positionButtonInactive: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#ffffff",
  },

  positionText: {
    fontSize: 12,
    fontWeight: "700",
  },

  positionTextActive: {
    color: "#ffffff",
  },

  positionTextInactive: {
    color: "#6b7280",
  },

  resultCount: {
    marginBottom: 12,
    fontSize: 12,
    fontWeight: "600",
    color: "#6b7280",
  },

  playersList: {
    gap: 12,
  },

  bottomAd: {
    marginTop: 28,
  },

  emptyState: {
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 55,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#ffffff",
  },

  emptyIcon: {
    width: 55,
    height: 55,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f3f4f6",
  },

  emptyTitle: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
  },

  emptyText: {
    marginTop: 7,
    maxWidth: 300,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 19,
    color: "#6b7280",
  },

  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  errorTitle: {
    marginTop: 15,
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
  },

  errorText: {
    marginTop: 7,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 20,
    color: "#6b7280",
  },

  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 18,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: "#4f46e5",
  },

  retryText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#ffffff",
  },

  loadingHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
  },

  loadingIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: "#e5e7eb",
    marginRight: 12,
  },

  loadingTitle: {
    width: 130,
    height: 15,
    borderRadius: 6,
    backgroundColor: "#e5e7eb",
  },

  loadingSubtitle: {
    width: 90,
    height: 10,
    marginTop: 7,
    borderRadius: 5,
    backgroundColor: "#f0f0f0",
  },

  loadingSearch: {
    height: 46,
    borderRadius: 13,
    backgroundColor: "#e5e7eb",
    marginBottom: 15,
  },

  loadingCard: {
    height: 105,
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },

  loadingAvatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#e5e7eb",
    marginRight: 14,
  },

  loadingInfo: {
    flex: 1,
  },

  loadingName: {
    width: 120,
    height: 13,
    borderRadius: 5,
    backgroundColor: "#e5e7eb",
  },

  loadingLine: {
    width: 80,
    height: 10,
    marginTop: 9,
    borderRadius: 5,
    backgroundColor: "#f0f0f0",
  },
});