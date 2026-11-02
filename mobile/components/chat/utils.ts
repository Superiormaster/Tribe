export default function formatMessageDate(
  dateStr?: string
) {
  if (!dateStr) return "Today";

  const date = new Date(dateStr);
  const now = new Date();

  const msgDateUTC = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  const todayUTC = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const diffDays = Math.floor(
    (todayUTC - msgDateUTC) /
      (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) {
    return "Today";
  }

  if (diffDays === 1) {
    return "Yesterday";
  }

  return date.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year:
      date.getFullYear() !==
      now.getFullYear()
        ? "numeric"
        : undefined,
  });
}