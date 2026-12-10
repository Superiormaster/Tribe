"use client";

interface CreatorPremiumStatsProps {
  totalPremiums: number;
  publishedPremiums: number;
  totalSales: number;
  totalRevenue: string | number;
  totalTRBCRevenue?: string | number;
  currency?: string;
  loading?: boolean;
}

interface StatItemProps {
label: string;
value: string | number;
}

function StatItem({ label, value }: StatItemProps) {
return (
<div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-800">
<p className="text-xs font-medium text-gray-500 dark:text-gray-400">
{label}
</p>

  <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
    {value}
  </p>
</div>

);
}

export default function CreatorPremiumStats({
  totalPremiums,
  publishedPremiums,
  totalSales,
  totalRevenue,
  totalTRBCRevenue = "0",
  currency = "",
  loading = false,
}: CreatorPremiumStatsProps) {
if (loading) {
return (
<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
{Array.from({ length: 4 }).map((_, index) => (
<div
key={index}
className="h-24 animate-pulse rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-800"
/>
))}
</div>
);
}

const formattedRevenue =
typeof totalRevenue === "number"
? totalRevenue.toLocaleString()
: Number(totalRevenue || 0).toLocaleString();

const formattedTRBCRevenue =
  Number(totalTRBCRevenue || 0).toLocaleString(
    undefined,
    {
      maximumFractionDigits: 8,
    }
  );

return (
<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
<StatItem
label="Premiums"
value={totalPremiums}
/>

  <StatItem
    label="Published"
    value={publishedPremiums}
  />

  <StatItem
    label="Sales"
    value={totalSales}
  />

  <StatItem
    label="Revenue"
    value={`${currency ? `${currency} ` : ""}${formattedRevenue}`}
  />
  
  <StatItem
    label="TRBC Earned"
    value={`${formattedTRBCRevenue} TRBC`}
  />
</div>

);
}