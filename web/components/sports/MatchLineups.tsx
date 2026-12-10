// src/components/sports/MatchLineups.tsx

"use client";

import { useState } from "react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleDot,
  Shirt,
  Users,
  UserRound,
} from "lucide-react";

import type {
  Match,
  Player,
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
    homeTeam?.logo_url ||
    null;

  const awayLogo =
    awayTeam?.logo_url ||
    null;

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

  const selectedEvents = events;

  return (
    <section className="w-full">
      {/* Heading */}

      <div className="mb-5 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
          <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
            Match Lineups
          </h2>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Starting formations and team selections
          </p>
        </div>
      </div>

      {/* Both teams on one pitch */}

      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {homeLogo && (
              <img
                src={homeLogo}
                alt={homeName}
                className="h-6 w-6 object-contain"
              />
            )}

            <span className="truncate text-xs font-bold text-gray-800 dark:text-gray-200">
              {homeName}
            </span>
          </div>

          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            vs
          </span>

          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-xs font-bold text-gray-800 dark:text-gray-200">
              {awayName}
            </span>

            {awayLogo && (
              <img
                src={awayLogo}
                alt={awayName}
                className="h-6 w-6 object-contain"
              />
            )}
          </div>
        </div>

        <LineupPitch
          homePlayers={homePlayers}
          awayPlayers={awayPlayers}
          homeFormation={homeLineup?.formation}
          awayFormation={awayLineup?.formation}
/>
      </div>

      {/* Team tabs */}

      <div className="mb-4 grid grid-cols-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
        <button
          type="button"
          onClick={() => setActiveTeam("home")}
          className={`flex min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-bold transition ${
            activeTeam === "home"
              ? "bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          {homeLogo && (
            <img
              src={homeLogo}
              alt=""
              className="h-5 w-5 object-contain"
            />
          )}

          <span className="truncate">{homeName}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTeam("away")}
          className={`flex min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-bold transition ${
            activeTeam === "away"
              ? "bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          {awayLogo && (
            <img
              src={awayLogo}
              alt=""
              className="h-5 w-5 object-contain"
            />
          )}

          <span className="truncate">{awayName}</span>
        </button>
      </div>

      {/* Selected team's lineup */}

      {selectedLineup ? (
        <TeamLineup
          key={activeTeam}
          lineup={selectedLineup}
          team={selectedTeam}
          events={selectedEvents}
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
    </section>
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
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

      {/* Team information */}

      <div className="border-b border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/50">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-extrabold text-gray-900 dark:text-white">
              {teamName}
            </h3>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {side === "home" ? "Home team" : "Away team"}
            </p>
          </div>

          {formation && (
            <span className="shrink-0 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
              {formation}
            </span>
          )}
        </div>

        {coachName && (
          <div className="mt-3 flex items-center gap-2 border-t border-gray-200 pt-3 dark:border-gray-700">
            {coachPicture ? (
              <img
                src={coachPicture}
                alt={coachName}
                className="h-4 w-4 object-cover"
              />
            ) : (
              <UserRound className="h-4 w-4 text-gray-400" />
            )}

            <span className="text-xs text-gray-500 dark:text-gray-400">
              Coach:
            </span>

            <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
              {coachName}
            </span>
          </div>
        )}

        <div className="mt-3">
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
              isConfirmed
                ? "bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400"
                : "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400"
            }`}
          >
            {isConfirmed
              ? "Confirmed lineup"
              : "Lineup information"}
          </span>
        </div>
      </div>

      <div className="space-y-6 p-4">

        {/* Starting XI */}

        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CircleDot className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />

              <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                Starting XI
              </h4>
            </div>

            <span className="text-xs font-semibold text-gray-400">
              {starters.length} / 11 players
            </span>
          </div>

          {starters.length > 0 ? (
            <PlayerTable
              players={starters}
              substitutionLinks={substitutionLinks}
            />
          ) : (
            <NoPlayers text="Starting lineup unavailable" />
          )}
        </section>

        {/* Substitutes */}

        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-gray-400" />

              <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                Substitutes
              </h4>
            </div>

            <span className="text-xs font-semibold text-gray-400">
              {substitutes.length} players
            </span>
          </div>

          {substitutes.length > 0 ? (
            <PlayerTable
              players={substitutes}
              substitutionLinks={substitutionLinks}
              substitute
            />
          ) : (
            <NoPlayers text="Substitutes unavailable" />
          )}
        </section>
      </div>
    </div>
  );
}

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

    // Goalkeeper is always the first line.
    const goalkeeper = grouped.get(1) ?? [];

    if (goalkeeper.length) {
      lines.push({
        row: 1,
        players: goalkeeper,
      });
    }

    // Formation values define the remaining lines.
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

  const getLineAlignment = (
    count: number,
    lineIndex: number,
    totalLines: number
  ) => {
    /*
     * Formation spacing:
     *
     * 1 player: centred
     * 2 players: separated around centre
     * 3 players: central + two wider
     * 4 players: spread across the pitch
     */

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
      <div
        key={`${side}-${player.id}`}
        className="flex w-[68px] shrink-0 flex-col items-center sm:w-[78px]"
      >
        {/* Shirt number */}

        <div
          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-[11px] font-extrabold shadow-md sm:h-9 sm:w-9 sm:text-xs ${
            side === "home"
              ? "bg-blue-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {player.number ?? "—"}
        </div>

        {/* Vertical player name */}

        <span
          className="mt-2 max-h-[72px] overflow-hidden rounded bg-black/60 px-1 py-1 text-[8px] font-bold leading-tight text-white sm:text-[9px]"
          style={{
            writingMode: "vertical-rl",
            transform: "rotate(-90deg)",
          }}
        >
          {player.name}
        </span>
  
        {player.captain && (
          <span className="ml-1 text-amber-500">
            (C)
          </span>
        )}
      </div>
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

    /*
     * Home team attacks downward.
     * Away team attacks upward.
     */

    const orderedLines =
      side === "home"
        ? lines
        : [...lines].reverse();

    return (
      <div className="relative z-10 flex flex-col gap-7 py-5 sm:gap-9 sm:py-7">
        {orderedLines.map((line, index) => {
          const alignment =
            getLineAlignment(
              line.players.length,
              index,
              orderedLines.length
            );

          return (
            <div
              key={`${side}-line-${line.row}`}
              className={`flex w-full items-start ${alignment}`}
            >
              {line.players.map((player) =>
                renderPlayer(player, side)
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const homeCount = homePlayers.filter(
    (player) => player.starter
  ).length;

  const awayCount = awayPlayers.filter(
    (player) => player.starter
  ).length;

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-sm font-bold text-gray-900 dark:text-white">
          Starting formations
        </h4>

        <span className="text-xs text-gray-400">
          {homeCount + awayCount} players
        </span>
      </div>

      {/* Vertical pitch */}

      <div className="relative mx-auto w-full max-w-[500px] overflow-hidden rounded-2xl border-2 border-white/30 bg-green-700 shadow-inner">
        <div className="relative">

          {/* Pitch markings */}

          <div className="pointer-events-none absolute inset-2 opacity-60">

            {/* Outer boundary */}

            <div className="absolute inset-0 rounded-sm border border-white/60" />

            {/* Halfway line */}

            <div className="absolute left-0 right-0 top-1/2 border-t border-white/60" />

            {/* Centre circle */}

            <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60 sm:h-28 sm:w-28" />

            {/* Centre spot */}

            <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />

            {/* Home penalty area */}

            <div className="absolute left-[19%] right-[19%] top-0 h-[12%] border-x border-b border-white/60" />

            {/* Home six-yard box */}

            <div className="absolute left-[32%] right-[32%] top-0 h-[5%] border-x border-b border-white/60" />

            {/* Away penalty area */}

            <div className="absolute bottom-0 left-[19%] right-[19%] h-[12%] border-x border-t border-white/60" />

            {/* Away six-yard box */}

            <div className="absolute bottom-0 left-[32%] right-[32%] h-[5%] border-x border-t border-white/60" />
          </div>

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
        </div>
      </div>

      {/* Legend */}

      <div className="mt-3 flex flex-wrap items-center justify-center gap-5">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-blue-600" />

          <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
            Home team
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-red-600" />

          <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
            Away team
          </span>
        </div>
      </div>
    </section>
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
    <div className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
      {/* Table header */}

      <div className="grid grid-cols-[42px_minmax(0,1fr)_65px_65px] gap-2 bg-gray-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:bg-gray-800/70 dark:text-gray-500">
        <span>No.</span>
        <span>Player</span>
        <span>Position</span>
        <span className="text-right">
          {substitute ? "Status" : "Change"}
        </span>
      </div>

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
    </div>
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
    <div className="grid grid-cols-[42px_minmax(0,1fr)_65px_65px] items-center gap-2 border-t border-gray-100 px-3 py-3 first:border-t-0 dark:border-gray-800">
      {/* Shirt number */}

      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-xs font-extrabold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
        {player.number ?? "—"}
      </div>

      {/* Player */}

      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          {player.photo ? (
            <img
              src={player.photo}
              alt={playerName}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              {playerName.charAt(0)}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-gray-900 dark:text-white">
            {playerName}
            {player.captain && (
              <span className="ml-1 text-amber-500">
                (C)
              </span>
            )}
          </p>

          {player.rating != null && (
            <p className="text-[10px] text-gray-400">
              Rating: {player.rating}
            </p>
          )}
        </div>
      </div>

      {/* Position */}

      <span className="text-center text-[11px] font-semibold text-gray-500 dark:text-gray-400">
        {positionLabel || "—"}
      </span>

      {/* Substitution marker */}

      <div className="flex justify-end">
        {substitution ? (
          substitute ? (
            <div
              className="flex items-center gap-1 text-[10px] font-bold text-green-600 dark:text-green-400"
              title={`Replaced number ${substitution.playerOut.number ?? "?"}`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              #{substitution.playerOut.number ?? "?"}
            </div>
          ) : (
            <div
              className="flex items-center gap-1 text-[10px] font-bold text-red-500 dark:text-red-400"
              title={`Replaced by number ${substitution.playerIn.number ?? "?"}`}
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              #{substitution.playerIn.number ?? "?"}
            </div>
          )
        ) : (
          <span className="text-[10px] text-gray-300 dark:text-gray-600">
            —
          </span>
        )}
      </div>
    </div>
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
    <div className="rounded-xl bg-gray-50 px-4 py-7 text-center dark:bg-gray-800/50">
      <Users className="mx-auto h-6 w-6 text-gray-300 dark:text-gray-600" />

      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        {text}
      </p>
    </div>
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
    <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <h3 className="font-bold text-gray-900 dark:text-white">
        {name}
      </h3>

      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {side === "home" ? "Home" : "Away"} lineup unavailable.
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {[0, 1].map((team) => (
        <div
          key={team}
          className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="h-12 w-40 rounded bg-gray-200 dark:bg-gray-800" />

          <div className="mt-6 space-y-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="h-10 rounded bg-gray-100 dark:bg-gray-800"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-6 py-12 text-center dark:border-gray-800 dark:bg-gray-900">
      <Users className="mx-auto h-10 w-10 text-gray-300 dark:text-gray-600" />

      <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
        Lineups unavailable
      </h3>

      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Match lineups have not been published yet.
      </p>
    </div>
  );
}