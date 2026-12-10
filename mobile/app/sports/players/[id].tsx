import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Goal,
  MapPin,
  RefreshCw,
  Shield,
  Trophy,
  UserRound,
} from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";

import AppLink from "@/components/AppLink";
import SportsAd from "@/components/sports/SportsAd";
import SportsHeader from "@/components/sports/SportsHeader";

type PlayerSeasonStatistic = {
  id: number;
  competition_id?: number | null;
  season?: number | string | null;
  team_id?: number | null;
  team_name?: string | null;
  appearances?: number | null;
  minutes?: number | null;
  goals?: number | null;
  assists?: number | null;
  shots?: number | null;
  passes?: number | null;
  tackles?: number | null;
  duels?: number | null;
  dribbles?: number | null;
  fouls?: number | null;
  yellow_cards?: number | null;
  red_cards?: number | null;
  penalties?: number | null;
  rating?: number | string | null;
};

type PlayerProfile = {
  id: number;
  provider_id: number | string;
  name: string;
  firstname?: string | null;
  lastname?: string | null;
  commonname?: string | null;
  photo_url?: string | null;
  position?: string | null;
  number?: number | null;
  nationality?: string | null;
  age?: number | null;
  height?: string | null;
  weight?: string | null;
  birth_date?: string | null;
  birth_place?: string | null;
  birth_country?: string | null;
  injured?: boolean | null;
  statistics?: PlayerSeasonStatistic[];
};

type PlayerDetailResponse = {
  result: PlayerProfile;
  cached?: boolean;
};

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

