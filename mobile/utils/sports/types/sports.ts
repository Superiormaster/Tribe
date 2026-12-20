// src/types/sports.ts

export type MatchStatus =
  | "tbd"
  | "not_started"
  | "first_half"
  | "half_time"
  | "second_half"
  | "extra_time"
  | "break"
  | "penalty"
  | "finished"
  | "postponed"
  | "suspended"
  | "cancelled"
  | "abandoned";

export type MatchPeriod =
  | "first_half"
  | "second_half"
  | "extra_time_first_half"
  | "extra_time_second_half"
  | "penalties";

export interface Country {
  id: number;
  name: string;
  code: string | null;
  flag_url: string | null;
}

export interface Competition {
  id: number;
  provider_id: number;

  name: string;
  short_name: string | null;
  type: string | null;
  logo_url: string | null;

  country: Country | null;

  is_popular: boolean;
  is_active: boolean;

  season?: CompetitionSeason | null;
}

export interface CompetitionSeason {
  id: number;
  provider_id: number;
  season: number;
  name: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
}

export interface Team {
  id: number;
  provider_id: number;

  name: string;
  short_name?: string | null;
  code: string | null;

  country: Country | null;
  logo_url: string | null;

  competition?: Competition | null;
  league?: Competition | null;
}

export interface PlayerStatistic {
  id: number;

  competition_id: number;
  competition_name: string;
  competition: Competition;

  season: number;

  team_id: number | null;
  team_name: string | null;

  appearances: number | null;
  minutes: number | null;
  goals: number | null;
  assists: number | null;
  shots: number | null;
  passes: number | null;
  tackles: number | null;
  duels: number | null;
  dribbles: number | null;
  fouls: number | null;
  yellow_cards: number | null;
  red_cards: number | null;
  penalties: number | null;

  rating: number | string | null;
}


export interface Player {
  id: number;
  provider_id: number;

  name: string;

  firstname: string | null;
  lastname: string | null;
  commonname: string | null;

  photo_url: string | null;

  position: string | null;
  number: number | null;

  nationality: string | null;
  age: number | null;

  height?: string | null;
  weight?: string | null;

  birth_date?: string | null;
  birth_place?: string | null;
  birth_country?: string | null;

  injured: boolean;

  // Returned by PlayerListSerializer
  competition?: Competition | null;

  statistics: PlayerStatistic[];
}

export interface MatchScore {
  home: number | null;
  away: number | null;

  halftimeHome?: number | null;
  halftimeAway?: number | null;

  extraTimeHome?: number | null;
  extraTimeAway?: number | null;

  penaltiesHome?: number | null;
  penaltiesAway?: number | null;
}

export type MatchEventType =
  | "goal"
  | "own_goal"
  | "penalty_goal"
  | "missed_penalty"
  | "yellow_card"
  | "red_card"
  | "second_yellow"
  | "substitution"
  | "var"
  | "kickoff"
  | "halftime"
  | "fulltime"
  | "unknown";

export type DjangoMatchEventType =
  | "goal"
  | "card"
  | "substitution"
  | "var"
  | "penalty"
  | "miss"
  | "other";

export interface MatchEventPerson {
  id?: string | number | null;
  name?: string | null;
}

export interface MatchEventTeam {
  id?: string | number | null;
  name?: string | null;
  logo_url?: string | null;
  provider_id?: string | number | null;
}

export interface MatchEvent {
  id: string | number;

  // Frontend-compatible fields
  type?: MatchEventType | string;
  teamId?: string | number;
  assistPlayer?: MatchEventPerson | null;
  extraMinute?: number | null;

  // Django serializer fields
  event_type?: string;
  minute: number | null;
  extra_minute?: number | null;
  display_minute?: string | null;

  team?: MatchEventTeam | null;
  player?: MatchEventPerson | null;
  assist_player?: MatchEventPerson | null;

  player_in?: MatchEventPerson | string | number | null;
  player_out?: MatchEventPerson | string | number | null;

  detail?: string | null;
  comments?: string | null;

  goal_type?: string | null;
  is_goal?: boolean;
  is_own_goal?: boolean;
  is_penalty_goal?: boolean;

  card_type?: string | null;
  is_card?: boolean;

  is_substitution?: boolean;

  var_type?: string | null;
  is_var?: boolean;

  provider_data?: {
    type?: string;
    detail?: string | null;
    comments?: string | null;
    player?: MatchEventPerson | null;
    assist?: MatchEventPerson | null;
    team?: MatchEventTeam | null;
    time?: {
      elapsed?: number | null;
      extra?: number | null;
    };
    [key: string]: any;
  } | null;

  description?: string;
  period?: MatchPeriod;
}

