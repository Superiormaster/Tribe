"use client";

import React from "react";

interface PremiumPriceProps {
  price: string | number;
  currency?: string;
  freeLabel?: string;
  className?: string;
}

export default function PremiumPrice({
  price,
  currency = "NGN",
  freeLabel = "Free",
  className = "",
}: PremiumPriceProps) {
  const numericPrice =
    typeof price === "number" ? price : Number(price);

  const isValidPrice =
    Number.isFinite(numericPrice) && numericPrice >= 0;

  if (!isValidPrice) {
    return (
      <span
        className={[
          "text-sm font-medium text-gray-500 dark:text-gray-400",
          className,
        ].join(" ")}
      >
        {freeLabel}
      </span>
    );
  }

  if (numericPrice === 0) {
    return (
      <span
        className={[
          "text-sm font-semibold text-green-600 dark:text-green-400",
          className,
        ].join(" ")}
      >
        {freeLabel}
      </span>
    );
  }

  const formattedPrice = new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numericPrice);

  return (
    <span
      className={[
        "text-base font-bold text-gray-900 dark:text-white",
        className,
      ].join(" ")}
    >
      {currency} {formattedPrice}
    </span>
  );
}