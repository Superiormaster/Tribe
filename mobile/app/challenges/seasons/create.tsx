import { useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import {
  ArrowLeft,
  Check,
  Plus,
  Trophy,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import { createSeason } from "@/lib/challenges/seasons";

import ChallengeAd from "@/components/challenges/ChallengeAd";

type SeasonFormat = "round_robin" | "swiss";
type GameType = "signal" | "memory" | "shift";
type Difficulty = "easy" | "medium" | "hard";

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

type DatePickerTarget = "starts" | "ends";

function formatDateTimeLocal(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

function parseLocalDate(value: string): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unable to create the season.";
}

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

  const [datePickerTarget, setDatePickerTarget] =
    useState<DatePickerTarget | null>(null);

  // -------------------------------------------------
  // GAME TYPE SELECTION
  // -------------------------------------------------

  const toggleGameType = (gameType: GameType) => {
    setGameTypes((current) => {
      if (current.includes(gameType)) {
        // A season needs at least one game type.
        if (current.length === 1) {
          return current;
        }

        return current.filter((item) => item !== gameType);
      }

      return [...current, gameType];
    });
  };

  // -------------------------------------------------
  // DATE PICKER
  // -------------------------------------------------

  const openDatePicker = (target: DatePickerTarget) => {
    setDatePickerTarget(target);
  };

  const handleDateChange = (
    event: { type?: string },
    selectedDate?: Date
  ) => {
    if (event.type === "dismissed") {
      setDatePickerTarget(null);
      return;
    }

    if (!selectedDate || !datePickerTarget) {
      setDatePickerTarget(null);
      return;
    }

    const formatted = formatDateTimeLocal(selectedDate);

    if (datePickerTarget === "starts") {
      setStartsAt(formatted);
    } else {
      setEndsAt(formatted);
    }

    setDatePickerTarget(null);
  };

  // -------------------------------------------------
  // FORM SUBMISSION
  // -------------------------------------------------

  const handleSubmit = async () => {
    if (loading) {
      return;
    }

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

    const startDate = parseLocalDate(startsAt);
    const endDate = parseLocalDate(endsAt);

    if (!startDate || !endDate) {
      setError("Enter valid start and end dates.");
      return;
    }

    if (endDate <= startDate) {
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
        starts_at: startDate.toISOString(),
        ends_at: endDate.toISOString(),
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
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------
  // MAIN SCREEN
  // -------------------------------------------------

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 64,
      }}
    >
      <View className="w-full max-w-3xl self-center">

        {/* Navigation */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
          >
            <ArrowLeft size={20} color="#6B7280" />
          </Pressable>

          <View className="flex-row items-center gap-2">
            <Trophy size={16} color="#9CA3AF" />

            <Text className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-white/30">
              New Season
            </Text>
          </View>

          <View className="w-10" />
        </View>

        {/* Header */}
        <View className="mt-6 overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Head-to-Head
          </Text>

          <Text className="mt-3 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Create a season
          </Text>

          <Text className="mt-3 text-sm leading-6 text-gray-500 dark:text-white/40">
            Set up the competition. Once created, the server controls
            registration, fixtures, matches, results and rewards.
          </Text>
        </View>

        {/* Advertisement */}
        <View className="my-6">
          <ChallengeAd />
        </View>

        <View className="mt-6 gap-5">

          {/* Basic information */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Season details
            </Text>

            <View className="mt-5 gap-4">
              <View>
                <FieldLabel>Title</FieldLabel>

                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Night Signal"
                  placeholderTextColor="#9CA3AF"
                  maxLength={200}
                  className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </View>

              <View>
                <FieldLabel>Description</FieldLabel>

                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="A competitive season for players who want to test themselves."
                  placeholderTextColor="#9CA3AF"
                  multiline
                  textAlignVertical="top"
                  numberOfLines={4}
                  className="min-h-28 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </View>
            </View>
          </View>

          {/* Game selection */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Games
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-white/35">
              Choose which games can appear in this season.
            </Text>

            <View className="mt-4 gap-3">
              {GAME_TYPES.map((game) => {
                const selected = gameTypes.includes(game.value);

                return (
                  <SelectionCard
                    key={game.value}
                    selected={selected}
                    title={game.label}
                    description={game.description}
                    onPress={() => toggleGameType(game.value)}
                  />
                );
              })}
            </View>
          </View>

          {/* Difficulty */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Competition difficulty
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-white/35">
              Choose the difficulty level for matches in this season.
            </Text>

            <View className="mt-4 gap-3">
              {DIFFICULTIES.map((item) => (
                <SelectionCard
                  key={item.value}
                  selected={difficulty === item.value}
                  title={item.label}
                  description={item.description}
                  onPress={() => setDifficulty(item.value)}
                />
              ))}
            </View>
          </View>

          {/* Format */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Competition format
            </Text>

            <View className="mt-4 gap-3">
              <SelectionCard
                selected={format === "round_robin"}
                title="Round Robin"
                description="Players compete through scheduled fixtures against other participants."
                onPress={() => setFormat("round_robin")}
              />

              <SelectionCard
                selected={format === "swiss"}
                title="Swiss"
                description="Players are paired progressively according to the season standings."
                onPress={() => setFormat("swiss")}
              />
            </View>
          </View>

          {/* Players */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Players & schedule
            </Text>

            <View className="mt-5 gap-4">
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
            </View>
          </View>

          {/* Dates */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Season window
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/30">
              Select the start and end date and time. Times are
              submitted to the server in ISO format.
            </Text>

            <View className="mt-5 gap-4">
              <DateField
                label="Starts"
                value={startsAt}
                onPress={() => openDatePicker("starts")}
              />

              <DateField
                label="Ends"
                value={endsAt}
                onPress={() => openDatePicker("ends")}
              />
            </View>
          </View>

          {/* Date picker */}
          {datePickerTarget && (
            <DateTimePicker
              value={
                parseLocalDate(
                  datePickerTarget === "starts"
                    ? startsAt
                    : endsAt
                ) ?? new Date()
              }
              mode="datetime"
              display="default"
              onChange={handleDateChange}
            />
          )}

          {/* Match duration */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Match duration
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-white/35">
              Set the duration for each match in this season.
            </Text>

            <View className="mt-4 gap-3">
              <SelectionCard
                selected={durationSeconds === "180"}
                title="3 minutes"
                description="A shorter match duration."
                onPress={() => setDurationSeconds("180")}
              />

              <SelectionCard
                selected={durationSeconds === "300"}
                title="5 minutes"
                description="A longer match duration."
                onPress={() => setDurationSeconds("300")}
              />
            </View>
          </View>

          {/* Economy */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Entry & rewards
            </Text>

            <View className="mt-5 gap-4">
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
            </View>

            <Text className="mt-3 text-xs leading-5 text-gray-400 dark:text-white/25">
              Currency and payment enforcement remain server-side.
              Creating a season does not bypass wallet or payment
              validation.
            </Text>
          </View>

          {/* Rules */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Season rules
            </Text>

            <View className="mt-5 gap-4">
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
            </View>
          </View>

          {/* Error */}
          {error && (
            <View className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-500/15 dark:bg-red-500/[0.05]">
              <Text className="text-sm leading-6 text-red-600 dark:text-red-300">
                {error}
              </Text>
            </View>
          )}

          {/* Submit */}
          <Pressable
            onPress={handleSubmit}
            disabled={loading}
            className={`min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 ${
              loading ? "opacity-50" : "active:bg-indigo-700"
            }`}
          >
            {loading ? (
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />
            ) : (
              <Plus size={16} color="#FFFFFF" />
            )}

            <Text className="text-sm font-semibold text-white">
              {loading ? "Creating season..." : "Create Season"}
            </Text>
          </Pressable>

          <Text className="text-center text-xs leading-5 text-gray-400 dark:text-white/20">
            Your season will be created in draft state. You can manage
            its lifecycle from the season dashboard.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

// -------------------------------------------------
// SHARED FIELD COMPONENTS
// -------------------------------------------------

function FieldLabel({ children }: { children: string }) {
  return (
    <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-white/70">
      {children}
    </Text>
  );
}

function SelectionCard({
  selected,
  title,
  description,
  onPress,
}: {
  selected: boolean;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-2xl border p-4 ${
        selected
          ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-500/[0.09]"
          : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
      }`}
    >
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 font-semibold text-gray-900 dark:text-white">
          {title}
        </Text>

        <View
          className={`h-5 w-5 items-center justify-center rounded-full border ${
            selected
              ? "border-indigo-500 bg-indigo-500"
              : "border-gray-300 dark:border-white/15"
          }`}
        >
          {selected && <Check size={12} color="#FFFFFF" />}
        </View>
      </View>

      <Text className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/35">
        {description}
      </Text>
    </Pressable>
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
    <View>
      <FieldLabel>{label}</FieldLabel>

      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        maxLength={String(max).length}
        className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        placeholder={`${min}`}
        placeholderTextColor="#9CA3AF"
      />
    </View>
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
    <View>
      <FieldLabel>{label}</FieldLabel>

      <View className="flex-row overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
        <View className="items-center justify-center border-r border-gray-200 px-4 dark:border-gray-700">
          <Text className="text-sm text-gray-500 dark:text-white/35">
            TRBC
          </Text>
        </View>

        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          className="min-w-0 flex-1 px-4 py-3 text-sm text-gray-900 dark:text-white"
          placeholder="0"
          placeholderTextColor="#9CA3AF"
        />
      </View>
    </View>
  );
}

function DateField({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  const date = parseLocalDate(value);

  const displayValue = date
    ? date.toLocaleString()
    : "Select date and time";

  return (
    <View>
      <FieldLabel>{label}</FieldLabel>

      <Pressable
        onPress={onPress}
        className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-4 dark:border-gray-700 dark:bg-gray-800"
      >
        <Text
          className={`text-sm ${
            date
              ? "text-gray-900 dark:text-white"
              : "text-gray-400 dark:text-white/30"
          }`}
        >
          {displayValue}
        </Text>
      </Pressable>
    </View>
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
    <View className="flex-row items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
      <View className="flex-1">
        <Text className="text-sm font-medium text-gray-800 dark:text-white/80">
          {label}
        </Text>

        <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/30">
          {description}
        </Text>
      </View>

      <Switch
        value={checked}
        onValueChange={onChange}
        trackColor={{
          false: "#D1D5DB",
          true: "#4F46E5",
        }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}