export interface MatchStats {
  possession?: {
    home: number;
    away: number;
  };

  shots?: {
    home: number;
    away: number;
  };

  shotsOnTarget?: {
    home: number;
    away: number;
  };

  corners?: {
    home: number;
    away: number;
  };

  fouls?: {
    home: number;
    away: number;
  };

  offsides?: {
    home: number;
    away: number;
  };

  yellowCards?: {
    home: number;
    away: number;
  };

  redCards?: {
    home: number;
    away: number;
  };
}

export interface LineupPlayer extends Player {
  starter: boolean;
  rating?: number | null;
}

export interface TeamLineup {
  team: Team;
  formation?: string;
  starters: LineupPlayer[];
  substitutes: LineupPlayer[];
  coach?: {
    id: string;
    name: string;
    photo?: string;
  };
}

export interface MatchLineups {
  home: TeamLineup;
  away: TeamLineup;
}

export interface MatchLiveClock {
  running: boolean;
  minute: number | null;
  extra: number | null;
  synced_at: string | null;
}

export interface MatchTeamStatistics {
  id: number;
  provider_id: number | null;
  team: Team;

  shots_total: number | null;
  shots_on_target: number | null;
  shots_off_target: number | null;
  shots_blocked: number | null;
  shots_inside_box: number | null;
  shots_outside_box: number | null;

  big_chances: number | null;
  big_chances_missed: number | null;

  possession: string | null;

  passes_total: number | null;
  passes_accurate: number | null;
  pass_accuracy: string | null;

  key_passes: number | null;
  crosses: number | null;
  crosses_accurate: number | null;

  tackles: number | null;
  interceptions: number | null;
  clearances: number | null;
  blocked_shots: number | null;

  fouls: number | null;
  yellow_cards: number | null;
  red_cards: number | null;

  offsides: number | null;
  corners: number | null;
  free_kicks: number | null;

  penalties: number | null;
  penalties_scored: number | null;

  goalkeeper_saves: number | null;
  goals_conceded: number | null;

  expected_goals: string | null;
  last_provider_sync: string | null;
  provider_data: Record<string, unknown>;
}

export interface MatchLineupPlayer {
  id: number;
  player: Player;
  player_provider_id: number | null;

  number: number | null;
  position: "G" | "D" | "M" | "F" | "S" | "U";
  position_detail: string | null;
  grid_position: string | null;

  starter: boolean;
  substitute: boolean;
  captain: boolean;

  minutes_played: number | null;
  rating: string | null;

  substituted_in_minute: number | null;
  substituted_out_minute: number | null;

  injured: boolean;
  offsides: number | null;

  shots_total: number | null;
  shots_on_target: number | null;

  goals: number;
  assists: number;

  passes: number | null;
  key_passes: number | null;

  tackles: number | null;
  grid: number | null;
  interceptions: number | null;
  clearances: number | null;

  fouls_committed: number | null;
  fouls_drawn: number | null;

  yellow_cards: number;
  red_cards: number;

  provider_data: Record<string, unknown>;
}

export interface MatchLineup {
  id: number;
  provider_id: number | null;
  team: Team;
  formation: string | null;
  coach_name: string | null;
  coach_provider_id: number | null;
  confirmed: boolean;
  players: MatchLineupPlayer[];
  provider_data: Record<string, unknown>;
}

export interface Match {
  id: number;
  provider_id: number;

  competition: Competition;

  homeTeam: Team;
  awayTeam: Team;

  kickoff_at: string;
  timezone: string;

  status: MatchStatus;
  status_short: string | null;
  status_long: string | null;

  elapsed_minutes: number | null;
  elapsed_extra: number | null;

  last_provider_sync: string | null;

  live_clock: MatchLiveClock;

  home_score: number | null;
  away_score: number | null;

  home_half_score: number | null;
  away_half_score: number | null;

  home_extra_score: number | null;
  away_extra_score: number | null;

  home_penalty_score: number | null;
  away_penalty_score: number | null;

  score: MatchScore;

  is_live: boolean;
  is_finished: boolean;
  is_postponed: boolean;

  match_type?: string;
  round_name?: string | null;
  group_name?: string | null;

  venue_name?: string | null;
  venue_city?: string | null;
  referee?: string | null;

  events?: MatchEvent[];

  statistics?: MatchTeamStatistics[];
  lineups?: MatchLineup[];
}

export interface StandingRow {
  id: number;
  rank: number;
  team: Team;

  played: number;
  wins: number;
  draws: number;
  losses: number;

  goals_for: number;
  goals_against: number;
  goal_difference: number;

  points: number;
  form: string | null;
  status: string | null;
  group_name: string | null;
}

export type MatchResult = "W" | "D" | "L";

