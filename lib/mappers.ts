import type { Match, Photo, TournamentDoc, Player, SiteLink, Team, Tournament } from "@/types";
import type { DocumentRow, MatchRow, PhotoRow, PlayerRow, SiteLinkRow, TeamRow, TournamentRow } from "@/types/db";

export function toTournament(row: TournamentRow): Tournament {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    sport: row.sport,
    status: row.status,
    format: row.format,
    season: row.season,
    startDate: row.start_date ?? "",
    endDate: row.end_date ?? undefined,
    description: row.description,
    rules: { allowsDraws: row.allows_draws, diffLabel: row.diff_label },
    statLabel: row.stat_label || "Голи",
  };
}

export function toTeam(row: TeamRow): Team {
  return { id: row.id, tournamentId: row.tournament_id, name: row.name };
}

export function toMatch(row: MatchRow): Match {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    stage: row.stage,
    round: row.round,
    position: row.position,
    homeTeamId: row.home_team_id,
    awayTeamId: row.away_team_id,
    homeScore: row.home_score,
    awayScore: row.away_score,
    status: row.status,
    isThirdPlace: row.is_third_place ?? false,
    date: row.starts_at ?? undefined,
  };
}

export function toPlayer(row: PlayerRow): Player {
  return { id: row.id, tournamentId: row.tournament_id, teamId: row.team_id, name: row.name, stat: row.stat };
}

export function toSiteLink(row: SiteLinkRow): SiteLink {
  return { id: row.id, kind: row.kind, label: row.label, url: row.url, sort: row.sort };
}

export function toPhoto(row: PhotoRow): Photo {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    path: row.path,
    caption: row.caption,
    isCover: row.is_cover,
    showOnHome: row.show_on_home,
    sort: row.sort,
  };
}

export function toDocument(row: DocumentRow): TournamentDoc {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    matchId: row.match_id,
    title: row.title,
    filePath: row.file_path,
    linkUrl: row.link_url,
  };
}
