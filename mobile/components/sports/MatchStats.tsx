// src/components/sports/MatchStats.tsx

import { BarChart3 } from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

import type { Match } from "@/utils/sports/types/sports";

type AnyRecord = Record<string, any>;

type StatValue = number | string | null;

interface TeamStats {
  team?: AnyRecord;
  provider_data?: {
    statistics?: Array<{
      type?: string;
      value?: StatValue;
    }>;
  };
  [key: string]: any;
}

interface StatRow {
  label: string;
  home: StatValue;
  away: StatValue;
  isPercentage?: boolean;
}

interface MatchStatsProps {
  match: Match;
}

const PROVIDER_BACKEND_MAP: Record<string, string[]> = {
  "free kicks": ["free_kicks"],
  "shots on goal": ["shots_on_target"],
  "corner kicks": ["corners"],
  "shots off goal": ["shots_off_target"],
  "yellow cards": ["yellow_cards"],
  "red cards": ["red_cards"],
  "ball possession": ["possession"],
  "blocked shots": ["shots_blocked", "blocked_shots"],
  "total shots": ["shots_total", "total_shots"],
};

const BACKEND_ONLY_STATS: Array<{
  label: string;
  keys: string[];
  percentage?: boolean;
}> = [
  { label: "Big Chances", keys: ["big_chances"] },
  { label: "Big Chances Missed", keys: ["big_chances_missed"] },
  { label: "Clearances", keys: ["clearances"] },
  { label: "Crosses", keys: ["crosses"] },
  {
    label: "Accurate Crosses",
    keys: ["crosses_accurate", "accurate_crosses"],
  },
  {
    label: "Expected Goals",
    keys: ["expected_goals", "xg"],
  },
  { label: "Fouls", keys: ["fouls"] },
  {
    label: "Goalkeeper Saves",
    keys: ["goalkeeper_saves", "saves"],
  },
  { label: "Interceptions", keys: ["interceptions"] },
  { label: "Key Passes", keys: ["key_passes"] },
  {
    label: "Pass Accuracy",
    keys: ["pass_accuracy"],
    percentage: true,
  },
  { label: "Accurate Passes", keys: ["accurate_passes"] },
  { label: "Total Passes", keys: ["total_passes", "passes"] },
  { label: "Penalties", keys: ["penalties"] },
  { label: "Penalties Scored", keys: ["penalties_scored"] },
  { label: "Shots Inside Box", keys: ["shots_inside_box"] },
  { label: "Shots Outside Box", keys: ["shots_outside_box"] },
  { label: "Tackles", keys: ["tackles"] },
  { label: "Offsides", keys: ["offsides"] },
];

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object"
    ? (value as AnyRecord)
    : {};
}

function getTeam(
  match: AnyRecord,
  side: "home" | "away"
): AnyRecord {
  return asRecord(
    match[`${side}Team`] ??
      match[`${side}_team`] ??
      match[side]
  );
}

function getTeamName(
  team: AnyRecord,
  fallback: string
): string {
  return (
    team.name ??
    team.team_name ??
    team.short_name ??
    fallback
  );
}

function getTeamLogo(team: AnyRecord): string | null {
  return (
    team.logo_url ??
    team.logo ??
    team.image ??
    null
  );
}

function getTeamIdentifiers(team: AnyRecord): string[] {
  return [
    team.id,
    team.provider_id,
    team.team_id,
  ]
    .filter(
      (value) => value !== null && value !== undefined
    )
    .map(String);
}

function getTeamStats(
  stats: TeamStats[],
  team: AnyRecord,
  fallbackIndex: number
): TeamStats {
  const identifiers = getTeamIdentifiers(team);

  const matched = stats.find((item) => {
    const statsTeam = asRecord(item.team);

    const statsIdentifiers = getTeamIdentifiers({
      ...statsTeam,
      provider_id:
        item.provider_id ?? statsTeam.provider_id,
    });

    return identifiers.some((id) =>
      statsIdentifiers.includes(id)
    );
  });

  return matched ?? stats[fallbackIndex] ?? {};
}

function getProviderStatistics(
  teamStats: TeamStats
): Array<{ type?: string; value?: StatValue }> {
  const providerData = asRecord(teamStats.provider_data);

  return Array.isArray(providerData.statistics)
    ? providerData.statistics
    : [];
}

function findProviderStat(
  statistics: Array<{
    type?: string;
    value?: StatValue;
  }>,
  label: string
) {
  return statistics.find(
    (item) =>
      item.type?.trim().toLowerCase() ===
      label.trim().toLowerCase()
  );
}

function getBackendValue(
  teamStats: TeamStats,
  keys: string[]
): StatValue {
  for (const key of keys) {
    const value = teamStats[key];

    if (value !== null && value !== undefined) {
      return value;
    }
  }

  return null;
}

