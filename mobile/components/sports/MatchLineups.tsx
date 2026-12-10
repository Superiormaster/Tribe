// src/components/sports/MatchLineups.tsx

import { useState } from "react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleDot,
  Users,
  UserRound,
} from "lucide-react-native";

import {
  Image,
  ScrollView,
  Text,
  View,
} from "react-native";

import type {
  Match,
} from "@/utils/sports/types/sports";

interface MatchLineupsProps {
  lineups: any[];
  homeTeam?: Match["homeTeam"];
  awayTeam?: Match["awayTeam"];
  events?: any[];
  loading?: boolean;
}

interface LineupPlayer {
  id: string | number;
  providerId?: string | number;
  name: string;
  number?: number | string;
  position?: string;
  positionDetail?: string;
  photo?: string;
  starter: boolean;
  substitute: boolean;
  grid?: string;
  rating?: number | string | null;
  goals?: number;
  assists?: number;
  yellowCards?: number;
  redCards?: number;
  minutesPlayed?: number | null;
  substitutedInMinute?: number | null;
  substitutedOutMinute?: number | null;
  captain?: boolean;
  raw: any;
}

interface SubstitutionLink {
  playerOut: LineupPlayer;
  playerIn: LineupPlayer;
  minute?: number;
}

export default function MatchLineups({
  lineups = [],
  homeTeam,
  awayTeam,
  events = [],
  loading = false,
}: MatchLineupsProps) {
  const [activeTeam, setActiveTeam] = useState<
    "home" | "away"
  >("home");

  if (loading) {
    return <LoadingState />;
  }

  if (!Array.isArray(lineups) || lineups.length === 0) {
    return <EmptyState />;
  }

  const homeLineup = findTeamLineup(
    lineups,
    homeTeam,
    0
  );

  const awayLineup = findTeamLineup(
    lineups,
    awayTeam,
    1
  );

  if (!homeLineup && !awayLineup) {
    return <EmptyState />;
  }

  const homePlayers = homeLineup
    ? normalizePlayers(homeLineup)
    : [];

  const awayPlayers = awayLineup
    ? normalizePlayers(awayLineup)
    : [];

  const homeName =
    homeTeam?.name ||
    homeLineup?.team?.name ||
    "Home";

  const awayName =
    awayTeam?.name ||
    awayLineup?.team?.name ||
    "Away";

  const homeLogo =
    homeTeam?.logo_url || null;

  const awayLogo =
    awayTeam?.logo_url || null;

  const selectedLineup =
    activeTeam === "home"
      ? homeLineup
      : awayLineup;

  const selectedPlayers =
    activeTeam === "home"
      ? homePlayers
      : awayPlayers;

  const selectedTeam =
    activeTeam === "home"
      ? homeTeam
      : awayTeam;

  return (
    <View className="w-full">
      {/* Heading */}

      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
          <Users
            size={17}
            color="#4F46E5"
          />
        </View>

        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            Match Lineups
          </Text>

          <Text className="text-sm text-gray-500 dark:text-gray-400">
            Starting formations and team selections
          </Text>
        </View>
      </View>

      {/* Both teams on one pitch */}

      <View className="mb-6">
        <View className="mb-3 flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-2">
            {homeLogo ? (
              <Image
                source={{ uri: homeLogo }}
                accessibilityLabel={homeName}
                resizeMode="contain"
                className="h-6 w-6"
              />
            ) : null}

            <Text
              numberOfLines={1}
              className="flex-1 text-xs font-bold text-gray-800 dark:text-gray-200"
            >
              {homeName}
            </Text>
          </View>

          <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            vs
          </Text>

          <View className="min-w-0 flex-1 flex-row items-center justify-end gap-2">
            <Text
              numberOfLines={1}
              className="flex-1 text-right text-xs font-bold text-gray-800 dark:text-gray-200"
            >
              {awayName}
            </Text>

            {awayLogo ? (
              <Image
                source={{ uri: awayLogo }}
                accessibilityLabel={awayName}
                resizeMode="contain"
                className="h-6 w-6"
              />
            ) : null}
          </View>
        </View>

        <LineupPitch
          homePlayers={homePlayers}
          awayPlayers={awayPlayers}
          homeFormation={homeLineup?.formation}
          awayFormation={awayLineup?.formation}
        />
      </View>

      {/* Team tabs */}

      <View className="mb-4 flex-row rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
        <TeamTab
          name={homeName}
          logo={homeLogo}
          active={activeTeam === "home"}
          onPress={() => setActiveTeam("home")}
        />

        <TeamTab
          name={awayName}
          logo={awayLogo}
          active={activeTeam === "away"}
          onPress={() => setActiveTeam("away")}
        />
      </View>

      {/* Selected team's lineup */}

      {selectedLineup ? (
        <TeamLineup
          key={activeTeam}
          lineup={selectedLineup}
          team={selectedTeam}
          events={events}
          side={activeTeam}
          players={selectedPlayers}
        />
      ) : (
        <EmptyTeam
          name={
            activeTeam === "home"
              ? homeName
              : awayName
          }
          side={activeTeam}
        />
      )}
    </View>
  );
}