function formatValue(
  value: number | string | null | undefined
) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  return value;
}

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getInitials(name?: string | null) {
  if (!name) return "PL";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function isAbortError(err: unknown) {
  return (
    typeof err === "object" &&
    err !== null &&
    "name" in err &&
    err.name === "AbortError"
  );
}

export default function PlayerDetailPage() {
  const params = useLocalSearchParams<{
    id: string | string[];
  }>();

  const playerId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const [player, setPlayer] =
    useState<PlayerProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlayer = useCallback(
    async (signal?: AbortSignal) => {
      if (!playerId) {
        setError("Player ID is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/sports/players/${encodeURIComponent(
            playerId
          )}/`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal,
          }
        );

        const payload = await response.json();

        if (!response.ok) {
          const message =
            payload &&
            typeof payload === "object" &&
            "detail" in payload &&
            typeof payload.detail === "string"
              ? payload.detail
              : "Unable to load this player.";

          throw new Error(message);
        }

        if (
          !payload ||
          typeof payload !== "object" ||
          !("result" in payload) ||
          !payload.result
        ) {
          throw new Error(
            "The server returned an invalid player response."
          );
        }

        setPlayer(payload.result as PlayerProfile);
      } catch (err: unknown) {
        if (isAbortError(err)) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading the player."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [playerId]
  );

  useEffect(() => {
    const controller = new AbortController();

    void fetchPlayer(controller.signal);

    return () => controller.abort();
  }, [fetchPlayer]);

  const statistics = player?.statistics ?? [];

  const totalGoals = statistics.reduce(
    (total, item) => total + (item.goals ?? 0),
    0
  );

  const totalAssists = statistics.reduce(
    (total, item) => total + (item.assists ?? 0),
    0
  );

  const totalAppearances = statistics.reduce(
    (total, item) => total + (item.appearances ?? 0),
    0
  );

  const totalMinutes = statistics.reduce(
    (total, item) => total + (item.minutes ?? 0),
    0
  );

  return (
    <View className="flex-1 bg-[#080d18]">
      <SportsHeader
        title="Player details"
        subtitle="Explore players and player information"
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 112,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Back navigation */}
        <View className="mb-5">
          <AppLink
            href="/sports/players"
            className="flex-row items-center gap-2"
          >
            <ArrowLeft
              size={16}
              color="#94a3b8"
            />

            <Text className="text-sm text-slate-400">
              Back to players
            </Text>
          </AppLink>
        </View>

        <SportsAd />

        {/* Loading */}
        {loading && (
          <View className="mt-6 items-center rounded-2xl border border-white/10 bg-white/[0.03] p-8">
            <ActivityIndicator
              size="large"
              color="#60a5fa"
            />

            <Text className="mt-4 text-sm text-slate-300">
              Loading player profile...
            </Text>
          </View>
        )}

        {/* Error */}
        {!loading && error && (
          <View className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-6">
            <View className="flex-row items-start gap-3">
              <AlertCircle
                size={22}
                color="#f87171"
              />

              <View className="min-w-0 flex-1">
                <Text className="font-semibold text-white">
                  Could not load player
                </Text>

                <Text className="mt-2 text-sm text-slate-400">
                  {error}
                </Text>

                <Pressable
                  onPress={() => void fetchPlayer()}
                  className="mt-4 flex-row items-center justify-center gap-2 self-start rounded-lg bg-blue-600 px-4 py-2.5"
                >
                  <RefreshCw
                    size={15}
                    color="#ffffff"
                  />

                  <Text className="text-sm font-medium text-white">
                    Try again
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* Player profile */}
        {!loading && !error && player && (
          <>
            <View className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#14213b]">
              <View className="h-1.5 bg-blue-500" />

              <View className="p-5">
                <View className="flex-row items-start gap-4">
                  <View className="h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05]">
                    {player.photo_url ? (
                      <Image
                        source={{
                          uri: player.photo_url,
                        }}
                        resizeMode="contain"
                        className="h-full w-full"
                      />
                    ) : (
                      <Text className="text-3xl font-bold text-blue-300">
                        {getInitials(player.name)}
                      </Text>
                    )}
                  </View>

                  <View className="min-w-0 flex-1">
                    <View className="mb-2 flex-row flex-wrap gap-2">
                      {player.position && (
                        <View className="rounded-full bg-blue-500/15 px-3 py-1">
                          <Text className="text-xs font-semibold text-blue-300">
                            {player.position}
                          </Text>
                        </View>
                      )}

                      {player.injured && (
                        <View className="rounded-full bg-red-500/15 px-3 py-1">
                          <Text className="text-xs font-semibold text-red-300">
                            Injured
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text className="text-2xl font-bold text-white">
                      {player.name}
                    </Text>

                    {(player.firstname || player.lastname) && (
                      <Text className="mt-1 text-sm text-slate-400">
                        {[player.firstname, player.lastname]
                          .filter(Boolean)
                          .join(" ")}
                      </Text>
                    )}
                  </View>
                </View>

                <View className="mt-5 flex-row flex-wrap gap-x-5 gap-y-3">
                  {player.nationality && (
                    <View className="flex-row items-center gap-2">
                      <MapPin
                        size={15}
                        color="#60a5fa"
                      />

                      <Text className="text-sm text-slate-300">
                        {player.nationality}
                      </Text>
                    </View>
                  )}

                  {player.age != null && (
                    <View className="flex-row items-center gap-2">
                      <CalendarDays
                        size={15}
                        color="#60a5fa"
                      />

                      <Text className="text-sm text-slate-300">
                        {player.age} years
                      </Text>
                    </View>
                  )}

                  {player.number != null && (
                    <View className="flex-row items-center gap-2">
                      <Shield
                        size={15}
                        color="#60a5fa"
                      />

                      <Text className="text-sm text-slate-300">
                        No. {player.number}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Career totals */}
            <View className="mt-5 flex-row flex-wrap gap-3">
              <View className="w-[48%] flex-1">
                <StatCard
                  label="Appearances"
                  value={totalAppearances}
                  icon={
                    <UserRound
                      size={17}
                      color="#60a5fa"
                    />
                  }
                />
              </View>

              <View className="w-[48%] flex-1">
                <StatCard
                  label="Goals"
                  value={totalGoals}
                  icon={
                    <Goal
                      size={17}
                      color="#60a5fa"
                    />
                  }
                />
              </View>

              <View className="w-[48%] flex-1">
                <StatCard
                  label="Assists"
                  value={totalAssists}
                  icon={
                    <Trophy
                      size={17}
                      color="#60a5fa"
                    />
                  }
                />
              </View>

              <View className="w-[48%] flex-1">
                <StatCard
                  label="Minutes"
                  value={totalMinutes.toLocaleString()}
                  icon={
                    <CalendarDays
                      size={17}
                      color="#60a5fa"
                    />
                  }
                />
              </View>
            </View>

            {/* Player information */}
            <View className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <Text className="text-lg font-semibold text-white">
                Player information
              </Text>

              <View className="mt-4">
                <InfoRow
                  label="Full name"
                  value={player.name}
                />

                <InfoRow
                  label="Nationality"
                  value={player.nationality}
                />

                <InfoRow
                  label="Position"
                  value={player.position}
                />

                <InfoRow
                  label="Age"
                  value={player.age}
                />

                <InfoRow
                  label="Date of birth"
                  value={formatDate(player.birth_date)}
                />

                <InfoRow
                  label="Birth place"
                  value={player.birth_place}
                />

                <InfoRow
                  label="Birth country"
                  value={player.birth_country}
                />

                <InfoRow
                  label="Height"
                  value={player.height}
                />

                <InfoRow
                  label="Weight"
                  value={player.weight}
                />
              </View>
            </View>

            {/* Season statistics */}
            <View className="mt-6">
              <View className="mb-4 flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-white">
                    Season statistics
                  </Text>

                  <Text className="mt-1 text-sm text-slate-400">
                    Performance by team and season
                  </Text>
                </View>

                <View className="rounded-full bg-white/[0.06] px-3 py-1">
                  <Text className="text-xs text-slate-300">
                    {statistics.length}{" "}
                    {statistics.length === 1
                      ? "record"
                      : "records"}
                  </Text>
                </View>
              </View>

              {statistics.length === 0 ? (
                <View className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <Text className="text-center text-sm text-slate-400">
                    No season statistics are available for this player.
                  </Text>
                </View>
              ) : (
                <View className="gap-3">
                  {statistics.map((item) => (
                    <View
                      key={item.id}
                      className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                    >
                      <View className="mb-4 flex-row flex-wrap items-start justify-between gap-2">
                        <View className="flex-1">
                          <Text className="font-semibold text-white">
                            {item.team_name || "Team"}
                          </Text>

                          <Text className="mt-1 text-sm text-slate-400">
                            Season {formatValue(item.season)}
                          </Text>
                        </View>

                        {item.rating != null && (
                          <View className="rounded-lg bg-emerald-500/10 px-3 py-1.5">
                            <Text className="text-sm font-semibold text-emerald-300">
                              Rating {item.rating}
                            </Text>
                          </View>
                        )}
                      </View>

                      <View className="flex-row flex-wrap gap-3">
                        <MiniStat
                          label="Appearances"
                          value={item.appearances}
                        />

                        <MiniStat
                          label="Goals"
                          value={item.goals}
                        />

                        <MiniStat
                          label="Assists"
                          value={item.assists}
                        />

                        <MiniStat
                          label="Minutes"
                          value={item.minutes}
                        />

                        <MiniStat
                          label="Shots"
                          value={item.shots}
                        />

                        <MiniStat
                          label="Passes"
                          value={item.passes}
                        />

                        <MiniStat
                          label="Duels won"
                          value={item.duels}
                        />

                        <MiniStat
                          label="Dribbles"
                          value={item.dribbles}
                        />

                        <MiniStat
                          label="Fouls"
                          value={item.fouls}
                        />

                        <MiniStat
                          label="Tackles"
                          value={item.tackles}
                        />

                        <MiniStat
                          label="Yellow cards"
                          value={item.yellow_cards}
                        />

                        <MiniStat
                          label="Red cards"
                          value={item.red_cards}
                        />

                        <MiniStat
                          label="Penalties"
                          value={item.penalties}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View className="mt-6">
              <SportsAd />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number | string | null | undefined;
  icon: React.ReactNode;
}) {
  return (
    <View className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="flex-1 text-sm text-slate-400">
          {label}
        </Text>

        {icon}
      </View>

      <Text className="text-2xl font-bold text-white">
        {formatValue(value)}
      </Text>
    </View>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <View className="border-b border-white/[0.07] py-3">
      <Text className="text-xs text-slate-500">
        {label}
      </Text>

      <Text className="mt-1 text-sm font-medium text-slate-200">
        {formatValue(value)}
      </Text>
    </View>
  );
}

function MiniStat({
  label,
  value,
}: {
  label: string;
  value: number | string | null | undefined;
}) {
  return (
    <View className="w-[30%] min-w-[85px] flex-1 rounded-lg bg-black/20 p-3">
      <Text className="text-xs text-slate-500">
        {label}
      </Text>

      <Text className="mt-1 font-semibold text-slate-200">
        {formatValue(value)}
      </Text>
    </View>
  );
}