function parseNumber(value: StatValue): number | null {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  const parsed = Number(
    value.replace("%", "").trim()
  );

  return Number.isFinite(parsed) ? parsed : null;
}

function formatValue(
  value: StatValue,
  isPercentage = false
): string {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  if (isPercentage) {
    const number = parseNumber(value);

    return number === null ? "—" : `${number}%`;
  }

  return String(value);
}

function getProviderRows(
  homeStats: TeamStats,
  awayStats: TeamStats
): StatRow[] {
  const homeProviderStats =
    getProviderStatistics(homeStats);

  const awayProviderStats =
    getProviderStatistics(awayStats);

  // Preserve the provider's original statistic names and ordering.
  const providerLabels = [
    ...homeProviderStats.map((item) => item.type),
    ...awayProviderStats.map((item) => item.type),
  ].filter(
    (label): label is string =>
      Boolean(label?.trim())
  );

  const uniqueLabels = Array.from(
    new Map(
      providerLabels.map((label) => [
        label.trim().toLowerCase(),
        label.trim(),
      ])
    ).values()
  );

  return uniqueLabels.map((label) => {
    const normalizedLabel = label.toLowerCase();

    const backendKeys =
      PROVIDER_BACKEND_MAP[normalizedLabel] ?? [];

    const homeProviderValue = findProviderStat(
      homeProviderStats,
      label
    )?.value;

    const awayProviderValue = findProviderStat(
      awayProviderStats,
      label
    )?.value;

    const homeBackendValue = getBackendValue(
      homeStats,
      backendKeys
    );

    const awayBackendValue = getBackendValue(
      awayStats,
      backendKeys
    );

    // Provider values take priority. Backend values are the fallback.
    // Provider statistics always fall back to zero when both are missing.
    const homeValue =
      homeProviderValue !== null &&
      homeProviderValue !== undefined
        ? homeProviderValue
        : homeBackendValue ?? 0;

    const awayValue =
      awayProviderValue !== null &&
      awayProviderValue !== undefined
        ? awayProviderValue
        : awayBackendValue ?? 0;

    return {
      label,
      home: homeValue,
      away: awayValue,
      isPercentage:
        normalizedLabel === "ball possession",
    };
  });
}

function getBackendOnlyRows(
  homeStats: TeamStats,
  awayStats: TeamStats,
  existingLabels: Set<string>
): StatRow[] {
  return BACKEND_ONLY_STATS.flatMap((stat) => {
    const normalizedLabel = stat.label.toLowerCase();

    if (existingLabels.has(normalizedLabel)) {
      return [];
    }

    const homeValue = getBackendValue(
      homeStats,
      stat.keys
    );

    const awayValue = getBackendValue(
      awayStats,
      stat.keys
    );

    // Do not display backend-only statistics when both teams have null.
    if (homeValue === null && awayValue === null) {
      return [];
    }

    return [
      {
        label: stat.label,
        home: homeValue,
        away: awayValue,
        isPercentage: stat.percentage ?? false,
      },
    ];
  });
}

function getLegacyRows(
  matchStats: AnyRecord
): StatRow[] {
  const legacyMappings: Array<{
    label: string;
    key: string;
    percentage?: boolean;
  }> = [
    {
      label: "Ball Possession",
      key: "possession",
      percentage: true,
    },
    { label: "Total Shots", key: "shots" },
    { label: "Shots on Goal", key: "shotsOnTarget" },
    { label: "Corner Kicks", key: "corners" },
    { label: "Fouls", key: "fouls" },
    { label: "Offsides", key: "offsides" },
    { label: "Yellow Cards", key: "yellowCards" },
    { label: "Red Cards", key: "redCards" },
  ];

  return legacyMappings.flatMap((mapping) => {
    const values = asRecord(matchStats[mapping.key]);

    const home = values.home ?? null;
    const away = values.away ?? null;

    if (home === null && away === null) {
      return [];
    }

    return [
      {
        label: mapping.label,
        home,
        away,
        isPercentage: mapping.percentage ?? false,
      },
    ];
  });
}

function buildStats(match: Match): StatRow[] {
  const matchData = match as unknown as AnyRecord;
  const rawStatistics = matchData.statistics;

  // Support the previous normalized frontend response.
  if (!Array.isArray(rawStatistics)) {
    return getLegacyRows(asRecord(rawStatistics));
  }

  const teamStatistics = rawStatistics as TeamStats[];

  if (teamStatistics.length === 0) {
    return [];
  }

  const homeTeam = getTeam(matchData, "home");
  const awayTeam = getTeam(matchData, "away");

  const homeStats = getTeamStats(
    teamStatistics,
    homeTeam,
    0
  );

  const awayStats = getTeamStats(
    teamStatistics,
    awayTeam,
    1
  );

  const providerRows = getProviderRows(
    homeStats,
    awayStats
  );

  const existingLabels = new Set(
    providerRows.map((row) =>
      row.label.toLowerCase()
    )
  );

  const backendRows = getBackendOnlyRows(
    homeStats,
    awayStats,
    existingLabels
  );

  return [...providerRows, ...backendRows];
}

