import { useState } from "react";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  ChevronDown,
  Check,
} from "lucide-react-native";

import type {
  ChallengeDifficulty,
  ChallengeType,
} from "@/utils/types/challenges";

interface ChallengeFiltersProps {
  status?: "all" | "upcoming" | "live";
  type?: ChallengeType | "all";
  difficulty?: ChallengeDifficulty | "all";
  onStatusChange?: (value: "all" | "upcoming" | "live") => void;
  onTypeChange?: (value: ChallengeType | "all") => void;
  onDifficultyChange?: (
    value: ChallengeDifficulty | "all"
  ) => void;
}

const types: Array<{
  value: ChallengeType;
  label: string;
}> = [
  { value: "football", label: "Football" },
  { value: "trivia", label: "Trivia" },
  { value: "head_to_head", label: "Head to Head" },
  { value: "news", label: "News" },
  { value: "entertainment", label: "Entertainment" },
  { value: "tech", label: "Tech" },
  { value: "finance", label: "Finance" },
  { value: "general", label: "General" },
];

type FilterOption<T extends string> = {
  value: T;
  label: string;
};

const statusOptions: FilterOption<
  "all" | "upcoming" | "live"
>[] = [
  { value: "all", label: "All challenges" },
  { value: "upcoming", label: "Upcoming" },
  { value: "live", label: "Live" },
];

const difficultyOptions: FilterOption<
  ChallengeDifficulty | "all"
>[] = [
  { value: "all", label: "All difficulties" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

interface FilterDropdownProps<T extends string> {
  label: string;
  value: T;
  options: FilterOption<T>[];
  onChange?: (value: T) => void;
}

function FilterDropdown<T extends string>({
  label,
  value,
  options,
  onChange,
}: FilterDropdownProps<T>) {
  const [open, setOpen] = useState(false);

  const selected =
    options.find((option) => option.value === value) ??
    options[0];

  return (
    <View className="flex-1">
      <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {label}
      </Text>

      <View className="relative z-20">
        <Pressable
          onPress={() => setOpen((current) => !current)}
          className="h-11 flex-row items-center justify-between rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-700 dark:bg-gray-900"
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${selected.label}`}
          accessibilityState={{ expanded: open }}
        >
          <Text
            numberOfLines={1}
            className="flex-1 text-sm font-medium text-gray-900 dark:text-white"
          >
            {selected.label}
          </Text>

          <ChevronDown
            size={16}
            color="#9CA3AF"
          />
        </Pressable>

        {open && (
          <>
            <Pressable
              onPress={() => setOpen(false)}
              className="absolute -left-4 -right-4 -top-4 -bottom-4 z-10"
            />

            <View className="absolute left-0 right-0 top-12 z-20 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900">
              {options.map((option) => {
                const isSelected = option.value === value;

                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onChange?.(option.value);
                      setOpen(false);
                    }}
                    className={[
                      "min-h-11 flex-row items-center justify-between px-3 py-3",
                      isSelected
                        ? "bg-indigo-50 dark:bg-indigo-500/10"
                        : "bg-white dark:bg-gray-900",
                    ].join(" ")}
                  >
                    <Text
                      className={[
                        "text-sm",
                        isSelected
                          ? "font-semibold text-indigo-600 dark:text-indigo-400"
                          : "font-medium text-gray-700 dark:text-gray-300",
                      ].join(" ")}
                    >
                      {option.label}
                    </Text>

                    {isSelected && (
                      <Check
                        size={16}
                        color="#6366F1"
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </View>
    </View>
  );
}

export default function ChallengeFilters({
  status = "all",
  type = "all",
  difficulty = "all",
  onStatusChange,
  onTypeChange,
  onDifficultyChange,
}: ChallengeFiltersProps) {
  const typeOptions: FilterOption<ChallengeType | "all">[] = [
    { value: "all", label: "All types" },
    ...types,
  ];

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <View className="gap-4">
        <FilterDropdown
          label="Status"
          value={status}
          options={statusOptions}
          onChange={onStatusChange}
        />

        <FilterDropdown
          label="Type"
          value={type}
          options={typeOptions}
          onChange={onTypeChange}
        />

        <FilterDropdown
          label="Difficulty"
          value={difficulty}
          options={difficultyOptions}
          onChange={onDifficultyChange}
        />
      </View>
    </View>
  );
}