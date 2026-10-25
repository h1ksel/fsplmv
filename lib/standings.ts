import type { Match, StandingRow, Team } from "@/types";

const WIN_POINTS = 3;
const DRAW_POINTS = 1;

export function computeStandings(teams: Team[], matches: Match[]): StandingRow[] {
  const rows = new Map<string, StandingRow>(
    teams.map((team) => [
      team.id,
      { teamId: team.id, played: 0, won: 0, drawn: 0, lost: 0, goalDiff: 0, points: 0 },
    ]),
  );

  for (const match of matches) {
    if (match.stage !== "group" || match.status !== "finished") continue;
    if (match.homeScore === null || match.awayScore === null) continue;
    const home = match.homeTeamId ? rows.get(match.homeTeamId) : undefined;
    const away = match.awayTeamId ? rows.get(match.awayTeamId) : undefined;
    if (!home || !away) continue;

    home.played += 1;
    away.played += 1;
    home.goalDiff += match.homeScore - match.awayScore;
    away.goalDiff += match.awayScore - match.homeScore;

    if (match.homeScore === match.awayScore) {
      home.drawn += 1;
      away.drawn += 1;
      home.points += DRAW_POINTS;
      away.points += DRAW_POINTS;
    } else {
      const [winner, loser] = match.homeScore > match.awayScore ? [home, away] : [away, home];
      winner.won += 1;
      winner.points += WIN_POINTS;
      loser.lost += 1;
    }
  }

  return [...rows.values()].sort(
    (a, b) => b.points - a.points || b.goalDiff - a.goalDiff || b.won - a.won,
  );
}
