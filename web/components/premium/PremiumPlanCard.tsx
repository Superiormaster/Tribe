"use client";

import type { PremiumPlan } from "@/lib/premium/types";
import PremiumPlanFeatures from "./PremiumPlanFeatures";
import PremiumSubscribeButton from "./PremiumSubscribeButton";

interface PremiumPlanCardProps {
plan: PremiumPlan;
onSubscribe: (planId: number) => void;
loading?: boolean;
disabled?: boolean;
hasPremium?: boolean;
highlighted?: boolean;
className?: string;
}

export default function PremiumPlanCard({
plan,
onSubscribe,
loading = false,
disabled = false,
hasPremium = false,
highlighted = false,
className = "",
}: PremiumPlanCardProps) {
const formattedPrice = (() => {
const amount = Number(plan.price);

if (!Number.isFinite(amount)) {
  return `${plan.currency} ${plan.price}`;
}

try {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: plan.currency,
    maximumFractionDigits: 2,
  }).format(amount);
} catch {
  return `${plan.currency} ${amount.toLocaleString()}`;
}

})();

const billingLabel =
plan.billing_period === "yearly" ? "per year" : "per month";

return (
<article
className={[
"relative flex h-full flex-col rounded-2xl border p-5 transition",
"bg-white text-gray-900 dark:bg-gray-900 dark:text-white",
highlighted
? "border-indigo-500 ring-2 ring-indigo-500/20"
: "border-gray-200 dark:border-gray-700",
className,
].join(" ")}
>
{highlighted && (
<span className="absolute right-4 top-4 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
Recommended
</span>
)}

  <div className="mb-5">
    <h3 className="pr-24 text-xl font-bold">{plan.name}</h3>

    {plan.description && (
      <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
        {plan.description}
      </p>
    )}
  </div>

  <div className="mb-6">
    <p className="text-3xl font-extrabold tracking-tight">
      {formattedPrice}
    </p>
    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
      {billingLabel}
    </p>
  </div>

  <div className="mb-6 flex-1">
    <PremiumPlanFeatures
      features={plan.features}
      title="What's included"
    />
  </div>

  <PremiumSubscribeButton
    onClick={() => onSubscribe(plan.id)}
    loading={loading}
    disabled={disabled}
    hasPremium={hasPremium}
    className="w-full"
  />
</article>

);
}