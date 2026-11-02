import type { WithdrawalStatus } from "@/utils/monetization/types/monetization";

interface WithdrawalStatusBadgeProps {
  status: WithdrawalStatus | string;
}

const STATUS_STYLES: Record<string, string> = {
  pending:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",

  under_review:
    "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",

  approved:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-400",

  processing:
    "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-400",

  completed:
    "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-400",

  rejected:
    "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-400",

  failed:
    "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-400",

  cancelled:
    "bg-gray-100 text-gray-700 dark:bg-gray-500/15 dark:text-gray-400",
};

function formatStatus(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function WithdrawalStatusBadge({
  status,
}: WithdrawalStatusBadgeProps) {
  const normalizedStatus = status.toLowerCase();

  const styles =
    STATUS_STYLES[normalizedStatus] ??
    "bg-gray-100 text-gray-700 dark:bg-gray-500/15 dark:text-gray-400";

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${styles}`}
    >
      {formatStatus(status)}
    </span>
  );
}