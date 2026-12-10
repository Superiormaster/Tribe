import { useEffect, useMemo, useState } from "react";

import { Text, View } from "react-native";

import type {
  ChallengeStatus,
} from "@/utils/types/challenges";

interface ChallengeCountdownProps {
  startsAt: string;
  endsAt: string;
  status: ChallengeStatus;
}

function getRemaining(target: string) {
  const difference =
    new Date(target).getTime() - Date.now();

  return Math.max(0, difference);
}

function formatRemaining(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m ${seconds}s`;
}

export default function ChallengeCountdown({
  startsAt,
  endsAt,
  status,
}: ChallengeCountdownProps) {
  const target = useMemo(() => {
    if (status === "upcoming") return startsAt;
    if (status === "live") return endsAt;

    return null;
  }, [startsAt, endsAt, status]);

  const [remaining, setRemaining] = useState(() =>
    target ? getRemaining(target) : 0
  );

  useEffect(() => {
    if (!target) {
      setRemaining(0);
      return;
    }

    const update = () => {
      setRemaining(getRemaining(target));
    };

    update();

    const interval = setInterval(update, 1000);

    return () => clearInterval(interval);
  }, [target]);

  if (status === "upcoming" && remaining > 0) {
    return (
      <View className="items-end">
        <Text className="text-xs text-gray-500 dark:text-gray-400">
          Starts in
        </Text>

        <Text className="mt-1 text-sm font-semibold text-blue-600 dark:text-blue-400">
          {formatRemaining(remaining)}
        </Text>
      </View>
    );
  }

  if (status === "live" && remaining > 0) {
    return (
      <View className="items-end">
        <Text className="text-xs text-gray-500 dark:text-gray-400">
          Ends in
        </Text>

        <Text className="mt-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
          {formatRemaining(remaining)}
        </Text>
      </View>
    );
  }

  return null;
}