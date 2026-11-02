export type LeaderboardPeriod =
  | "all_time"
  | "season"
  | "weekly"
  | "monthly";

export type LeaderboardUser = {
  id: number;
  username: string;
  display_name: string;
  avatar: string | null;
};

export type LeaderboardEntry = {
  rank: number;

  user: LeaderboardUser;

  points: number;
  wins: number;
  challenges_completed: number;

  trbc_won: string;

  streak: number;
};

export type UserLeaderboardRank = {
  rank: number;
  points: number;

  wins: number;
  challenges_completed: number;

  trbc_won: string;

  streak: number;
};

export type LeaderboardResponse = {
  period: LeaderboardPeriod;

  season_id?: number | null;

  entries: LeaderboardEntry[];

  current_user?: UserLeaderboardRank | null;
};