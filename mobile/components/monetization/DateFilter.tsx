import {
  CalendarDays,
  ChevronDown,
  Check,
} from "lucide-react-native";

import { useState } from "react";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  REVENUE_PERIODS,
  type RevenuePeriod,
} from "@/utils/monetization/constants/monetization";

interface DateFilterProps {
  value?: RevenuePeriod;
  onChange?: (period: RevenuePeriod) => void;
  disabled?: boolean;
  className?: string;
}

export default function DateFilter({
  value = "30d",
  onChange,
  disabled = false,
  className = "",
}: DateFilterProps) {
  const [open, setOpen] = useState(false);

  const selectedPeriod =
    REVENUE_PERIODS.find(
      (period) => period.key === value
    ) ??
    REVENUE_PERIODS.find(
      (period) => period.key === "30d"
    )!;

  const handleSelect = (period: RevenuePeriod) => {
    if (disabled) return;

    onChange?.(period);
    setOpen(false);
  };

  return (
    <View className={`relative ${className}`}>
      {/* Filter Button */}
      <Pressable
        disabled={disabled}
        onPress={() => setOpen((current) => !current)}
        accessibilityRole="button"
        accessibilityLabel={`Date range: ${selectedPeriod.label}`}
        accessibilityState={{
          disabled,
          expanded: open,
        }}
        className={[
          "h-10 flex-row items-center gap-2",
          "rounded-xl border border-white/[0.08]",
          "bg-[#121212] px-3.5",
          disabled
            ? "opacity-50"
            : "active:border-[#FFD84D]/30 active:bg-[#1A1A1A]",
        ].join(" ")}
      >
        <CalendarDays
          size={16}
          color="#FFD84D"
        />

        <Text className="text-sm font-medium text-white">
          {selectedPeriod.label}
        </Text>

        <ChevronDown
          size={16}
          color="#FFFFFF66"
          style={{
            transform: [
              { rotate: open ? "180deg" : "0deg" },
            ],
          }}
        />
      </Pressable>

      {/* Dropdown */}
      {open && !disabled && (
        <>
          <Pressable
            className="absolute inset-0 z-40"
            onPress={() => setOpen(false)}
            accessibilityLabel="Close date filter"
          />

          <View
            className={[
              "absolute right-0 top-12 z-50 min-w-[150px]",
              "overflow-hidden rounded-2xl",
              "border border-white/[0.08]",
              "bg-[#121212]",
              "p-1.5",
              "shadow-2xl",
            ].join(" ")}
          >
            {REVENUE_PERIODS.map((period) => {
              const selected = period.key === value;

              return (
                <Pressable
                  key={period.key}
                  onPress={() =>
                    handleSelect(period.key)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={period.label}
                  accessibilityState={{ selected }}
                  className={[
                    "flex-row items-center justify-between",
                    "rounded-xl px-3 py-2.5",
                    selected
                      ? "bg-[#FFD84D]/10"
                      : "active:bg-white/[0.05]",
                  ].join(" ")}
                >
                  <Text
                    className={[
                      "text-sm",
                      selected
                        ? "text-[#FFD84D]"
                        : "text-white/70",
                    ].join(" ")}
                  >
                    {period.label}
                  </Text>

                  {selected && (
                    <Check
                      size={16}
                      color="#FFD84D"
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}