import {
  useEffect,
  useRef,
} from "react";

import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Search,
  X,
  Users,
  Trophy,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

import {
  usePlayerSearchSuggestions,
} from "@/hooks/sports/usePlayerSearchSuggestions";

import type {
  PlayerSuggestion,
  TeamSuggestion,
  CompetitionSuggestion,
} from "@/utils/sports/types/playerSearch";

import type { ReactNode } from "react";

interface PlayerSearchModalProps {
  open: boolean;
  onClose: () => void;

  search: string;
  onSearchChange: (value: string) => void;

  onSelectPlayer: (player: PlayerSuggestion) => void;
  onSelectTeam: (team: TeamSuggestion) => void;
  onSelectCompetition: (
    competition: CompetitionSuggestion,
  ) => void;
  onSelectYear: (year: number) => void;
}

export default function PlayerSearchModal({
  open,
  onClose,
  search,
  onSearchChange,
  onSelectPlayer,
  onSelectTeam,
  onSelectCompetition,
  onSelectYear,
}: PlayerSearchModalProps) {
  const inputRef = useRef<TextInput>(null);

  const {
    suggestions,
    loading,
    error,
  } = usePlayerSearchSuggestions(search, open);

  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    return () => {
      clearTimeout(timer);
    };
  }, [open]);

  const hasQuery = search.trim().length > 0;

  const selectTeam = (team: TeamSuggestion) => {
    onSelectTeam(team);
    onClose();
  };

  const selectCompetition = (
    competition: CompetitionSuggestion,
  ) => {
    onSelectCompetition(competition);
    onClose();
  };

  const selectYear = (year: number) => {
    onSelectYear(year);
    onClose();
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 items-center bg-black/50 px-3 pt-[8%]"
        onPress={onClose}
      >
        <View
          className="w-full max-w-2xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950"
          style={{ maxHeight: "84%" }}
          onStartShouldSetResponder={() => true}
        >
          {/* Search input */}
          <View className="flex-row items-center gap-3 border-b border-gray-100 px-4 dark:border-gray-800">
            <Search
              size={20}
              color="#6366f1"
            />

            <TextInput
              ref={inputRef}
              value={search}
              onChangeText={onSearchChange}
              placeholder="Search players, teams, competitions..."
              placeholderTextColor="#9ca3af"
              returnKeyType="search"
              autoCorrect={false}
              className="h-14 min-w-0 flex-1 text-sm text-gray-900 dark:text-white"
            />

            {loading && (
              <ActivityIndicator
                size="small"
                color="#6366f1"
              />
            )}

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close search"
              className="h-9 w-9 items-center justify-center rounded-lg active:bg-gray-100 dark:active:bg-gray-800"
            >
              <X
                size={18}
                color="#9ca3af"
              />
            </Pressable>
          </View>

          {/* Suggestions */}
          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              padding: 12,
            }}
          >
            {error && (
              <View className="mb-3 rounded-xl bg-red-50 p-3 dark:bg-red-950/30">
                <Text className="text-xs text-red-600 dark:text-red-400">
                  {error}
                </Text>
              </View>
            )}

            {!hasQuery && (
              <SuggestionSection
                title="Popular competitions"
                icon={
                  <Trophy
                    size={16}
                    color="#6366f1"
                  />
                }
              >
                {suggestions.popular_competitions.map(
                  (competition) => (
                    <CompetitionRow
                      key={competition.id}
                      competition={competition}
                      onClick={() =>
                        selectCompetition(competition)
                      }
                    />
                  ),
                )}

                {suggestions.popular_competitions.length ===
                  0 &&
                  !loading && (
                    <Text className="px-3 py-2 text-xs text-gray-400">
                      No popular competitions available.
                    </Text>
                  )}
              </SuggestionSection>
            )}

            {hasQuery && (
              <>
                {/* Players */}
                {suggestions.players.length > 0 && (
                  <SuggestionSection
                    title="Players"
                    icon={
                      <Users
                        size={16}
                        color="#6366f1"
                      />
                    }
                  >
                    {suggestions.players.map((player) => (
                      <PlayerRow
                        key={player.id}
                        player={player}
                      />
                    ))}
                  </SuggestionSection>
                )}

                {/* Teams */}
                {suggestions.teams.length > 0 && (
                  <SuggestionSection
                    title="Teams"
                    icon={
                      <Users
                        size={16}
                        color="#6366f1"
                      />
                    }
                  >
                    {suggestions.teams.map((team) => (
                      <Pressable
                        key={team.id}
                        onPress={() => selectTeam(team)}
                        className="flex-row items-center gap-3 rounded-xl px-3 py-2.5 active:bg-indigo-50 dark:active:bg-indigo-950/30"
                      >
                        <Logo
                          src={team.logo_url}
                          alt={team.name}
                        />

                        <Text
                          numberOfLines={1}
                          className="min-w-0 flex-1 text-sm font-semibold text-gray-800 dark:text-gray-200"
                        >
                          {team.name}
                        </Text>

                        <ArrowUpRight
                          size={16}
                          color="#9ca3af"
                        />
                      </Pressable>
                    ))}
                  </SuggestionSection>
                )}

                {/* Competitions */}
                {suggestions.competitions.length > 0 && (
                  <SuggestionSection
                    title="Competitions"
                    icon={
                      <Trophy
                        size={16}
                        color="#6366f1"
                      />
                    }
                  >
                    {suggestions.competitions.map(
                      (competition) => (
                        <CompetitionRow
                          key={competition.id}
                          competition={competition}
                          onClick={() =>
                            selectCompetition(competition)
                          }
                        />
                      ),
                    )}
                  </SuggestionSection>
                )}

                {/* Seasons */}
                {suggestions.years.length > 0 && (
                  <SuggestionSection
                    title="Seasons"
                    icon={
                      <CalendarDays
                        size={16}
                        color="#6366f1"
                      />
                    }
                  >
                    {suggestions.years.map((year) => (
                      <Pressable
                        key={year}
                        onPress={() => selectYear(year)}
                        className="flex-row items-center gap-3 rounded-xl px-3 py-2.5 active:bg-indigo-50 dark:active:bg-indigo-950/30"
                      >
                        <View className="h-8 w-12 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
                          <Text className="text-xs font-bold text-gray-600 dark:text-gray-300">
                            {year}
                          </Text>
                        </View>

                        <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                          Season {year}
                        </Text>
                      </Pressable>
                    ))}
                  </SuggestionSection>
                )}

                {/* Empty state */}
                {!loading &&
                  suggestions.players.length === 0 &&
                  suggestions.teams.length === 0 &&
                  suggestions.competitions.length === 0 &&
                  suggestions.years.length === 0 && (
                    <View className="items-center px-4 py-12">
                      <Search
                        size={32}
                        color="#9ca3af"
                      />

                      <Text className="mt-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                        No results found
                      </Text>

                      <Text className="mt-1 text-center text-xs text-gray-400">
                        Try another player, team, or competition.
                      </Text>
                    </View>
                  )}
              </>
            )}
          </ScrollView>

          {/* Footer */}
          <View className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <Text className="text-[11px] text-gray-400">
              Select a player to view their profile, or choose a team or competition to filter players.
            </Text>
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

function SuggestionSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <View className="mb-4">
      <View className="mb-2 flex-row items-center gap-2 px-3">
        {icon}

        <Text className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
          {title}
        </Text>
      </View>

      <View className="gap-1">
        {children}
      </View>
    </View>
  );
}

function PlayerRow({
  player,
}: {
  player: PlayerSuggestion;
}) {
  return (
    <AppLink
      href={`/sports/players/${player.id}`}
      className="flex-row items-center gap-3 rounded-xl px-3 py-2.5 active:bg-indigo-50 dark:active:bg-indigo-950/30"
    >
      <Logo
        src={player.photo_url}
        alt={player.name}
      />

      <Text
        numberOfLines={1}
        className="min-w-0 flex-1 text-sm font-semibold text-gray-800 dark:text-gray-200"
      >
        {player.name}
      </Text>

      <ArrowUpRight
        size={16}
        color="#9ca3af"
      />
    </AppLink>
  );
}

function CompetitionRow({
  competition,
  onClick,
}: {
  competition: CompetitionSuggestion;
  onClick: () => void;
}) {
  return (
    <Pressable
      onPress={onClick}
      className="flex-row items-center gap-3 rounded-xl px-3 py-2.5 active:bg-indigo-50 dark:active:bg-indigo-950/30"
    >
      <Logo
        src={competition.logo_url}
        alt={competition.name}
      />

      <Text
        numberOfLines={1}
        className="min-w-0 flex-1 text-sm font-semibold text-gray-800 dark:text-gray-200"
      >
        {competition.short_name ||
          competition.name}
      </Text>

      <ArrowUpRight
        size={16}
        color="#9ca3af"
      />
    </Pressable>
  );
}

function Logo({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  return (
    <View className="h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
      {src ? (
        <Image
          source={{ uri: src }}
          accessibilityLabel={alt}
          resizeMode="contain"
          className="h-7 w-7"
        />
      ) : (
        <Users
          size={16}
          color="#9ca3af"
        />
      )}
    </View>
  );
}