function StatBar({
  home,
  away,
  isPercentage,
}: {
  home: StatValue;
  away: StatValue;
  isPercentage?: boolean;
}) {
  const homeNumber = parseNumber(home);
  const awayNumber = parseNumber(away);

  if (
    homeNumber === null ||
    awayNumber === null
  ) {
    return null;
  }

  let homeWidth = 0;
  let awayWidth = 0;

  if (isPercentage) {
    homeWidth = Math.max(
      0,
      Math.min(100, homeNumber)
    );

    awayWidth = Math.max(
      0,
      Math.min(100, awayNumber)
    );
  } else {
    const total = homeNumber + awayNumber;

    if (total > 0) {
      homeWidth = (homeNumber / total) * 100;
      awayWidth = (awayNumber / total) * 100;
    }
  }

  return (
    <View className="flex-row items-center gap-1.5">
      {/* Home bar */}
      <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <View
          className="ml-auto h-full rounded-full bg-blue-600"
          style={{ width: `${homeWidth}%` }}
        />
      </View>

      {/* Away bar */}
      <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <View
          className="h-full rounded-full bg-rose-500"
          style={{ width: `${awayWidth}%` }}
        />
      </View>
    </View>
  );
}

function StatRowItem({
  stat,
}: {
  stat: StatRow;
}) {
  return (
    <View className="py-3">
      <View className="mb-2 flex-row items-center gap-3">
        <Text className="flex-1 text-left text-sm font-semibold text-slate-800 dark:text-slate-100">
          {formatValue(stat.home, stat.isPercentage)}
        </Text>

        <Text className="flex-1 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
          {stat.label}
        </Text>

        <Text className="flex-1 text-right text-sm font-semibold text-slate-800 dark:text-slate-100">
          {formatValue(stat.away, stat.isPercentage)}
        </Text>
      </View>

      <StatBar
        home={stat.home}
        away={stat.away}
        isPercentage={stat.isPercentage}
      />
    </View>
  );
}

export default function MatchStats({
  match,
}: MatchStatsProps) {
  const matchData = match as unknown as AnyRecord;

  const homeTeam = getTeam(matchData, "home");
  const awayTeam = getTeam(matchData, "away");

  const homeName = getTeamName(homeTeam, "Home");
  const awayName = getTeamName(awayTeam, "Away");

  const homeLogo = getTeamLogo(homeTeam);
  const awayLogo = getTeamLogo(awayTeam);

  const stats = buildStats(match);

  return (
    <View className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Header */}
      <View className="mb-5 flex-row items-center gap-2">
        <BarChart3
          size={20}
          color="#2563eb"
        />

        <Text className="text-base font-bold text-slate-900 dark:text-white">
          Match Statistics
        </Text>
      </View>

      {/* Teams */}
      <View className="mb-5 flex-row items-center gap-3">
        {/* Home team */}
        <View className="min-w-0 flex-1 items-center gap-2">
          {homeLogo ? (
            <Image
              source={{ uri: homeLogo }}
              accessibilityLabel={homeName}
              resizeMode="contain"
              className="h-9 w-9"
            />
          ) : (
            <View className="h-9 w-9 rounded-full bg-slate-100 dark:bg-slate-800" />
          )}

          <Text
            numberOfLines={1}
            className="w-full text-center text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            {homeName}
          </Text>
        </View>

        <Text className="text-xs font-semibold text-slate-400">
          VS
        </Text>

        {/* Away team */}
        <View className="min-w-0 flex-1 items-center gap-2">
          {awayLogo ? (
            <Image
              source={{ uri: awayLogo }}
              accessibilityLabel={awayName}
              resizeMode="contain"
              className="h-9 w-9"
            />
          ) : (
            <View className="h-9 w-9 rounded-full bg-slate-100 dark:bg-slate-800" />
          )}

          <Text
            numberOfLines={1}
            className="w-full text-center text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            {awayName}
          </Text>
        </View>
      </View>

      {/* Statistics */}
      {stats.length > 0 ? (
        <View className="divide-y divide-slate-100 dark:divide-slate-800">
          {stats.map((stat) => (
            <StatRowItem
              key={stat.label}
              stat={stat}
            />
          ))}
        </View>
      ) : (
        <View className="items-center rounded-lg bg-slate-50 px-4 py-8 dark:bg-slate-800/50">
          <Text className="text-center text-sm text-slate-500 dark:text-slate-400">
            Match statistics are not available yet.
          </Text>
        </View>
      )}
    </View>
  );
}