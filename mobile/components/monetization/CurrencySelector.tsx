import { Check, ChevronDown, Coins } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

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
      {/* Selected Currency */}
      <Pressable
        disabled={disabled}
        onPress={() => setOpen((current) => !current)}
        className={[
          "h-10 flex-row items-center gap-2",
          "rounded-xl border border-white/[0.08]",
          "bg-[#121212] px-3.5",
          disabled ? "opacity-50" : "",
        ].join(" ")}
      >
        <Coins
          size={16}
          color="#FFD84D"
        />

        <Text className="text-sm font-medium text-white">
          {selectedCurrency.code}
        </Text>

        <ChevronDown
          size={16}
          color="rgba(255,255,255,0.4)"
          style={{
            transform: [
              {
                rotate: open ? "180deg" : "0deg",
              },
            ],
          }}
        />
      </Pressable>

      {/* Dropdown */}
      {open && !disabled && (
        <View
          className={[
            "absolute right-0 top-12 z-50",
            "min-w-[210px]",
            "overflow-hidden rounded-2xl",
            "border border-white/[0.08]",
            "bg-[#121212]",
            "p-1.5",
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
                className={[
                  "w-full flex-row items-center gap-3",
                  "rounded-xl px-3 py-2.5",
                  selected
                    ? "bg-[#FFD84D]/10"
                    : "active:bg-white/[0.05]",
                ].join(" ")}
              >
                {/* Currency Symbol */}
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05]">
                  <Text className="text-sm font-semibold text-[#FFD84D]">
                    {currency.symbol}
                  </Text>
                </View>

                {/* Currency Details */}
                <View className="min-w-0 flex-1">
                  <Text className="text-sm font-medium text-white">
                    {currency.code}
                  </Text>

                  <Text className="mt-0.5 text-xs text-white/40">
                    {currency.name}
                  </Text>
                </View>

                {/* Selected Indicator */}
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
      )}
    </View>
  );
}