"use client";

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
} from "lucide-react";
import AppLink from "@/components/AppLink";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import SportsAd from "@/components/sports/SportsAd";
import SportsHeader from "@/components/sports/SportsHeader";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsSidebar from "@/components/sports/SportsSidebar";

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
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

function formatValue(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") {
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
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
      <div className="mb-3 flex items-center justify-between text-sm text-slate-400">
        <span>{label}</span>
        <span className="text-blue-400">{icon}</span>
      </div>

      <p className="text-2xl font-bold text-white">
        {formatValue(value)}
      </p>
    </div>
  );
}

export default function PlayerDetailPage() {
  const params = useParams<{ id: string }>();
  const playerId = params?.id;

  const [player, setPlayer] = useState<PlayerProfile | null>(null);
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
            playerId,
          )}/`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal,
            cache: "no-store",
          },
        );

        const payload = (await response.json()) as
          | PlayerDetailResponse
          | { detail?: string };

        if (!response.ok) {
          const message =
            "detail" in payload && payload.detail
              ? payload.detail
              : "Unable to load this player.";

          throw new Error(message);
        }

        if (!("result" in payload) || !payload.result) {
          throw new Error("The server returned an invalid player response.");
        }
        console.log("player detail", payload)

        setPlayer(payload.result);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading the player.",
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [playerId],
  );

  useEffect(() => {
    const controller = new AbortController();

    void fetchPlayer(controller.signal);

    return () => controller.abort();
  }, [fetchPlayer]);

  const statistics = player?.statistics ?? [];

  const totalGoals = statistics.reduce(
    (total, item) => total + (item.goals ?? 0),
    0,
  );

  const totalAssists = statistics.reduce(
    (total, item) => total + (item.assists ?? 0),
    0,
  );

  const totalAppearances = statistics.reduce(
    (total, item) => total + (item.appearances ?? 0),
    0,
  );

  const totalMinutes = statistics.reduce(
    (total, item) => total + (item.minutes ?? 0),
    0,
  );

  return (
    <div className="min-h-screen bg-[#080d18] text-white">
      <SportsHeader
        title="Player details"
        subtitle="Explore players and player information"
      />

      <SportsMobileNav />

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 pb-24 pt-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-6">
        <aside className="hidden lg:block">
          <SportsSidebar />
        </aside>

        <main className="min-w-0">
          <div className="mb-5">
            <AppLink
              href="/sports/players"
              className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to players
            </AppLink>
          </div>

          <SportsAd />

          {loading && (
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
              <RefreshCw
                className="mx-auto mb-3 animate-spin text-blue-400"
                size={28}
              />
              <p className="text-slate-300">Loading player profile...</p>
            </div>
          )}

          {!loading && error && (
            <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-6">
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 shrink-0 text-red-400"
                  size={22}
                />

                <div className="min-w-0">
                  <h1 className="font-semibold text-white">
                    Could not load player
                  </h1>

                  <p className="mt-1 text-sm text-slate-400">{error}</p>

                  <button
                    type="button"
                    onClick={() => void fetchPlayer()}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                  >
                    <RefreshCw size={15} />
                    Try again
                  </button>
                </div>
              </div>
            </div>
          )}

          {!loading && !error && player && (
            <>
              <section className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#14213b] to-[#0c1220]">
                <div className="h-1.5 bg-blue-500" />

                <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:p-7">
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05]">
                    {player.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={player.photo_url}
                        alt={player.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-3xl font-bold text-blue-300">
                        {getInitials(player.name)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {player.position && (
                        <span className="rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
                          {player.position}
                        </span>
                      )}

                      {player.injured && (
                        <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-300">
                          Injured
                        </span>
                      )}
                    </div>

                    <h1 className="text-2xl font-bold sm:text-3xl">
                      {player.name}
                    </h1>

                    {(player.firstname || player.lastname) && (
                      <p className="mt-1 text-sm text-slate-400">
                        {[player.firstname, player.lastname]
                          .filter(Boolean)
                          .join(" ")}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
                      {player.nationality && (
                        <span className="inline-flex items-center gap-2">
                          <MapPin size={15} className="text-blue-400" />
                          {player.nationality}
                        </span>
                      )}

                      {player.age != null && (
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays
                            size={15}
                            className="text-blue-400"
                          />
                          {player.age} years
                        </span>
                      )}

                      {player.number != null && (
                        <span className="inline-flex items-center gap-2">
                          <Shield size={15} className="text-blue-400" />
                          No. {player.number}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard
                  label="Appearances"
                  value={totalAppearances}
                  icon={<UserRound size={17} />}
                />

                <StatCard
                  label="Goals"
                  value={totalGoals}
                  icon={<Goal size={17} />}
                />

                <StatCard
                  label="Assists"
                  value={totalAssists}
                  icon={<Trophy size={17} />}
                />

                <StatCard
                  label="Minutes"
                  value={totalMinutes.toLocaleString()}
                  icon={<CalendarDays size={17} />}
                />
              </section>

              <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <h2 className="text-lg font-semibold">Player information</h2>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InfoRow label="Full name" value={player.name} />
                  <InfoRow
                    label="Nationality"
                    value={player.nationality}
                  />
                  <InfoRow label="Position" value={player.position} />
                  <InfoRow label="Age" value={player.age} />
                  <InfoRow
                    label="Date of birth"
                    value={formatDate(player.birth_date)}
                  />
                  <InfoRow label="Birth place" value={player.birth_place} />
                  <InfoRow
                    label="Birth country"
                    value={player.birth_country}
                  />
                  <InfoRow label="Height" value={player.height} />
                  <InfoRow label="Weight" value={player.weight} />
                </div>
              </section>

              <section className="mt-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      Season statistics
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Performance by team and season
                    </p>
                  </div>

                  <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-slate-300">
                    {statistics.length}{" "}
                    {statistics.length === 1 ? "record" : "records"}
                  </span>
                </div>

                {statistics.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-slate-400">
                    No season statistics are available for this player.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {statistics.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                      >
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-white">
                              {item.team_name || "Team"}
                            </h3>

                            <p className="mt-1 text-sm text-slate-400">
                              Season {formatValue(item.season)}
                            </p>
                          </div>

                          {item.rating != null && (
                            <span className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold text-emerald-300">
                              Rating {item.rating}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                          <MiniStat
                            label="Appearances"
                            value={item.appearances}
                          />
                          <MiniStat label="Goals" value={item.goals} />
                          <MiniStat label="Assists" value={item.assists} />
                          <MiniStat label="Minutes" value={item.minutes} />
                          <MiniStat label="Shots" value={item.shots} />
                          <MiniStat label="Passes" value={item.passes} />
                          <MiniStat label="Duels won" value={item.duels} />
                          <MiniStat label="Dribbles" value={item.dribbles} />
                          <MiniStat label="Fouls" value={item.fouls} />
                          <MiniStat label="Tackles" value={item.tackles} />
                          <MiniStat label="Yellow cards" value={item.yellow_cards} />
                          <MiniStat label="Red cards" value={item.red_cards} />
                          <MiniStat label="Penalties" value={item.penalties} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <SportsAd />
            </>
          )}
        </main>
      </div>
    </div>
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
    <div className="border-b border-white/[0.07] pb-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-200">
        {formatValue(value)}
      </p>
    </div>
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
    <div className="rounded-lg bg-black/20 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-200">
        {formatValue(value)}
      </p>
    </div>
  );
}