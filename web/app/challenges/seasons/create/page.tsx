"use client";

import { FormEvent, useState } from "react";
import { useNavigation } from "@/utils/useNavigation";
import {
  ArrowLeft,
  Check,
  Loader2,
  Plus,
  Trophy,
} from "lucide-react";

import { createSeason } from "@/lib/challenges/seasons";
import ChallengeAd from "@/components/challenges/ChallengeAd";

type SeasonFormat = "round_robin" | "swiss";
type GameType = "signal" | "memory" | "shift";

const GAME_TYPES: {
  value: GameType;
  label: string;
  description: string;
}[] = [
  {
    value: "signal",
    label: "Signal",
    description: "Reaction and timing",
  },
  {
    value: "memory",
    label: "Memory",
    description: "Pattern and recall",
  },
  {
    value: "shift",
    label: "Shift",
    description: "Board and strategy",
  },
];

type Difficulty = "easy" | "medium" | "hard";

const DIFFICULTIES: {
  value: Difficulty;
  label: string;
  description: string;
}[] = [
  {
    value: "easy",
    label: "Easy",
    description: "A more accessible competition.",
  },
  {
    value: "medium",
    label: "Medium",
    description: "A balanced competitive experience.",
  },
  {
    value: "hard",
    label: "Hard",
    description: "A tougher test of skill.",
  },
];

