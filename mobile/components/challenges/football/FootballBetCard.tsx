import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

interface FootballBetPrediction {
  type: string;
  label: string;
  value: string;
  points: string;
  bonus_points?: string;
}

interface FootballBet {
  id: number;
  challenge_id: number;
  home_team: string;
  away_team: string;
  kickoff_at: string;
  status: string;
  is_finished: boolean;
  entry_fee: string;
  maximum_points: string;
  predictions: FootballBetPrediction[];
}

interface FootballBetCardProps {
  bet: FootballBet;
  onDelete: (challengeId: number) => void;
  deleting: boolean;
}

function formatKickoff(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Kickoff unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getStatusLabel(status: string) {
  switch (status) {
    case "upcoming":
      return "Upcoming";

    case "live":
      return "Live";

    case "won":
      return "Won";

    case "lost":
      return "Lost";

    case "completed":
      return "Completed";

    case "cancelled":
      return "Cancelled";

    default:
      return status.replaceAll("_", " ");
  }
}

function getStatusStyle(status: string) {
  switch (status) {
    case "live":
    case "won":
      return {
        backgroundColor: "#F0FDF4",
        color: "#15803D",
      };

    case "lost":
    case "cancelled":
      return {
        backgroundColor: "#FEF2F2",
        color: "#B91C1C",
      };

    case "upcoming":
      return {
        backgroundColor: "#EEF2FF",
        color: "#4338CA",
      };

    default:
      return {
        backgroundColor: "#F3F4F6",
        color: "#374151",
      };
  }
}

export default function FootballBetCard({
  bet,
  onDelete,
  deleting,
}: FootballBetCardProps) {
  const canDelete =
    bet.status === "completed" && bet.is_finished;

  const statusStyle = getStatusStyle(bet.status);

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <AppLink
        href={`/challenges/football/bets/${bet.id}?challenge=${bet.challenge_id}`}
        className="p-5"
      >
        {/* Match information */}
        <View className="flex-row items-start justify-between gap-4">
          <View className="min-w-0 flex-1">
            <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Football Bet
            </Text>

            <Text className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
              {bet.home_team}{" "}
              <Text className="font-normal text-gray-400">
                vs
              </Text>{" "}
              {bet.away_team}
            </Text>

            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {formatKickoff(bet.kickoff_at)}
            </Text>
          </View>

          <View
            className="shrink-0 rounded-full px-3 py-1.5"
            style={{
              backgroundColor: statusStyle.backgroundColor,
            }}
          >
            <Text
              className="text-xs font-semibold capitalize"
              style={{
                color: statusStyle.color,
              }}
            >
              {getStatusLabel(bet.status)}
            </Text>
          </View>
        </View>

        {/* Predictions */}
        <View className="mt-5 gap-3">
          {bet.predictions.map((prediction) => (
            <View
              key={prediction.type}
              className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800"
            >
              <View className="flex-row items-start justify-between gap-4">
                <View className="min-w-0 flex-1">
                  <Text className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {prediction.label}
                  </Text>

                  <Text className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                    {prediction.value}
                  </Text>
                </View>

                <Text className="shrink-0 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  +{prediction.points} pts
                </Text>
              </View>

              {Number(prediction.bonus_points ?? 0) > 0 && (
                <Text className="mt-2 text-xs font-medium text-green-600 dark:text-green-400">
                  +{prediction.bonus_points} bonus points
                </Text>
              )}
            </View>
          ))}
        </View>

        {/* Stake and maximum score */}
        <View className="mt-5 flex-row items-end justify-between border-t border-gray-200 pt-4 dark:border-gray-800">
          <View>
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              Stake
            </Text>

            <Text className="mt-1 font-bold text-gray-900 dark:text-white">
              {bet.entry_fee} TRBC
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              Maximum score
            </Text>

            <Text className="mt-1 font-bold text-indigo-600 dark:text-indigo-400">
              {bet.maximum_points} pts
            </Text>
          </View>
        </View>

        {/* View details */}
        <View className="mt-4 flex-row items-center justify-end gap-1">
          <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            View bet details
          </Text>

          <Text className="text-sm text-indigo-600 dark:text-indigo-400">
            →
          </Text>
        </View>
      </AppLink>

      {/* Delete completed bet */}
      {canDelete && (
        <View className="flex-row items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-5 py-3 dark:border-gray-800 dark:bg-gray-800">
          <Text className="flex-1 text-xs text-gray-500 dark:text-gray-400">
            Completed bet
          </Text>

          <Pressable
            disabled={deleting}
            onPress={() => onDelete(bet.challenge_id)}
            className={`flex-row items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 dark:border-red-900 dark:bg-gray-900 ${
              deleting ? "opacity-50" : "active:bg-red-50"
            }`}
          >
            {deleting ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#F87171"
                />

                <Text className="text-xs font-semibold text-red-600 dark:text-red-400">
                  Deleting...
                </Text>
              </>
            ) : (
              <>
                <Text>🗑</Text>

                <Text className="text-xs font-semibold text-red-600 dark:text-red-400">
                  Delete bet
                </Text>
              </>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}