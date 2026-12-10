import type { HeadToHeadGameType } from "./challenge";

export type HeadToHeadSeasonStatus =
  | "draft"
  | "open"
  | "live"
  | "completed"
  | "cancelled";

export type HeadToHeadSeasonFormat =
  | "round_robin"
  | "swiss";

export type HeadToHeadSeason = {
  id: number;

  title: string;
  description: string;

  created_by: number;

  status: HeadToHeadSeasonStatus;
  format: HeadToHeadSeasonFormat;

  game_types: HeadToHeadGameType[];

  min_players: number;
  max_players: number;

  starts_at: string;
  ends_at: string;

  entry_fee: string;
  reward_pool: string;
  initial_reward_pool?: string;

  matches_per_day: number;
  fixture_timezone: string;
  duration_seconds: number;

  allow_direct_challenges: boolean;
  one_match_per_opponent: boolean;

  difficulty?: string;

  completed_at?: string | null;

  completion?: Record<string, unknown>;

  timeout_notice?: {
    type: string;
    title: string;
    message: string;
    played_matches: boolean;
    points_finalized: boolean;
    reward_eligible: boolean;
    rewards_paid: boolean;
  } | null;

  reward_eligible?: boolean;
  rewards_paid?: boolean;

  registration_locked?: boolean;
  locked_player_count?: number;

  created_at: string;
  updated_at: string;

  metadata?: {
    registration_locked?: boolean;
    registration_locked_at?: string;
    locked_player_count?: number;
    [key: string]: unknown;
  };
};

export type HeadToHeadSeasonPlayerStatus =
  | "active"
  | "withdrawn"
  | "completed";

export type HeadToHeadSeasonPlayer = {
  id: number;

  season: number;
  user: number;
  username: string;

  status: HeadToHeadSeasonPlayerStatus;

  matches_scheduled: number;
  matches_played: number;
  matches_missed: number;

  wins: number;
  draws: number;
  losses: number;

  points: number;

  score_for: number;
  score_against: number;

  trbc_earned: string;

  rank: number | null;

  joined_at: string;
  updated_at: string;
};

export type HeadToHeadFixtureStatus =
  | "scheduled"
  | "ready"
  | "completed"
  | "missed"
  | "cancelled";

export type HeadToHeadSeasonFixture = {
  id: number;

  season: number;
  match: number | null;

  season_day: number;
  fixture_number: number;

  game_type: HeadToHeadGameType;

  scheduled_at: string;
  expires_at: string;
  duration_seconds?: number;
  duration_minutes?: number;
  
  opponent_online?: boolean;
  
  my_ready_status?: boolean;
  opponent_ready_status?: boolean;
  both_players_ready?: boolean;

  status: HeadToHeadFixtureStatus;

  player_one_points: number;
  player_two_points: number;

  winner: number | null;
  winner_id: number | null;
  winner_username: string | null;

  metadata: Record<string, unknown>;
 
  season_id?: number;

  player_one: number | null;
  player_two: number | null;

  player_one_username: string | null;
  player_two_username: string | null;

  completed_at: string | null;
}

export type HeadToHeadLeaderboardEntry = {
  rank: number;

  player: HeadToHeadSeasonPlayer;
};

export type HeadToHeadLeaderboard = {
  season: number;

  entries: HeadToHeadLeaderboardEntry[];

  current_user: HeadToHeadSeasonPlayer | null;
};

/* ============================================================
   Season Leaderboard
   ============================================================ */

export type HeadToHeadSeasonSummary = {
  id: number;
  name: string;
  status: HeadToHeadSeasonStatus;
};

export type HeadToHeadSeasonListResponse = {
  seasons: HeadToHeadSeasonSummary[];
};

export type HeadToHeadSeasonLeaderboardUser = {
  id: number;
  username: string;
  display_name: string;
  avatar: string | null;
};

export type HeadToHeadSeasonLeaderboardEntry = {
  rank: number;

  is_current_user: boolean;

  player_id: number;

  user: HeadToHeadSeasonLeaderboardUser;

  points: number;

  wins: number;
  draws: number;
  losses: number;

  challenges_completed: number;

  streak: number;

  trbc_won: string;

  matches_scheduled: number;
  matches_played: number;
  matches_missed: number;

  score_for: number;
  score_against: number;
  score_difference: number;
};

export type HeadToHeadSeasonCurrentUser = {
  rank: number | null;

  points: number;

  wins: number;
  draws: number;
  losses: number;

  challenges_completed: number;

  streak: number;

  trbc_won: string;
};

export type HeadToHeadSeasonLeaderboardResponse = {
  period: "season";

  season: HeadToHeadSeasonSummary;

  entries: HeadToHeadSeasonLeaderboardEntry[];

  current_user: HeadToHeadSeasonCurrentUser | null;
};

