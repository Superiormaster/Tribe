// src/components/sports/MatchLineups.tsx

import React from "react";

import {
  ArrowRightLeft,
  CircleDot,
  Shirt,
  Users,
} from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

import type {
  Match,
  Player,
} from "@/utils/sports/types/sports";

interface MatchLineupsProps {
  match: Match;
  homePlayers?: Player[];
  awayPlayers?: Player[];
  homeFormation?: string;
  awayFormation?: string;
  loading?: boolean;
}

interface LineupPlayer extends Player {
  starter?: boolean;
  substitute?: boolean;
  position?: string;
  shirtNumber?: number;
}

export default function MatchLineups({
  match,
  homePlayers = [],
  awayPlayers = [],
  homeFormation,
  awayFormation,
  loading = false,
}: MatchLineupsProps) {
  if (loading) {
    return <LoadingState />;
  }

  if (
    homePlayers.length === 0 &&
    awayPlayers.length === 0
  ) {
    return <EmptyState />;
  }

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
          <Users
            size={16}
            color="#4f46e5"
          />
        </View>

        <View>
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            Match Lineups
          </Text>

          <Text className="text-sm text-gray-500 dark:text-gray-400">
            Starting XI and substitutes
          </Text>
        </View>
      </View>

      {/* Teams */}
      <View className="gap-4">
        <TeamLineup
          team={match.homeTeam}
          players={homePlayers}
          formation={homeFormation}
          side="home"
        />

        <TeamLineup
          team={match.awayTeam}
          players={awayPlayers}
          formation={awayFormation}
          side="away"
        />
      </View>
    </View>
  );
}

function TeamLineup({
  team,
  players,
  formation,
  side,
}: {
  team: Match["homeTeam"];
  players: Player[];
  formation?: string;
  side: "home" | "away";
}) {
  const lineupPlayers =
    players as LineupPlayer[];

  const starters = lineupPlayers.filter(
    (player) =>
      player.starter !== false &&
      !player.substitute
  );

  const substitutes = lineupPlayers.filter(
    (player) => player.substitute
  );

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Team header */}
      <View className="border-b border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/50">
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <View className="h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 dark:bg-gray-900">
              {team.logo ? (
                <Image
                  source={{ uri: team.logo }}
                  accessibilityLabel={team.name}
                  resizeMode="contain"
                  className="h-full w-full"
                />
              ) : (
                <Shirt
                  size={20}
                  color="#4f46e5"
                />
              )}
            </View>

            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="text-sm font-bold text-gray-900 dark:text-white"
              >
                {team.name}
              </Text>

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {side === "home" ? "Home" : "Away"}
              </Text>
            </View>
          </View>

          {formation && (
            <View className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
              <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {formation}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Starting XI */}
      <View className="p-4">
        <View className="mb-3 flex-row items-center gap-2">
          <CircleDot
            size={16}
            color="#4f46e5"
          />

          <Text className="text-sm font-bold text-gray-900 dark:text-white">
            Starting XI
          </Text>

          <Text className="text-xs text-gray-400 dark:text-gray-500">
            {starters.length}
          </Text>
        </View>

        {starters.length > 0 ? (
          <View className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
            {starters.map((player, index) => (
              <PlayerRow
                key={`${player.id}-${index}`}
                player={player}
                isLast={
                  index === starters.length - 1
                }
              />
            ))}
          </View>
        ) : (
          <NoPlayers text="Starting lineup unavailable" />
        )}

        {/* Substitutes */}
        {substitutes.length > 0 && (
          <View className="mt-6">
            <View className="mb-3 flex-row items-center gap-2">
              <ArrowRightLeft
                size={16}
                color="#9ca3af"
              />

              <Text className="text-sm font-bold text-gray-900 dark:text-white">
                Substitutes
              </Text>

              <Text className="text-xs text-gray-400 dark:text-gray-500">
                {substitutes.length}
              </Text>
            </View>

            <View className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
              {substitutes.map((player, index) => (
                <PlayerRow
                  key={`${player.id}-${index}`}
                  player={player}
                  substitute
                  isLast={
                    index === substitutes.length - 1
                  }
                />
              ))}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

function PlayerRow({
  player,
  substitute = false,
  isLast = false,
}: {
  player: LineupPlayer;
  substitute?: boolean;
  isLast?: boolean;
}) {
  const playerName =
    player.name || "Unknown player";

  return (
    <View
      className={[
        "flex-row items-center gap-3 px-3 py-3",
        !isLast
          ? "border-b border-gray-100 dark:border-gray-800"
          : "",
      ].join(" ")}
    >
      {/* Shirt number */}
      <View className="h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gray-100 dark:bg-gray-800">
        <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
          {player.shirtNumber ??
            player.number ??
            "—"}
        </Text>
      </View>

      {/* Player image */}
      <View className="h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {player.photo ? (
          <Image
            source={{ uri: player.photo }}
            accessibilityLabel={playerName}
            resizeMode="cover"
            className="h-full w-full"
          />
        ) : (
          <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            {playerName.charAt(0)}
          </Text>
        )}
      </View>

      {/* Name */}
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className={[
            "text-sm font-semibold",
            substitute
              ? "text-gray-600 dark:text-gray-400"
              : "text-gray-900 dark:text-white",
          ].join(" ")}
        >
          {playerName}
        </Text>

        {player.position && (
          <Text className="text-[11px] text-gray-400 dark:text-gray-500">
            {player.position}
          </Text>
        )}
      </View>

      {substitute && (
        <Text className="text-[10px] font-semibold uppercase text-gray-400 dark:text-gray-500">
          SUB
        </Text>
      )}
    </View>
  );
}

function NoPlayers({
  text,
}: {
  text: string;
}) {
  return (
    <View className="items-center rounded-xl bg-gray-50 px-4 py-6 dark:bg-gray-800/50">
      <Users
        size={24}
        color="#d1d5db"
      />

      <Text className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
        {text}
      </Text>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="w-full">
      {/* Header skeleton */}
      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-8 w-8 rounded-lg bg-gray-200 dark:bg-gray-800" />

        <View className="gap-2">
          <View className="h-5 w-32 rounded bg-gray-200 dark:bg-gray-800" />
          <View className="h-3 w-48 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      </View>

      {/* Team skeletons */}
      <View className="gap-4">
        {[1, 2].map((team) => (
          <View
            key={team}
            className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800"
          >
            <View className="h-20 bg-gray-100 dark:bg-gray-800" />

            <View className="gap-3 p-4">
              {Array.from({ length: 8 }).map(
                (_, index) => (
                  <View
                    key={index}
                    className="flex-row items-center gap-3"
                  >
                    <View className="h-7 w-7 rounded-md bg-gray-200 dark:bg-gray-800" />

                    <View className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-800" />

                    <View className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
                  </View>
                )
              )}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-12 dark:border-gray-800 dark:bg-gray-900">
      <Users
        size={40}
        color="#d1d5db"
      />

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-white">
        Lineups unavailable
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        Match lineups have not been published yet.
      </Text>
    </View>
  );
}