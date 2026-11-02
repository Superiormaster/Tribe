import {
  CalendarDays,
  ChevronRight,
  Clock3,
  Trophy,
} from "lucide-react-native";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import type { Match } from "@/utils/sports/types/sports";
import { useNavigation } from "@/utils/useNavigation";

interface UpcomingMatchCardProps {
  match: Match;
  href?: string;
  className?: string;
  showCompetition?: boolean;
  showVenue?: boolean;
  showCountdown?: boolean;
}

export default function UpcomingMatchCard({
  match,
  href,
  className = "",
  showCompetition = true,
  showVenue = false,
  showCountdown = true,
}: UpcomingMatchCardProps) {
  const navigation = useNavigation();

  const matchHref =
    href ?? `/sports/matches/${match.id}`;

  const handlePress = () => {
    navigation.push(matchHref);
  };

  return (
    <Pressable
      onPress={handlePress}
      className={[
        "w-full rounded-2xl",
        "border border-gray-200 bg-white",
        "dark:border-gray-800 dark:bg-gray-900",
        "active:border-indigo-600 dark:active:border-indigo-500",
        className,
      ].join(" ")}
    >
      <View className="p-4">
        {/* Header */}
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            {showCompetition &&
              match.competition && (
                <View className="flex-row items-center gap-1.5">
                  <Trophy
                    size={14}
                    color="#6366F1"
                  />

                  <Text
                    numberOfLines={1}
                    className="flex-1 text-xs font-bold text-gray-500 dark:text-gray-400"
                  >
                    {match.competition.shortName ||
                      match.competition.name}
                  </Text>
                </View>
              )}

            {match.date && (
              <View className="mt-1.5 flex-row flex-wrap items-center gap-3">
                <View className="flex-row items-center gap-1">
                  <CalendarDays
                    size={12}
                    color="#9CA3AF"
                  />

                  <Text className="text-[11px] text-gray-400 dark:text-gray-500">
                    {formatDate(match.date)}
                  </Text>
                </View>

                <View className="flex-row items-center gap-1">
                  <Clock3
                    size={12}
                    color="#9CA3AF"
                  />

                  <Text className="text-[11px] text-gray-400 dark:text-gray-500">
                    {formatTime(match.date)}
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
            <Text className="text-[10px] font-extrabold uppercase text-indigo-600 dark:text-indigo-400">
              Upcoming
            </Text>
          </View>
        </View>

        {/* Teams */}
        <View className="flex-row items-center gap-3">
          {/* Home team */}
          <Team
            name={match.homeTeam.name}
            logo={match.homeTeam.logo}
            align="right"
          />

          {/* VS */}
          <View className="min-w-[58px] items-center">
            <View className="h-9 items-center justify-center rounded-xl bg-gray-50 px-3 dark:bg-gray-800">
              <Text className="text-xs font-extrabold text-gray-500 dark:text-gray-400">
                VS
              </Text>
            </View>

            {showCountdown &&
              match.date && (
                <Text className="mt-2 text-center text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {getCountdownText(
                    match.date
                  )}
                </Text>
              )}
          </View>

          {/* Away team */}
          <Team
            name={match.awayTeam.name}
            logo={match.awayTeam.logo}
            align="left"
          />
        </View>

        {/* Venue */}
        {showVenue && match.venue && (
          <View className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
            <Text
              numberOfLines={1}
              className="text-[11px] text-gray-400 dark:text-gray-500"
            >
              {match.venue}
            </Text>
          </View>
        )}

        {/* Footer */}
        <View className="mt-4 flex-row items-center justify-end">
          <View className="flex-row items-center gap-1">
            <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Match details
            </Text>

            <ChevronRight
              size={14}
              color="#6366F1"
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function Team({
  name,
  logo,
  align,
}: {
  name: string;
  logo?: string;
  align: "left" | "right";
}) {
  const isRight = align === "right";

  return (
    <View
      className={[
        "min-w-0 flex-1 flex-row items-center gap-2.5",
        isRight
          ? "justify-end"
          : "justify-start",
      ].join(" ")}
    >
      {isRight && (
        <Text
          numberOfLines={2}
          className="flex-1 text-right text-xs font-bold text-gray-900 dark:text-white"
        >
          {name}
        </Text>
      )}

      <TeamLogo
        name={name}
        logo={logo}
      />

      {!isRight && (
        <Text
          numberOfLines={2}
          className="flex-1 text-left text-xs font-bold text-gray-900 dark:text-white"
        >
          {name}
        </Text>
      )}
    </View>
  );
}

function TeamLogo({
  name,
  logo,
}: {
  name: string;
  logo?: string;
}) {
  return (
    <View className="h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 p-2 dark:border-gray-700 dark:bg-gray-800">
      {logo ? (
        <Image
          source={{ uri: logo }}
          accessibilityLabel={name}
          resizeMode="contain"
          className="h-full w-full"
        />
      ) : (
        <Text className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
          {name.charAt(0)}
        </Text>
      )}
    </View>
  );
}

function formatDate(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getCountdownText(date?: string) {
  if (!date) return "";

  const target = new Date(date).getTime();

  if (!Number.isFinite(target)) {
    return "";
  }

  const difference = target - Date.now();

  if (difference <= 0) {
    return "Starting soon";
  }

  const totalMinutes = Math.floor(
    difference / (1000 * 60)
  );

  const days = Math.floor(
    totalMinutes / (60 * 24)
  );

  const hours = Math.floor(
    (totalMinutes % (60 * 24)) / 60
  );

  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `In ${days}d ${hours}h`;
  }

  if (hours > 0) {
    return `In ${hours}h ${minutes}m`;
  }

  return `In ${minutes}m`;
}