/* -----------------------------------------
   TEAM TAB
----------------------------------------- */

function TeamTab({
  name,
  logo,
  active,
  onPress,
}: {
  name: string;
  logo?: string | null;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <View className="flex-1">
      <View
        onTouchEnd={onPress}
        className={`min-h-[46px] flex-row items-center justify-center gap-2 rounded-lg px-2 py-3 ${
          active
            ? "bg-white shadow-sm dark:bg-gray-900"
            : ""
        }`}
      >
        {logo ? (
          <Image
            source={{ uri: logo }}
            resizeMode="contain"
            className="h-5 w-5"
          />
        ) : null}

        <Text
          numberOfLines={1}
          className={`flex-shrink text-xs font-bold ${
            active
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          {name}
        </Text>
      </View>
    </View>
  );
}

/* -----------------------------------------
   TEAM MATCHING
----------------------------------------- */

function findTeamLineup(
  lineups: any[],
  team: any,
  fallbackIndex: number
) {
  if (!team) {
    return lineups[fallbackIndex] ?? null;
  }

  const teamId = String(team.id ?? "");

  const providerId = String(
    team.provider_id ?? team.providerId ?? ""
  );

  const found = lineups.find((lineup) => {
    const lineupTeam = lineup.team ?? {};

    const lineupLocalId = String(
      lineupTeam.id ?? ""
    );

    const lineupProviderId = String(
      lineupTeam.provider_id ??
      lineupTeam.providerId ??
      ""
    );

    const providerDataTeamId = String(
      lineup.provider_data?.team?.id ?? ""
    );

    return (
      (teamId && lineupLocalId === teamId) ||
      (providerId && lineupLocalId === providerId) ||
      (providerId && lineupProviderId === providerId) ||
      (providerId && providerDataTeamId === providerId)
    );
  });

  return found ?? lineups[fallbackIndex] ?? null;
}

/* -----------------------------------------
   TEAM LINEUP
----------------------------------------- */

function TeamLineup({
  lineup,
  team,
  events,
  side,
  players,
}: {
  lineup: any;
  team?: any;
  events: any[];
  side: "home" | "away";
  players: LineupPlayer[];
}) {
  const starters = players.filter(
    (player) => player.starter
  );

  const substitutes = players.filter(
    (player) => player.substitute
  );

  const substitutionLinks = buildSubstitutionLinks(
    starters,
    substitutes,
    events,
    lineup
  );

  const coachName =
    lineup.coach_name ||
    lineup.provider_data?.coach?.name ||
    lineup.coach?.name ||
    null;

  const coachPicture =
    lineup.provider_data?.coach?.photo ||
    null;

  const formation =
    lineup.formation ||
    lineup.provider_data?.formation ||
    null;

  const teamName =
    team?.name ||
    lineup.team?.name ||
    (side === "home" ? "Home" : "Away");

  const isConfirmed =
    lineup.confirmed === true;

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Team information */}

      <View className="border-b border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/50">
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="text-sm font-extrabold text-gray-900 dark:text-white"
            >
              {teamName}
            </Text>

            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {side === "home" ? "Home team" : "Away team"}
            </Text>
          </View>

          {formation ? (
            <View className="rounded-lg bg-indigo-50 px-3 py-1.5 dark:bg-indigo-950/40">
              <Text className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                {formation}
              </Text>
            </View>
          ) : null}
        </View>

        {coachName ? (
          <View className="mt-3 flex-row items-center gap-2 border-t border-gray-200 pt-3 dark:border-gray-700">
            {coachPicture ? (
              <Image
                source={{ uri: coachPicture }}
                accessibilityLabel={coachName}
                resizeMode="cover"
                className="h-5 w-5 rounded-full"
              />
            ) : (
              <UserRound
                size={16}
                color="#9CA3AF"
              />
            )}

            <Text className="text-xs text-gray-500 dark:text-gray-400">
              Coach:
            </Text>

            <Text className="flex-1 text-xs font-bold text-gray-800 dark:text-gray-200">
              {coachName}
            </Text>
          </View>
        ) : null}

        <View className="mt-3 self-start">
          <View
            className={`rounded-full px-2.5 py-1 ${
              isConfirmed
                ? "bg-green-50 dark:bg-green-950/30"
                : "bg-amber-50 dark:bg-amber-950/30"
            }`}
          >
            <Text
              className={`text-[10px] font-bold uppercase ${
                isConfirmed
                  ? "text-green-600 dark:text-green-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {isConfirmed
                ? "Confirmed lineup"
                : "Lineup information"}
            </Text>
          </View>
        </View>
      </View>

      <View className="gap-6 p-4">
        {/* Starting XI */}

        <View>
          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <CircleDot
                size={16}
                color="#4F46E5"
              />

              <Text className="text-sm font-bold text-gray-900 dark:text-white">
                Starting XI
              </Text>
            </View>

            <Text className="text-xs font-semibold text-gray-400">
              {starters.length} / 11 players
            </Text>
          </View>

          {starters.length > 0 ? (
            <PlayerTable
              players={starters}
              substitutionLinks={substitutionLinks}
            />
          ) : (
            <NoPlayers text="Starting lineup unavailable" />
          )}
        </View>

        {/* Substitutes */}

        <View>
          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Users
                size={16}
                color="#9CA3AF"
              />

              <Text className="text-sm font-bold text-gray-900 dark:text-white">
                Substitutes
              </Text>
            </View>

            <Text className="text-xs font-semibold text-gray-400">
              {substitutes.length} players
            </Text>
          </View>

          {substitutes.length > 0 ? (
            <PlayerTable
              players={substitutes}
              substitutionLinks={substitutionLinks}
              substitute
            />
          ) : (
            <NoPlayers text="Substitutes unavailable" />
          )}
        </View>
      </View>
    </View>
  );
}

/* -----------------------------------------
   LINEUP PITCH
----------------------------------------- */

function LineupPitch({
  homePlayers,
  awayPlayers,
  homeFormation,
  awayFormation,
}: {
  homePlayers: LineupPlayer[];
  awayPlayers: LineupPlayer[];
  homeFormation?: string | null;
  awayFormation?: string | null;
}) {
  type FormationLine = {
    row: number;
    players: LineupPlayer[];
  };

  const getFormationLines = (
    players: LineupPlayer[],
    formation?: string | null
  ): FormationLine[] => {
    const starters = players.filter(
      (player) => player.starter
    );

    const formationNumbers = (
      formation ?? ""
    )
      .split("-")
      .map(Number)
      .filter((value) => value > 0);

    const grouped = new Map<number, LineupPlayer[]>();

    starters.forEach((player) => {
      if (!player.grid) return;

      const [row] = player.grid
        .split(":")
        .map(Number);

      if (!Number.isFinite(row) || row < 1) {
        return;
      }

      const current = grouped.get(row) ?? [];

      current.push(player);

      grouped.set(row, current);
    });

    const lines: FormationLine[] = [];

    const goalkeeper = grouped.get(1) ?? [];

    if (goalkeeper.length) {
      lines.push({
        row: 1,
        players: goalkeeper,
      });
    }

    formationNumbers.forEach((count, index) => {
      const row = index + 2;

      const playersInLine = (
        grouped.get(row) ?? []
      ).sort((a, b) => {
        const aColumn = Number(
          a.grid?.split(":")[1] ?? 0
        );

        const bColumn = Number(
          b.grid?.split(":")[1] ?? 0
        );

        return aColumn - bColumn;
      });

      lines.push({
        row,
        players: playersInLine,
      });
    });

    return lines;
  };

  const getLineAlignment = (count: number) => {
    if (count === 1) {
      return "justify-center";
    }

    if (count === 2) {
      return "justify-evenly px-[12%]";
    }

    if (count === 3) {
      return "justify-between px-[8%]";
    }

    if (count === 4) {
      return "justify-between px-[3%]";
    }

    return "justify-around";
  };

  const renderPlayer = (
    player: LineupPlayer,
    side: "home" | "away"
  ) => {
    return (
      <View
        key={`${side}-${player.id}`}
        className="w-[68px] shrink-0 items-center"
      >
        <View
          className={`h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow-md ${
            side === "home"
              ? "bg-blue-600"
              : "bg-red-600"
          }`}
        >
          <Text className="text-[11px] font-extrabold text-white">
            {player.number ?? "—"}
          </Text>
        </View>

        <View className="mt-1 min-h-[28px] max-w-[68px] flex-row items-center">
          <Text
            numberOfLines={2}
            className="rounded bg-black/60 px-1 py-1 text-center text-[8px] font-bold leading-tight text-white"
          >
            {player.name}
          </Text>

          {player.captain ? (
            <Text className="ml-0.5 text-[9px] font-bold text-amber-400">
              C
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  const renderTeam = (
    players: LineupPlayer[],
    side: "home" | "away",
    formation?: string | null
  ) => {
    const lines = getFormationLines(
      players,
      formation
    );

    const orderedLines =
      side === "home"
        ? lines
        : [...lines].reverse();

    return (
      <View className="z-10 flex-col gap-5 py-5">
        {orderedLines.map((line) => {
          const alignment = getLineAlignment(
            line.players.length
          );

          return (
            <View
              key={`${side}-line-${line.row}`}
              className={`w-full flex-row items-start ${alignment}`}
            >
              {line.players.map((player) =>
                renderPlayer(player, side)
              )}
            </View>
          );
        })}
      </View>
    );
  };

  const homeCount = homePlayers.filter(
    (player) => player.starter
  ).length;

  const awayCount = awayPlayers.filter(
    (player) => player.starter
  ).length;

  return (
    <View>
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-sm font-bold text-gray-900 dark:text-white">
          Starting formations
        </Text>

        <Text className="text-xs text-gray-400">
          {homeCount + awayCount} players
        </Text>
      </View>

      {/* Vertical pitch */}

      <View className="mx-auto w-full max-w-[500px] overflow-hidden rounded-2xl border-2 border-white/30 bg-green-700 shadow-inner">
        <View className="relative">
          {/* Pitch markings */}

          <View
            pointerEvents="none"
            className="absolute inset-2 opacity-60"
          >
            {/* Outer boundary */}

            <View className="absolute inset-0 rounded-sm border border-white/60" />

            {/* Halfway line */}

            <View className="absolute left-0 right-0 top-1/2 border-t border-white/60" />

            {/* Centre circle */}

            <View
              className="absolute left-1/2 top-1/2 h-24 w-24 rounded-full border border-white/60"
              style={{
                transform: [
                  { translateX: -48 },
                  { translateY: -48 },
                ],
              }}
            />

            {/* Centre spot */}

            <View
              className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-white"
              style={{
                transform: [
                  { translateX: -3 },
                  { translateY: -3 },
                ],
              }}
            />

            {/* Home penalty area */}

            <View className="absolute left-[19%] right-[19%] top-0 h-[12%] border-x border-b border-white/60" />

            {/* Home six-yard box */}

            <View className="absolute left-[32%] right-[32%] top-0 h-[5%] border-x border-b border-white/60" />

            {/* Away penalty area */}

            <View className="absolute bottom-0 left-[19%] right-[19%] h-[12%] border-x border-t border-white/60" />

            {/* Away six-yard box */}

            <View className="absolute bottom-0 left-[32%] right-[32%] h-[5%] border-x border-t border-white/60" />
          </View>

          {/* Home team */}

          {renderTeam(
            homePlayers,
            "home",
            homeFormation
          )}

          {/* Away team */}

          {renderTeam(
            awayPlayers,
            "away",
            awayFormation
          )}
        </View>
      </View>

      {/* Legend */}

      <View className="mt-3 flex-row flex-wrap items-center justify-center gap-5">
        <View className="flex-row items-center gap-2">
          <View className="h-3 w-3 rounded-full bg-blue-600" />

          <Text className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
            Home team
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <View className="h-3 w-3 rounded-full bg-red-600" />

          <Text className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
            Away team
          </Text>
        </View>
      </View>
    </View>
  );
}

/* -----------------------------------------
   NORMALIZE PLAYERS
----------------------------------------- */

function normalizePlayers(lineup: any): LineupPlayer[] {
  const databasePlayers = Array.isArray(lineup.players)
    ? lineup.players
    : [];

  const providerStarters =
    lineup.provider_data?.startXI ?? [];

  const providerSubstitutes =
    lineup.provider_data?.substitutes ?? [];

  const providerEntries = [
    ...providerStarters.map((item: any) => ({
      ...item,
      starter: true,
      substitute: false,
    })),
    ...providerSubstitutes.map((item: any) => ({
      ...item,
      starter: false,
      substitute: true,
    })),
  ];

  const getProviderId = (entry: any) =>
    entry.player_provider_id ??
    entry.provider_data?.player?.id ??
    entry.player?.provider_id ??
    entry.player?.id ??
    null;

  const findDatabasePlayer = (providerId: any) =>
    databasePlayers.find(
      (entry: any) =>
        String(getProviderId(entry)) ===
        String(providerId)
    );

  const normalized: LineupPlayer[] = [];

  const usedIds = new Set<string>();

  providerEntries.forEach((providerEntry: any, index: number) => {
    const providerPlayer = providerEntry.player ?? {};

    const databaseEntry = findDatabasePlayer(
      providerPlayer.id
    );

    const databasePlayer =
      databaseEntry?.player ?? {};

    const entry = databaseEntry ?? {};

    const id =
      entry.id ??
      providerPlayer.id ??
      `provider-${index}`;

    const uniqueKey = String(
      providerPlayer.id ?? id
    );

    if (usedIds.has(uniqueKey)) return;

    usedIds.add(uniqueKey);

    normalized.push({
      id,
      providerId:
        providerPlayer.id ??
        getProviderId(entry),

      name:
        databasePlayer.name ||
        providerPlayer.name ||
        entry.name ||
        "Unknown player",

      number:
        entry.number ??
        databasePlayer.number ??
        providerPlayer.number ??
        null,

      position:
        entry.position ||
        databasePlayer.position ||
        providerPlayer.pos ||
        null,

      positionDetail:
        entry.position_detail ?? null,

      photo:
        databasePlayer.photo_url ||
        databasePlayer.photo ||
        providerPlayer.photo ||
        null,

      starter: providerEntry.starter === true,
      substitute: providerEntry.substitute === true,

      grid:
        entry.grid_position ||
        entry.grid ||
        entry.provider_data?.player?.grid ||
        providerPlayer.grid ||
        null,

      rating: entry.rating ?? null,
      goals: entry.goals ?? 0,
      assists: entry.assists ?? 0,
      yellowCards: entry.yellow_cards ?? 0,
      redCards: entry.red_cards ?? 0,
      minutesPlayed: entry.minutes_played ?? null,

      substitutedInMinute:
        entry.substituted_in_minute ?? null,

      substitutedOutMinute:
        entry.substituted_out_minute ?? null,

      captain: entry.captain === true,

      raw: entry,
    });
  });

  return normalized;
}

/* -----------------------------------------
   SUBSTITUTION DETECTION
----------------------------------------- */

function buildSubstitutionLinks(
  starters: LineupPlayer[],
  substitutes: LineupPlayer[],
  events: any[],
  lineup: any
): SubstitutionLink[] {
  const links: SubstitutionLink[] = [];

  const teamProviderId = String(
    lineup.provider_data?.team?.id ??
    lineup.team?.provider_id ??
    lineup.team?.id ??
    ""
  );

  const teamEvents = events.filter((event) => {
    const eventTeamId = String(
      event.team?.provider_id ??
      event.provider_data?.team?.id ??
      event.team?.id ??
      ""
    );

    return (
      !eventTeamId ||
      !teamProviderId ||
      eventTeamId === teamProviderId
    );
  });

  const usedSubstitutes = new Set<string>();

  for (const event of teamEvents) {
    const eventType = String(
      event.event_type ??
      event.type ??
      ""
    ).toLowerCase();

    const providerType = String(
      event.provider_data?.type ?? ""
    ).toLowerCase();

    const detail = String(
      event.detail ?? ""
    ).toLowerCase();

    const isSubstitution =
      eventType.includes("substitution") ||
      eventType === "subst" ||
      providerType === "subst" ||
      detail.includes("substitution");

    if (!isSubstitution) continue;

    const providerOut =
      event.provider_data?.player;

    const providerIn =
      event.provider_data?.assist;

    const playerOutId =
      providerOut?.id ??
      event.player_out?.provider_id ??
      event.player_out?.id ??
      null;

    const playerInId =
      providerIn?.id ??
      event.player_in?.provider_id ??
      event.player_in?.id ??
      null;

    const playerOutName =
      providerOut?.name ??
      getPersonName(event.player_out);

    const playerInName =
      providerIn?.name ??
      getPersonName(event.player_in);

    const playerOut = findPlayer(
      starters,
      playerOutId,
      playerOutName
    );

    const playerIn = findPlayer(
      substitutes,
      playerInId,
      playerInName
    );

    if (!playerOut || !playerIn) continue;

    const key = String(playerIn.id);

    if (usedSubstitutes.has(key)) continue;

    usedSubstitutes.add(key);

    links.push({
      playerOut,
      playerIn,
      minute:
        event.minute ??
        event.display_minute ??
        undefined,
    });
  }

  // Fallback: use lineup substitution minutes
  // when an event cannot be matched.

  for (const playerOut of starters) {
    if (
      links.some(
        (link) => link.playerOut.id === playerOut.id
      )
    ) {
      continue;
    }

    if (playerOut.substitutedOutMinute == null) {
      continue;
    }

    const playerIn = substitutes.find(
      (player) =>
        !usedSubstitutes.has(String(player.id)) &&
        player.substitutedInMinute ===
          playerOut.substitutedOutMinute
    );

    if (!playerIn) continue;

    usedSubstitutes.add(String(playerIn.id));

    links.push({
      playerOut,
      playerIn,
      minute: playerOut.substitutedOutMinute,
    });
  }

  return links;
}

function findPlayer(
  players: LineupPlayer[],
  providerId: any,
  name: any
) {
  if (providerId != null) {
    const found = players.find(
      (player) =>
        String(player.providerId ?? "") ===
        String(providerId)
    );

    if (found) return found;
  }

  if (name) {
    const normalizedName = String(name)
      .trim()
      .toLowerCase();

    return (
      players.find(
        (player) =>
          player.name.trim().toLowerCase() ===
          normalizedName
      ) ?? null
    );
  }

  return null;
}

function getPersonName(value: any): string | null {
  if (!value) return null;

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object") {
    return value.name ?? null;
  }

  return null;
}

/* -----------------------------------------
   PLAYER TABLE
----------------------------------------- */

function PlayerTable({
  players,
  substitutionLinks,
  substitute = false,
}: {
  players: LineupPlayer[];
  substitutionLinks: SubstitutionLink[];
  substitute?: boolean;
}) {
  return (
    <View className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
      {/* Table header */}

      <View className="flex-row items-center gap-2 bg-gray-50 px-3 py-2 dark:bg-gray-800/70">
        <Text className="w-[34px] text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
          No.
        </Text>

        <Text className="min-w-0 flex-1 text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
          Player
        </Text>

        <Text className="w-[55px] text-center text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
          Position
        </Text>

        <Text className="w-[60px] text-right text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
          {substitute ? "Status" : "Change"}
        </Text>
      </View>

      {players.map((player) => {
        const substitution = substitutionLinks.find(
          (link) =>
            substitute
              ? link.playerIn.id === player.id
              : link.playerOut.id === player.id
        );

        return (
          <PlayerRow
            key={player.id}
            player={player}
            substitute={substitute}
            substitution={substitution}
          />
        );
      })}
    </View>
  );
}

/* -----------------------------------------
   PLAYER ROW
----------------------------------------- */

function PlayerRow({
  player,
  substitute,
  substitution,
}: {
  player: LineupPlayer;
  substitute: boolean;
  substitution?: SubstitutionLink;
}) {
  const playerName = player.name;

  const positionLabel =
    getPositionLabel(player.position);

  return (
    <View className="flex-row items-center gap-2 border-t border-gray-100 px-3 py-3 dark:border-gray-800">
      {/* Shirt number */}

      <View className="h-8 w-[34px] items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
        <Text className="text-xs font-extrabold text-gray-700 dark:text-gray-300">
          {player.number ?? "—"}
        </Text>
      </View>

      {/* Player */}

      <View className="min-w-0 flex-1 flex-row items-center gap-2">
        <View className="h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          {player.photo ? (
            <Image
              source={{ uri: player.photo }}
              accessibilityLabel={playerName}
              resizeMode="cover"
              className="h-8 w-8"
            />
          ) : (
            <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              {playerName.charAt(0)}
            </Text>
          )}
        </View>

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-xs font-bold text-gray-900 dark:text-white"
          >
            {playerName}
            {player.captain ? (
              <Text className="text-amber-500">
                {" "} (C)
              </Text>
            ) : null}
          </Text>

          {player.rating != null ? (
            <Text className="text-[10px] text-gray-400">
              Rating: {player.rating}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Position */}

      <Text
        numberOfLines={1}
        className="w-[55px] text-center text-[11px] font-semibold text-gray-500 dark:text-gray-400"
      >
        {positionLabel || "—"}
      </Text>

      {/* Substitution marker */}

      <View className="w-[60px] flex-row items-center justify-end">
        {substitution ? (
          substitute ? (
            <View className="flex-row items-center gap-1">
              <ArrowUpRight
                size={14}
                color="#16A34A"
              />

              <Text className="text-[10px] font-bold text-green-600 dark:text-green-400">
                #{substitution.playerOut.number ?? "?"}
              </Text>
            </View>
          ) : (
            <View className="flex-row items-center gap-1">
              <ArrowDownLeft
                size={14}
                color="#EF4444"
              />

              <Text className="text-[10px] font-bold text-red-500 dark:text-red-400">
                #{substitution.playerIn.number ?? "?"}
              </Text>
            </View>
          )
        ) : (
          <Text className="text-[10px] text-gray-300 dark:text-gray-600">
            —
          </Text>
        )}
      </View>
    </View>
  );
}

/* -----------------------------------------
   HELPERS
----------------------------------------- */

function getPositionLabel(position?: string | null) {
  if (!position) return null;

  const labels: Record<string, string> = {
    G: "GK",
    GK: "GK",
    D: "DEF",
    DF: "DEF",
    M: "MID",
    MF: "MID",
    F: "FWD",
    FW: "FWD",
    A: "FWD",
  };

  return labels[position.toUpperCase()] ?? position;
}

function NoPlayers({
  text,
}: {
  text: string;
}) {
  return (
    <View className="items-center rounded-xl bg-gray-50 px-4 py-7 dark:bg-gray-800/50">
      <Users
        size={24}
        color="#D1D5DB"
      />

      <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        {text}
      </Text>
    </View>
  );
}

function EmptyTeam({
  name,
  side,
}: {
  name: string;
  side: "home" | "away";
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <Text className="font-bold text-gray-900 dark:text-white">
        {name}
      </Text>

      <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {side === "home" ? "Home" : "Away"} lineup unavailable.
      </Text>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="gap-4">
      {[0, 1].map((team) => (
        <View
          key={team}
          className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="h-12 w-40 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-6 gap-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <View
                key={index}
                className="h-10 rounded bg-gray-100 dark:bg-gray-800"
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-12 dark:border-gray-800 dark:bg-gray-900">
      <Users
        size={40}
        color="#D1D5DB"
      />

      <Text className="mt-3 font-semibold text-gray-900 dark:text-white">
        Lineups unavailable
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        Match lineups have not been published yet.
      </Text>
    </View>
  );
}