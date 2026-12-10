import {
  Crown,
  UserRound,
} from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

type H2HPlayerCardProps = {
  name?: string | null;
  username?: string | null;
  avatarUrl?: string | null;
  score: number;
  isCurrentUser?: boolean;
  isWinner?: boolean;
  online?: boolean;
  position?: "left" | "right";
};

export default function H2HPlayerCard({
  name,
  username,
  avatarUrl,
  score,
  isCurrentUser = false,
  isWinner = false,
  online,
  position = "left",
}: H2HPlayerCardProps) {
  const displayName =
    name?.trim() ||
    username?.trim() ||
    (isCurrentUser ? "You" : "Opponent");

  const isRight = position === "right";

  const cardStyle = isWinner
    ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/25 dark:bg-indigo-500/[0.09]"
    : isCurrentUser
      ? "border-indigo-200 bg-indigo-50/60 dark:border-indigo-400/10 dark:bg-gray-800"
      : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-800";

  return (
    <View
      className={`relative overflow-hidden rounded-2xl border p-3 ${cardStyle}`}
    >
      {isWinner && (
        <View
          className={`absolute top-2 z-10 ${
            isRight ? "right-2" : "left-2"
          }`}
        >
          <Crown
            size={14}
            color="#F59E0B"
          />
        </View>
      )}

      <View
        className={`flex-row items-center gap-3 ${
          isRight ? "flex-row-reverse" : ""
        }`}
      >
        {/* Avatar */}
        <View className="relative shrink-0">
          <View
            className={`h-11 w-11 items-center justify-center overflow-hidden rounded-xl border ${
              isCurrentUser
                ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/20 dark:bg-indigo-500/10"
                : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900"
            }`}
          >
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                accessibilityLabel={displayName}
                className="h-full w-full"
                resizeMode="cover"
              />
            ) : (
              <UserRound
                size={20}
                color="#9CA3AF"
              />
            )}
          </View>

          {online !== undefined && (
            <View
              className={`absolute -bottom-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-gray-800 ${
                isRight ? "-left-0.5" : "-right-0.5"
              } ${
                online
                  ? "bg-emerald-500 dark:bg-emerald-400"
                  : "bg-gray-300 dark:bg-gray-700"
              }`}
            />
          )}
        </View>

        {/* Player information */}
        <View
          className={`min-w-0 flex-1 ${
            isRight ? "items-end" : "items-start"
          }`}
        >
          <Text
            numberOfLines={1}
            className="text-xs font-semibold text-gray-900 dark:text-white"
          >
            {displayName}
          </Text>

          {username ? (
            <Text
              numberOfLines={1}
              className="text-[10px] text-gray-500 dark:text-white/30"
            >
              @{username.replace(/^@/, "")}
            </Text>
          ) : isCurrentUser ? (
            <Text className="text-[10px] text-indigo-600/70 dark:text-indigo-300/60">
              You
            </Text>
          ) : null}
        </View>

        {/* Score */}
        <View className="shrink-0 items-center">
          <Text className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            {score}
          </Text>

          <Text className="text-[9px] uppercase tracking-widest text-gray-400 dark:text-white/25">
            points
          </Text>
        </View>
      </View>

      {/* Winner indicator */}
      {isWinner && (
        <View
          className={`mt-3 flex-row items-center gap-1.5 ${
            isRight ? "justify-end" : "justify-start"
          }`}
        >
          <View className="h-1 w-1 rounded-full bg-amber-500" />

          <Text className="text-[9px] font-semibold uppercase tracking-widest text-amber-600/80 dark:text-amber-300/75">
            Round winner
          </Text>
        </View>
      )}
    </View>
  );
}