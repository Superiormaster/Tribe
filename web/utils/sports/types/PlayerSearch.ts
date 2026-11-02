export interface PlayerSuggestion {
  id: number;
  provider_id: number | string;
  name: string;
  photo_url: string | null;
}

export interface TeamSuggestion {
  id: number;
  provider_id: number | string;
  name: string;
  logo_url: string | null;
}

export interface CompetitionSuggestion {
  id: number;
  provider_id: number | string;
  name: string;
  short_name: string | null;
  logo_url: string | null;
  is_popular: boolean;
}

export interface PlayerSearchSuggestions {
  query: string;
  players: PlayerSuggestion[];
  teams: TeamSuggestion[];
  competitions: CompetitionSuggestion[];
  years: number[];
  popular_competitions: CompetitionSuggestion[];
}