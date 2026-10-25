import type { Match, MatchStage, MatchStatus } from "@/types";

type Result = [number, number] | null;

function match(
  tournamentId: string,
  stage: MatchStage,
  round: number,
  position: number,
  home: number | null,
  away: number | null,
  result: Result,
  status: MatchStatus,
  date?: string,
): Match {
  return {
    id: `${tournamentId}-${stage}-${round}-${position}`,
    tournamentId,
    stage,
    round,
    position,
    homeTeamId: home === null ? null : `${tournamentId}-${home}`,
    awayTeamId: away === null ? null : `${tournamentId}-${away}`,
    homeScore: result ? result[0] : null,
    awayScore: result ? result[1] : null,
    status,
    date,
  };
}

export const matches: Match[] = [
  match("mf", "playoff", 1, 0, 1, 2, [3, 1], "finished", "2026-10-12T10:00"),
  match("mf", "playoff", 1, 1, 3, 4, [2, 0], "finished", "2026-10-12T11:00"),
  match("mf", "playoff", 1, 2, 5, 6, [1, 0], "finished", "2026-10-12T12:00"),
  match("mf", "playoff", 1, 3, 7, 8, [4, 3], "finished", "2026-10-12T13:00"),
  match("mf", "playoff", 2, 0, 1, 3, [2, 1], "finished", "2026-10-19T10:00"),
  match("mf", "playoff", 2, 1, 5, 7, [1, 1], "live", "2026-10-19T11:30"),
  match("mf", "playoff", 3, 0, 1, null, null, "scheduled", "2026-10-30T12:00"),

  match("vb", "group", 1, 0, 1, 2, [3, 0], "finished", "2026-03-10T14:00"),
  match("vb", "group", 1, 1, 3, 4, [3, 1], "finished", "2026-03-10T15:00"),
  match("vb", "group", 2, 0, 1, 3, [2, 3], "finished", "2026-03-17T14:00"),
  match("vb", "group", 2, 1, 2, 4, [3, 2], "finished", "2026-03-17T15:00"),
  match("vb", "group", 3, 0, 1, 4, [3, 0], "finished", "2026-03-24T14:00"),
  match("vb", "group", 3, 1, 2, 3, [0, 3], "finished", "2026-03-24T15:00"),

  match("ft", "group", 1, 0, 1, 2, [2, 2], "finished", "2024-09-20T15:00"),
  match("ft", "group", 1, 1, 3, 4, [1, 0], "finished", "2024-09-20T16:00"),
  match("ft", "group", 2, 0, 1, 3, [0, 1], "finished", "2024-09-27T15:00"),
  match("ft", "group", 2, 1, 2, 4, [3, 1], "finished", "2024-09-27T16:00"),
  match("ft", "group", 3, 0, 1, 4, [2, 0], "finished", "2024-10-04T15:00"),
  match("ft", "group", 3, 1, 2, 3, [1, 1], "finished", "2024-10-04T16:00"),
  match("ft", "playoff", 1, 0, 3, 2, [2, 1], "finished", "2024-10-11T15:00"),
];
