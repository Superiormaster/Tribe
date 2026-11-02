"use client";

interface ChallengePrizePoolProps {
  amount: string;
  entryFee?: string;
}

export default function ChallengePrizePool({
  amount,
  entryFee,
}: ChallengePrizePoolProps) {
  const prize = Number(amount);
  const fee = entryFee !== undefined ? Number(entryFee) : null;

  const formattedPrize = Number.isFinite(prize)
    ? prize.toLocaleString(undefined, {
        maximumFractionDigits: 2,
      })
    : amount;

  const formattedFee =
    fee !== null && Number.isFinite(fee)
      ? fee.toLocaleString(undefined, {
          maximumFractionDigits: 2,
        })
      : entryFee;

  return (
    <div className="rounded-xl bg-amber-50 p-4 dark:bg-amber-950/20">
      <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
        Prize pool
      </p>

      <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
        {formattedPrize}{" "}
        <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
          TRBC
        </span>
      </p>

      {entryFee !== undefined && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Entry: {formattedFee} TRBC
        </p>
      )}
    </div>
  );
}