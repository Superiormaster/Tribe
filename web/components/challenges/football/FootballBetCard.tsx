import AppLink from "@/components/AppLink";

interface FootballBetPrediction {
  type: string;
  label: string;
  value: string;
  points: string;
  bonus_points?: string;
}

interface FootballBet {
  id: number;
  challenge_id: number;
  home_team: string;
  away_team: string;
  kickoff_at: string;
  status: string;
  entry_fee: string;
  maximum_points: string;
  predictions: FootballBetPrediction[];
}

interface FootballBetCardProps {
  bet: FootballBet;
}

function formatKickoff(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Kickoff unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getStatusLabel(status: string) {
  switch (status) {
    case "upcoming":
      return "Upcoming";

    case "live":
      return "Live";

    case "won":
      return "Won";

    case "lost":
      return "Lost";

    case "completed":
      return "Completed";

    case "cancelled":
      return "Cancelled";

    default:
      return status.replaceAll("_", " ");
  }
}

function getStatusClasses(status: string) {
  switch (status) {
    case "live":
    case "won":
      return "bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400";

    case "lost":
      return "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400";

    case "cancelled":
      return "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400";

    case "upcoming":
      return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400";

    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
  }
}

export default function FootballBetCard({
  bet,
}: FootballBetCardProps) {
  return (
    <AppLink
      href={`/challenges/football/bets/${bet.id}?challenge=${bet.challenge_id}`}
      className="block"
    >
      <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-700">

        <div className="flex items-start justify-between gap-4">

          <div className="min-w-0">

            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Football Bet
            </p>

            <h2 className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
              {bet.home_team}{" "}
              <span className="font-normal text-gray-400">
                vs
              </span>{" "}
              {bet.away_team}
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {formatKickoff(bet.kickoff_at)}
            </p>

          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusClasses(
              bet.status
            )}`}
          >
            {getStatusLabel(bet.status)}
          </span>

        </div>


        <div className="mt-5 space-y-3">

          {bet.predictions.map((prediction) => (
            <div
              key={prediction.type}
              className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/60"
            >

              <div className="flex items-start justify-between gap-4">

                <div className="min-w-0">

                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {prediction.label}
                  </p>

                  <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                    {prediction.value}
                  </p>

                </div>

                <span className="shrink-0 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  +{prediction.points} pts
                </span>

              </div>

              {Number(prediction.bonus_points ?? 0) > 0 && (
                <p className="mt-2 text-xs font-medium text-green-600 dark:text-green-400">
                  +{prediction.bonus_points} bonus points
                </p>
              )}

            </div>
          ))}

        </div>


        <div className="mt-5 flex items-end justify-between border-t border-gray-200 pt-4 dark:border-gray-800">

          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Stake
            </p>

            <p className="mt-1 font-bold text-gray-900 dark:text-white">
              {bet.entry_fee} TRBC
            </p>
          </div>

          <div className="text-right">

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Maximum score
            </p>

            <p className="mt-1 font-bold text-indigo-600 dark:text-indigo-400">
              {bet.maximum_points} pts
            </p>

          </div>

        </div>


        <div className="mt-4 flex items-center justify-end gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          View bet details
          <span aria-hidden="true">→</span>
        </div>

      </article>
    </AppLink>
  );
}