export interface CompetitionTable {
  competition: Competition;
  season: number | null;
  standings: StandingRow[];
}

export interface TeamForm {
  matchId: string;
  opponent: {
    id?: number;
    provider_id?: number;
    name: string;
    logo_url?: string | null;
  };
  isHome: boolean;
  result: MatchResult;
  score: MatchScore;
  date: string;
}

export interface TeamDetails extends Team {
  founded_year?: number;
  stadium?: string;
  stadiumCapacity?: number;
  coach?: {
    id: string;
    name: string;
    photo?: string;
  };
  competition?: Competition;
  players?: PlayerStats[];
  squad?: Player[];
  roster?: Player[];
  team_standing?: StandingRow | null;
}

// Player card/list data — matches the API response you shared.
export interface PlayerCardStats {
  id: number;
  provider_id: number;

  name: string;
  photo_url: string | null;
  position: string | null;
  nationality?: string | null;

  statistics: PlayerStatistic[];
}

// Player performance data — used by team/competition stats views.
export interface PlayerStats {
  player: Player;

  appearances?: number | null;
  starts?: number | null;
  minutes?: number | null;

  goals?: number | null;
  assists?: number | null;

  shots?: number | null;
  shotsOnTarget?: number | null;

  yellowCards?: number | null;
  redCards?: number | null;

  rating?: number | string | null;
}

export interface SportsNews {
  id: string;
  title: string;
  slug: string;

  excerpt?: string;
  image?: string;

  category?: string;
  tags?: string[];

  superiorNewsUrl: string;

  publishedAt: string;
  featured?: boolean;

  team?: Team;
  competition?: Competition;
}

export interface FeaturedMatch {
  match: Match;
  title?: string;
  description?: string;
  image?: string;
  is_finished?: boolean;
  is_live?: boolean;
  is_postponed?: boolean;
  status_long?: string;
  status_short?: string;
}

export interface SportsPageData {
  liveMatches: Match[];
  upcomingMatches: Match[];
  recentResults: Match[];
  featuredMatches: FeaturedMatch[];
  popularCompetitions: Competition[];
  news: SportsNews[];
}

export interface MatchPageData {
  result: Match;
  cached?: boolean;

  // Optional fields for pages that combine match data
  // with related content.
  match?: Match;
  relatedNews?: SportsNews[];
  relatedMatches?: Match[];
}

export interface TeamPageData {
  team: TeamDetails;
  nextMatch?: Match;
  recentMatches: Match[];
  form: TeamForm[];
  news: SportsNews[];
  players?: PlayerStats[];
  competition?: Competition | null;
  standings?: StandingRow[];
  team_standing?: StandingRow | null;
}

export interface CompetitionPageData {
  competition: Competition;
  upcomingMatches: Match[];
  recentResults: Match[];
  standings: StandingRow[];
  topPlayers?: PlayerStats[];
  news: SportsNews[];
}

export interface LeaderboardPlayer {
  id: number;
  provider_id: number;
  name: string;
  firstname: string | null;
  lastname: string | null;
  photo_url: string | null;
  nationality: string | null;
  age: number | null;
  position: string | null;
  statistics: PlayerStatistic[];
}

export interface LeaderboardTeam {
  id: number;
  provider_id: number;
  name: string;
  logo_url: string | null;
}

export interface LeaderboardSeason {
  id: number;
  season: number;
  name: string;
  start_date?: string | null;
  end_date?: string | null;
  is_current: boolean;
}

export interface LeaderboardCompetition {
  id: number;
  provider_id: number;
  name: string;
  logo_url: string | null;
}

export interface TopScorer {
  id: number;
  rank: number;
  player: LeaderboardPlayer;
  team: LeaderboardTeam;
  competition_id: number;
  competition_name: string;
  season: number;
  goals: number;
  assists: number;
  appearances: number | null;
  minutes: number | null;
  penalty_goals: number | null;
  rating: string | null;
}

export interface TopAssist {
  id: number;
  player: LeaderboardPlayer;
  team: LeaderboardTeam;
  competition_id: number;
  competition_name: string;
  season: number;
  appearances: number | null;
  minutes: number | null;
  goals: number;
  assists: number;
  shots: number | null;
  passes: number | null;
  tackles: number | null;
  duels: number | null;
  dribbles: number | null;
  fouls: number | null;
  yellow_cards: number | null;
  red_cards: number | null;
  penalties: number | null;
  rating: string | null;
}

export interface CompetitionLeaderboards {
  competition: LeaderboardCompetition;
  selected_season: LeaderboardSeason | null;
  available_seasons: LeaderboardSeason[];
  top_scorers: TopScorer[];
  top_assists: TopAssist[];
  counts?: {
    top_scorers: number;
    top_assists: number;
  };
}