// src/components/sports/MatchCountdown.tsx

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  Timer,
  Trophy,
} from "lucide-react-native";
import {
  Image,
  Text,
  View,
} from "react-native";

interface MatchCountdownProps {
  matchDate: string | Date;
  homeTeamName?: string;
  awayTeamName?: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  competitionName?: string;
  status?: string;
  onComplete?: () => void;
  className?: string;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  completed: boolean;
}

export default function MatchCountdown({
  matchDate,
  homeTeamName = "Home",
  awayTeamName = "Away",
  homeTeamLogo,
  awayTeamLogo,
  competitionName,
  status,
  onComplete,
  className = "",
}: MatchCountdownProps) {
  const targetTime = useMemo(
    () => new Date(matchDate).getTime(),
    [matchDate]
  );

  const [time, setTime] = useState<TimeRemaining>(() =>
    calculateTimeRemaining(targetTime)
  );

  useEffect(() => {
    const update = () => {
      const remaining =
        calculateTimeRemaining(targetTime);

      setTime(remaining);

      if (remaining.completed) {
        onComplete?.();
      }
    };

    update();

    const interval = setInterval(update, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [targetTime, onComplete]);

  const isUpcoming =
    !status ||
    status === "scheduled" ||
    status === "upcoming" ||
    status === "not_started";

  if (!isUpcoming || time.completed) {
    return null;
  }

  return (
    <View
      className={[
        "relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Decorative background */}
      <View className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-indigo-600/10" />

      <View className="absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-gray-200/40 dark:bg-gray-800/40" />

      <View className="relative px-5 py-6">
        {/* Competition */}
        {competitionName && (
          <View className="mb-5 flex-row items-center justify-center gap-2">
            <Trophy
              size={16}
              color="#4f46e5"
            />

            <Text className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {competitionName}
            </Text>
          </View>
        )}

        {/* Match teams */}
        <View className="flex-row items-center gap-3">
          <Team
            name={homeTeamName}
            logo={homeTeamLogo}
            align="right"
          />

          <View className="h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/40">
            <Text className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
              VS
            </Text>
          </View>

          <Team
            name={awayTeamName}
            logo={awayTeamLogo}
            align="left"
          />
        </View>

        {/* Countdown */}
        <View className="mt-7">
          <View className="mb-3 flex-row items-center justify-center gap-2">
            <Timer
              size={16}
              color="#4f46e5"
            />

            <Text className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Kick-off in
            </Text>
          </View>

          <View className="flex-row gap-2">
            <CountdownBox
              value={time.days}
              label="Days"
            />

            <CountdownBox
              value={time.hours}
              label="Hours"
            />

            <CountdownBox
              value={time.minutes}
              label="Min"
            />

            <CountdownBox
              value={time.seconds}
              label="Sec"
            />
          </View>
        </View>

        {/* Match date */}
        <View className="mt-6 flex-row flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <View className="flex-row items-center gap-1.5">
            <CalendarDays
              size={14}
              color="#4f46e5"
            />

            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {formatMatchDate(matchDate)}
            </Text>
          </View>

          <View className="flex-row items-center gap-1.5">
            <Clock
              size={14}
              color="#4f46e5"
            />

            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {formatMatchTime(matchDate)}
            </Text>
          </View>
        </View>
      </View>
    </View>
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
        "min-w-0 flex-1 flex-row items-center gap-3",
        isRight
          ? "justify-end"
          : "justify-start",
      ].join(" ")}
    >
      {isRight ? (
        <>
          <View className="min-w-0 flex-1 items-end">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="text-right text-sm font-bold text-gray-900 dark:text-white"
            >
              {name}
            </Text>
          </View>

          <TeamLogo
            name={name}
            logo={logo}
          />
        </>
      ) : (
        <>
          <TeamLogo
            name={name}
            logo={logo}
          />

          <View className="min-w-0 flex-1 items-start">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="text-left text-sm font-bold text-gray-900 dark:text-white"
            >
              {name}
            </Text>
          </View>
        </>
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
    <View className="h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 p-2 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      {logo ? (
        <Image
          source={{ uri: logo }}
          accessibilityLabel={name}
          resizeMode="contain"
          className="h-full w-full"
        />
      ) : (
        <Text className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
          {name.charAt(0)}
        </Text>
      )}
    </View>
  );
}

function CountdownBox({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <View className="min-w-0 flex-1 items-center rounded-xl border border-gray-200 bg-gray-50 px-2 py-3 dark:border-gray-700 dark:bg-gray-800/70">
      <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
        {String(value).padStart(2, "0")}
      </Text>

      <Text className="mt-1 text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
        {label}
      </Text>
    </View>
  );
}

function calculateTimeRemaining(
  targetTime: number
): TimeRemaining {
  const difference = targetTime - Date.now();

  if (
    !Number.isFinite(targetTime) ||
    difference <= 0
  ) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      completed: true,
    };
  }

  const totalSeconds = Math.floor(
    difference / 1000
  );

  const days = Math.floor(
    totalSeconds / (60 * 60 * 24)
  );

  const hours = Math.floor(
    (totalSeconds % (60 * 60 * 24)) /
      (60 * 60)
  );

  const minutes = Math.floor(
    (totalSeconds % (60 * 60)) / 60
  );

  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    completed: false,
  };
}

function formatMatchDate(
  value: string | Date
) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMatchTime(
  value: string | Date
) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}