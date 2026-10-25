import type { MatchStage, MatchStatus, TournamentFormat, TournamentStatus } from "./index";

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
  is_demo: boolean;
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
  starts_at: string | null;
}

export type NewMatch = Omit<MatchRow, "id" | "home_score" | "away_score" | "starts_at">;
