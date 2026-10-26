import type { LinkKind, MatchStage, MatchStatus, TournamentFormat, TournamentStatus } from "./index";

export interface TournamentRow {
  id: string;
  slug: string;
  name: string;
  sport: string;
  status: TournamentStatus;
  format: TournamentFormat;
  season: string;
  start_date: string | null;
  end_date: string | null;
  description: string;
  allows_draws: boolean;
  diff_label: string;
  is_published: boolean;
  stat_label: string;
}

export interface TeamRow {
  id: string;
  tournament_id: string;
  name: string;
}

export interface MatchRow {
  id: string;
  tournament_id: string;
  stage: MatchStage;
  round: number;
  position: number;
  home_team_id: string | null;
  away_team_id: string | null;
  home_score: number | null;
  away_score: number | null;
  status: MatchStatus;
  is_third_place: boolean;
  starts_at: string | null;
}

export interface SiteLinkRow {
  id: string;
  kind: LinkKind;
  label: string;
  url: string;
  sort: number;
}

export interface PhotoRow {
  id: string;
  tournament_id: string;
  path: string;
  caption: string;
  is_cover: boolean;
  show_on_home: boolean;
  sort: number;
  created_at: string;
}

export interface DocumentRow {
  id: string;
  tournament_id: string;
  match_id: string | null;
  title: string;
  file_path: string | null;
  link_url: string | null;
  sort: number;
  created_at: string;
}

export interface PlayerRow {
  id: string;
  tournament_id: string;
  team_id: string | null;
  name: string;
  stat: number;
}

export type NewMatch = Omit<MatchRow, "id" | "home_score" | "away_score" | "starts_at">;
