import type {
  Player,
  Team,
  Competition,
} from "./sports";

/**

* Player returned by the player search suggestions endpoint.
  */
export interface PlayerSuggestion
  extends Pick<
  Player,
  "id" | "provider_id" | "name" | "photo_url"

>{}

/**

* Team returned by the player search suggestions endpoint.
  */
export interface TeamSuggestion
  extends Pick<
  Team,
  "id" | "provider_id" | "name" | "logo_url"

>{}

/**

* Competition returned by the player search suggestions endpoint.
  */
export interface CompetitionSuggestion
  extends Pick<
  Competition,
  | "id"
  | "provider_id"
  | "name"
  | "short_name"
  | "logo_url"
  | "is_popular"

>{}

/**

* Response from:
* GET /api/sports/players/search-suggestions/
  */
export interface PlayerSearchSuggestions {
  query: string;
  players: PlayerSuggestion[];
  teams: TeamSuggestion[];
  competitions: CompetitionSuggestion[];
  years: number[];
  popular_competitions: CompetitionSuggestion[];
}