export default function CreateSeasonPage() {
  const { back, replace } = useNavigation();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  
  const [difficulty, setDifficulty] =
    useState<Difficulty>("medium");

  const [format, setFormat] =
    useState<SeasonFormat>("round_robin");

  const [gameTypes, setGameTypes] = useState<GameType[]>([
    "signal",
  ]);

  const [durationSeconds, setDurationSeconds] = useState("180");

  const [minPlayers, setMinPlayers] = useState("2");
  const [maxPlayers, setMaxPlayers] = useState("20");
  const [matchesPerDay, setMatchesPerDay] = useState("1");

  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");

  const [entryFee, setEntryFee] = useState("0");
  const [rewardPool, setRewardPool] = useState("0");

  const [allowDirectChallenges, setAllowDirectChallenges] =
    useState(false);

  const [oneMatchPerOpponent, setOneMatchPerOpponent] =
    useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleGameType = (gameType: GameType) => {
    setGameTypes((current) => {
      if (current.includes(gameType)) {
        /*
         * A season needs at least one game type.
         */
        if (current.length === 1) {
          return current;
        }

        return current.filter((item) => item !== gameType);
      }

      return [...current, gameType];
    });
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError(null);

    const min = Number(minPlayers);
    const max = Number(maxPlayers);
    const dailyMatches = Number(matchesPerDay);
    const duration = Number(durationSeconds);

    if (!title.trim()) {
      setError("Enter a season title.");
      return;
    }

    if (gameTypes.length === 0) {
      setError("Select at least one game.");
      return;
    }

    if (!Number.isInteger(min) || min < 1) {
      setError("Minimum players must be at least 1.");
      return;
    }

    if (!Number.isInteger(max) || max < min) {
      setError(
        "Maximum players must be greater than or equal to minimum players."
      );
      return;
    }

    if (![180, 300].includes(duration)) {
      setError("Match duration must be 3 or 5 minutes.");
      return;
    }

    if (
      !Number.isInteger(dailyMatches) ||
      dailyMatches < 1 ||
      dailyMatches > 3
    ) {
      setError("Matches per day must be between 1 and 3.");
      return;
    }

    if (!startsAt || !endsAt) {
      setError("Set both the start and end time.");
      return;
    }

    if (new Date(endsAt) <= new Date(startsAt)) {
      setError("The end time must be after the start time.");
      return;
    }

    try {
      setLoading(true);

      const season = await createSeason({
        title: title.trim(),
        description: description.trim(),
        format,
        game_types: gameTypes,
        min_players: min,
        max_players: max,
        starts_at: new Date(startsAt).toISOString(),
        ends_at: new Date(endsAt).toISOString(),
        difficulty,
        entry_fee: entryFee || "0",
        reward_pool: rewardPool || "0",
        matches_per_day: dailyMatches,
        duration_seconds: duration,
        fixture_timezone: "Africa/Lagos",
        allow_direct_challenges: allowDirectChallenges,
        one_match_per_opponent: oneMatchPerOpponent,
      });

      if (season?.id) {
        replace(`/challenges/seasons/${season.id}`);
        return;
      }

      replace("/challenges/seasons");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create the season."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-5 sm:px-6">

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={back}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-white/30">
            <Trophy className="h-4 w-4" />
            New Season
          </div>

          <div className="w-10" />
        </div>

        {/* Header */}
        <section className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-indigo-600/5 blur-3xl dark:bg-indigo-600/10" />

          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
              Head-to-Head
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              Create a season
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500 dark:text-white/40">
              Set up the competition. Once created, the server controls
              registration, fixtures, matches, results and rewards.
            </p>
          </div>
        </section>

        <div className="my-6">
          <ChallengeAd />
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">

          {/* Basic information */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Season details
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="title"
                  className="mb-2 block text-sm font-medium text-gray-700 dark:text-white/70"
                >
                  Title
                </label>

                <input
                  id="title"
                  value={title}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                  placeholder="Night Signal"
                  maxLength={200}
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-400 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-white/20 dark:focus:border-indigo-500/50 dark:focus:bg-gray-800"
                />
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="mb-2 block text-sm font-medium text-gray-700 dark:text-white/70"
                >
                  Description
                </label>

                <textarea
                  id="description"
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="A competitive season for players who want to test themselves."
                  rows={4}
                  className="w-full resize-none rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-400 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-white/20 dark:focus:border-indigo-500/50 dark:focus:bg-gray-800"
                />
              </div>
            </div>
          </section>

          {/* Game selection */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Games
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-white/35">
              Choose which games can appear in this season.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {GAME_TYPES.map((game) => {
                const selected = gameTypes.includes(game.value);

                return (
                  <button
                    key={game.value}
                    type="button"
                    onClick={() => toggleGameType(game.value)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-500/[0.09]"
                        : "border-gray-200 bg-gray-50 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {game.label}
                      </span>

                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          selected
                            ? "border-indigo-400 bg-indigo-500 text-white"
                            : "border-gray-300 text-transparent dark:border-white/15"
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-gray-500 dark:text-white/35">
                      {game.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Difficulty */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Competition difficulty
            </h2>
          
            <p className="mt-1 text-sm text-gray-500 dark:text-white/35">
              Choose the difficulty level for matches in this season.
            </p>
          
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {DIFFICULTIES.map((item) => {
                const selected = difficulty === item.value;
          
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDifficulty(item.value)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-500/[0.09]"
                        : "border-gray-200 bg-gray-50 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {item.label}
                      </span>
          
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          selected
                            ? "border-indigo-400 bg-indigo-500 text-white"
                            : "border-gray-300 text-transparent dark:border-white/15"
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    </div>
          
                    <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/35">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Format */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Competition format
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFormat("round_robin")}
                className={`rounded-2xl border p-4 text-left transition ${
                  format === "round_robin"
                    ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-500/[0.09]"
                    : "border-gray-200 bg-gray-50 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
                }`}
              >
                <p className="font-semibold text-gray-900 dark:text-white">
                  Round Robin
                </p>

                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
                  Players compete through scheduled fixtures against
                  other participants.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFormat("swiss")}
                className={`rounded-2xl border p-4 text-left transition ${
                  format === "swiss"
                    ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-500/[0.09]"
                    : "border-gray-200 bg-gray-50 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
                }`}
              >
                <p className="font-semibold text-gray-900 dark:text-white">
                  Swiss
                </p>

                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
                  Players are paired progressively according to the
                  season standings.
                </p>
              </button>
            </div>
          </section>

          {/* Players */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Players & schedule
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <NumberField
                label="Minimum players"
                value={minPlayers}
                onChange={setMinPlayers}
                min={1}
                max={10000}
              />

              <NumberField
                label="Maximum players"
                value={maxPlayers}
                onChange={setMaxPlayers}
                min={1}
                max={10000}
              />

              <NumberField
                label="Matches per day"
                value={matchesPerDay}
                onChange={setMatchesPerDay}
                min={1}
                max={3}
              />
            </div>
          </section>

          {/* Dates */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Season window
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-white/30">
              Times use your local device input and are submitted to
              the server in ISO format.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <DateField
                label="Starts"
                value={startsAt}
                onChange={setStartsAt}
              />

              <DateField
                label="Ends"
                value={endsAt}
                onChange={setEndsAt}
              />
            </div>
          </section>

          {/* Match duration */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Match duration
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-white/35">
              Set the duration for each match in this season.
            </p>

            <div className="mt-4">
              <label
                htmlFor="duration_seconds"
                className="mb-2 block text-xs font-medium text-gray-500 dark:text-white/50"
              >
                Duration per match
              </label>

              <select
                id="duration_seconds"
                name="duration_seconds"
                value={durationSeconds}
                onChange={(event) =>
                  setDurationSeconds(event.target.value)
                }
                className="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-indigo-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:border-indigo-500/50"
              >
                <option value="180">3 minutes</option>
                <option value="300">5 minutes</option>
              </select>
            </div>
          </section>

          {/* Economy */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Entry & rewards
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <MoneyField
                label="Entry fee"
                value={entryFee}
                onChange={setEntryFee}
              />

              <MoneyField
                label="Reward pool"
                value={rewardPool}
                onChange={setRewardPool}
              />
            </div>

            <p className="mt-3 text-xs leading-5 text-gray-400 dark:text-white/25">
              Currency and payment enforcement remain server-side.
              Creating a season does not bypass wallet or payment
              validation.
            </p>
          </section>

          {/* Rules */}
          <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Season rules
            </h2>

            <div className="mt-5 space-y-3">
              <Toggle
                label="Allow direct challenges"
                description="Allow eligible participants to directly challenge opponents."
                checked={allowDirectChallenges}
                onChange={setAllowDirectChallenges}
              />

              <Toggle
                label="One match per opponent"
                description="Prevent the same pair from receiving another scheduled fixture."
                checked={oneMatchPerOpponent}
                onChange={setOneMatchPerOpponent}
              />
            </div>
          </section>

          {/* Error */}
          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-600 dark:border-red-500/15 dark:bg-red-500/[0.05] dark:text-red-300">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}

            {loading ? "Creating season..." : "Create Season"}
          </button>

          <p className="text-center text-xs leading-5 text-gray-400 dark:text-white/20">
            Your season will be created in draft state. You can manage
            its lifecycle from the season dashboard.
          </p>
        </form>
      </div>
    </main>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-white/50">
        {label}
      </label>

      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-indigo-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:border-indigo-500/50"
      />
    </div>
  );
}

function MoneyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-white/50">
        {label}
      </label>

      <div className="flex overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 focus-within:border-indigo-400 dark:border-gray-700 dark:bg-gray-800 dark:focus-within:border-indigo-500/50">
        <span className="flex items-center border-r border-gray-200 px-4 text-sm text-gray-500 dark:border-gray-700 dark:text-white/35">
          TRBC
        </span>

        <input
          type="number"
          min="0"
          step="0.01"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-gray-900 outline-none dark:text-white"
        />
      </div>
    </div>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-white/50">
        {label}
      </label>

      <input
        type="datetime-local"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-indigo-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:border-indigo-500/50"
      />
    </div>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-left transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
    >
      <div>
        <p className="text-sm font-medium text-gray-800 dark:text-white/80">
          {label}
        </p>

        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/30">
          {description}
        </p>
      </div>

      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked
            ? "bg-indigo-600"
            : "bg-gray-300 dark:bg-gray-600"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </span>
    </button>
  );
}