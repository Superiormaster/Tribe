// src/types/sports.ts

export type MatchStatus =
  | "scheduled"
  | "live"
  | "halftime"
  | "finished"
  | "postponed"
  | "cancelled"
  | "suspended";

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
  | "fulltime";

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
  id: string;
  name: string;
  shortName?: string;
  country: Country | null;
  countryCode?: string;
  logo?: string;
  is_popular: boolean;
  season?: string;
}

export interface Team {
  id: string;
  name: string;
  shortName?: string;
  code?: string;
  logo?: string;
  country?: string;
  countryCode?: string;
}

export interface PlayerStatistic {
  id: number;
  competition_id: number;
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
  rating: number | null;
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

  statistics: PlayerStatistic[];
}

export interface MatchScore {
  home: number;
  away: number;
  halftimeHome?: number;
  halftimeAway?: number;
  extraTimeHome?: number;
  extraTimeAway?: number;
  penaltiesHome?: number;
  penaltiesAway?: number;
}

export interface MatchEvent {
  id: string;
  type: MatchEventType;
  minute: number;
  extraMinute?: number;

  teamId?: string;
  player?: Player;
  assistPlayer?: Player;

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
  position?: string;
  rating?: number;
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

export interface Match {
  id: string;

  competition: Competition;

  homeTeam: Team;
  awayTeam: Team;

  status: MatchStatus;

  date: string;
  kickoffTime: string;

  venue?: string;
  referee?: string;

  score?: MatchScore;

  minute?: number;

  events?: MatchEvent[];

  statistics?: MatchStats;

  lineups?: MatchLineups;
}

export interface StandingRow {
  position: number;
  team: Team;

  played: number;
  wins: number;
  draws: number;
  losses: number;

  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;

  points: number;

  form?: MatchResult[];
}

export type MatchResult = "W" | "D" | "L";

export interface CompetitionTable {
  competition: Competition;
  season: string;
  standings: StandingRow[];
}

export interface TeamForm {
  matchId: string;
  opponent: Team;
  isHome: boolean;
  result: MatchResult;
  score: MatchScore;
  date: string;
}

export interface TeamDetails extends Team {
  founded?: number;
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
}

// Player card/list data — matches the API response you shared.
export interface PlayerCardStats {
  id: number;
  provider_id: number;

  name: string;
  photo_url: string | null;
  position: string | null;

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
  match: Match;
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