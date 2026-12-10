import {
  Check,
  ChevronDown,
  Coins,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import { useState } from "react";

import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from "@/utils/monetization/constants/monetization";

import type { CurrencyCode } from "@/utils/monetization/formatCurrency";

interface CurrencySelectorProps {
  value?: CurrencyCode;
  onChange?: (currency: CurrencyCode) => void;
  disabled?: boolean;
  className?: string;
}

export default function CurrencySelector({
  value = DEFAULT_CURRENCY,
  onChange,
  disabled = false,
  className = "",
}: CurrencySelectorProps) {
  const [open, setOpen] = useState(false);

  const selectedCurrency =
    SUPPORTED_CURRENCIES.find(
      (currency) => currency.code === value
    ) ?? SUPPORTED_CURRENCIES[0];

  const handleSelect = (currency: CurrencyCode) => {
    if (disabled) return;

    onChange?.(currency);
    setOpen(false);
  };

  return (
    <View className={`relative ${className}`}>
      {/* Selector Button */}
      <Pressable
        disabled={disabled}
        onPress={() => setOpen((current) => !current)}
        accessibilityRole="button"
        accessibilityLabel={`Selected currency: ${selectedCurrency.code}`}
        accessibilityState={{
          disabled,
          expanded: open,
        }}
        className={[
          "h-10 flex-row items-center gap-2",
          "rounded-xl border border-gray-200 dark:border-white/[0.08]",
          "bg-white dark:bg-[#121212] px-3.5",
          disabled ? "opacity-50" : "active:bg-gray-50 dark:active:bg-[#1A1A1A]",
        ].join(" ")}
      >
        <Coins
          size={16}
          color="#CA8A04"
        />

        <Text className="text-sm font-medium text-gray-700 dark:text-white">
          {selectedCurrency.code}
        </Text>

        <ChevronDown
          size={16}
          color="#9CA3AF"
          style={{
            transform: [{ rotate: open ? "180deg" : "0deg" }],
          }}
        />
      </Pressable>

      {/* Dropdown */}
      {open && !disabled && (
        <>
          <Pressable
            className="absolute inset-0 z-40"
            onPress={() => setOpen(false)}
            accessibilityLabel="Close currency selector"
          />

          <View
            className={[
              "absolute right-0 top-12 z-50 min-w-[210px]",
              "overflow-hidden rounded-2xl",
              "border border-gray-200 dark:border-white/[0.08]",
              "bg-white dark:bg-[#121212]",
              "p-1.5",
              "shadow-2xl",
            ].join(" ")}
          >
            {SUPPORTED_CURRENCIES.map((currency) => {
              const selected = currency.code === value;

              return (
                <Pressable
                  key={currency.code}
                  onPress={() =>
                    handleSelect(currency.code)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${currency.code}, ${currency.name}`}
                  accessibilityState={{ selected }}
                  className={[
                    "flex-row items-center gap-3",
                    "rounded-xl px-3 py-2.5",
                    selected
                      ? "bg-yellow-50 dark:bg-[#FFD84D]/10"
                      : "active:bg-gray-50 dark:active:bg-white/[0.05]",
                  ].join(" ")}
                >
                  <View className="h-8 w-8 items-center justify-center rounded-lg bg-gray-100 dark:bg-white/[0.05]">
                    <Text className="text-sm font-semibold text-yellow-600 dark:text-[#FFD84D]">
                      {currency.symbol}
                    </Text>
                  </View>

                  <View className="min-w-0 flex-1">
                    <Text className="text-sm font-medium text-gray-800 dark:text-white">
                      {currency.code}
                    </Text>

                    <Text className="text-xs text-gray-500 dark:text-white/40">
                      {currency.name}
                    </Text>
                  </View>

                  {selected && (
                    <Check
                      size={16}
                      color="#CA8A04"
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