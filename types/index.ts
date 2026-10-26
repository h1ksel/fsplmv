export type TournamentStatus = "upcoming" | "live" | "finished";
export type MatchStatus = "scheduled" | "live" | "finished";
export type TournamentFormat = "playoff" | "groups" | "groups-playoff";
export type MatchStage = "group" | "playoff";

export interface TournamentRules {
  allowsDraws: boolean;
  diffLabel: string;
}

export interface Tournament {
  id: string;
  slug: string;
  name: string;
  sport: string;
  status: TournamentStatus;
  format: TournamentFormat;
  season: string;
  startDate: string;
  endDate?: string;
  description: string;
  rules: TournamentRules;
  statLabel: string;
}

export interface Team {
  id: string;
  tournamentId: string;
  name: string;
}

export interface Match {
  id: string;
  tournamentId: string;
  stage: MatchStage;
  round: number;
  position: number;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  isThirdPlace: boolean;
  date?: string;
}

export interface Player {
  id: string;
  tournamentId: string;
  teamId: string | null;
  name: string;
  stat: number;
}

export interface StandingRow {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalDiff: number;
  points: number;
}

export type LinkKind =
  | "instagram"
  | "telegram"
  | "youtube"
  | "facebook"
  | "tiktok"
  | "discord"
  | "viber"
  | "website"
  | "email"
  | "other";

export interface SiteLink {
  id: string;
  kind: LinkKind;
  label: string;
  url: string;
  sort: number;
}

export interface Photo {
  id: string;
  tournamentId: string;
  path: string;
  caption: string;
  isCover: boolean;
  showOnHome: boolean;
  sort: number;
}

export interface TournamentDoc {
  id: string;
  tournamentId: string;
  matchId: string | null;
  title: string;
  filePath: string | null;
  linkUrl: string | null;
}

export interface TournamentRepository {
  getTournaments(): Promise<Tournament[]>;
  getTournament(slug: string): Promise<Tournament | null>;
  getTeams(tournamentId: string): Promise<Team[]>;
  getMatches(tournamentId: string): Promise<Match[]>;
  getPlayers(tournamentId: string): Promise<Player[]>;
  getStandings(tournamentId: string): Promise<StandingRow[]>;
  getRecentResults(limit: number): Promise<Match[]>;
  getSiteLinks(): Promise<SiteLink[]>;
  getPhotos(tournamentId: string): Promise<Photo[]>;
  getCoverPhotos(): Promise<Photo[]>;
  getHomePhotos(limit: number): Promise<Photo[]>;
  getDocuments(tournamentId: string): Promise<TournamentDoc[]>;
}