export interface HeadToHeadSeasonReward {
  id: number;
  season_id: number;
  player_id: number;
  username: string;
  rank: number;
  amount: string;
  transaction_id: number | null;
  reference: string;
  processed_at: string | null;
  created_at: string;
}

/* ============================================================
   Solo / Instant Head-to-Head
   ============================================================ */

export type HeadToHeadMode =
  | "instant";

export type HeadToHeadMatchStatus =
  | "pending"
  | "active"
  | "completed"
  | "cancelled"
  | "expired";

export type HeadToHeadPlayer = {
  id: number;
  user: number;
  score: number;
};

export type HeadToHeadRoundStatus =
  | "pending"
  | "active"
  | "completed"
  | "expired";

export type HeadToHeadPlayerRoundProgress = {
  submitted: boolean;
  score: string | number;
  waiting: boolean;
  round_completed: boolean;
};

export type HeadToHeadRoundProgress = {
  round_id: number;
  round_number: number;
  round_type: string;
  status: string;
  round_completed: boolean;
  players: Record<
    string,
    HeadToHeadPlayerRoundProgress
  >;
};

export type HeadToHeadRoundWithGameState =
  HeadToHeadRound & {
    game_state?: unknown;
    round_progress?: HeadToHeadRoundProgress | null;
  };

export type HeadToHeadRound = {
  id: number;

  match: number;

  round_number: number;

  status: HeadToHeadRoundStatus;

  created_at: string;
  round_type: "signal" | "memory" | "shift";
  player_one_score: number;
  player_two_score: number;
  winner: number | null;
  started_at: string | null;
  ends_at: string | null;
  completed_at: string | null;
};

export type HeadToHeadHeartbeatOpponent = {
  id: number;
  username: string;
  online: boolean;
};

export type HeadToHeadHeartbeatMatch = {
  id: number;
  status: string;
  mode: HeadToHeadMode;

  winner: number | null;

  player_one: number;
  player_two: number;

  player_one_score: string;
  player_two_score: string;

  completed_at: string | null;
  settled_at: string | null;

  current_round: number | null;

  round: HeadToHeadRoundWithGameState | null;

  round_progress: HeadToHeadRoundProgress | null;

  my_progress: HeadToHeadPlayerRoundProgress | null;

  opponent_progress: HeadToHeadPlayerRoundProgress | null;

  waiting_for_opponent: boolean;

  opponent: HeadToHeadHeartbeatOpponent;
};

export type HeadToHeadHeartbeatResponse = {
  online: boolean;
  match: HeadToHeadHeartbeatMatch | null;
};

export type HeadToHeadMatch = {
  id: number;

  challenge: number;

  mode: HeadToHeadMode;

  status: HeadToHeadMatchStatus;

  entry_fee: string;

  player_one_score: number;
  player_two_score: number;

  winner: number | null;
  scheduled_at: string | null;
  duration_seconds: number | null;

  expires_at: string | null;

  current_round: number | null;

  rounds: HeadToHeadRoundWithGameState[];

  total_rounds: number;
  season: number | null;

  season_day: number | null;

  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  player_one: number | null;
  player_one_username: string | null;
  player_one_name: string | null;
  player_one_avatar_url: string | null;

  player_two: number | null;
  player_two_username: string | null;
  player_two_name: string | null;
  player_two_avatar_url: string | null;

  [key: string]: unknown;
};

export type HeadToHeadAction = {
  id: number;

  round: number;
  player: string;

  action_key: string;

  value: unknown;

  request_id: string;

  created_at: string;
};

export type HeadToHeadActionResult = {
  status?: string;

  action?: HeadToHeadAction;

  round?: HeadToHeadRound;

  match?: HeadToHeadMatch;

  result?: unknown;

  [key: string]: unknown;
};

export type HeadToHeadPresence = {
  user_id: number;
  online: boolean;
  last_seen: string | null;
};

export type HeadToHeadQueueGameType =
  | "signal"
  | "memory"
  | "shift";

export type HeadToHeadQueueTicket = {
  game_type: HeadToHeadQueueGameType;

  rating: number | null;

  queued_at: string | null;
};

export type HeadToHeadQueueStatus = {
  waiting: boolean;
  ticket_id: string | null;
  challenge_id: number | null;
  game_type: HeadToHeadQueueGameType | null;
  joined_at: number | null;
};

export type HeadToHeadQueueJoinResponse = {
  queued: boolean;
  ticket_id: string;
  challenge_id: number;
  game_type: HeadToHeadQueueGameType;
  joined_at: number;
};

export type HeadToHeadQueueLeaveResponse = {
  queued: boolean;
  challenge_id: number;
  game_type: HeadToHeadQueueGameType;
};


export type HeadToHeadQueueFindResponse = {
  match: HeadToHeadMatch | null;

  matched: boolean;
};