import type { MatchRow, TeamRow } from "@/types/db";

// Які команди можна ставити в матч плей-оф:
// 1 раунд: усі, крім тих, що вже стоять в інших матчах цього раунду.
// Далі: лише переможці завершених матчів попереднього раунду та команди, яких у попередніх раундах немає (вільний прохід).
export function playoffPool(match: MatchRow, playoff: MatchRow[], teams: TeamRow[]): { pool: TeamRow[]; note?: string } {
  const sameRound = playoff.filter((item) => item.round === match.round && item.id !== match.id && !item.is_third_place);
  const taken = new Set(sameRound.flatMap((item) => [item.home_team_id, item.away_team_id]).filter((id): id is string => Boolean(id)));
  const own = new Set([match.home_team_id, match.away_team_id].filter((id): id is string => Boolean(id)));

  if (match.is_third_place) {
    const semis = playoff.filter((item) => item.round === match.round - 1 && !item.is_third_place && item.status === "finished");
    const losers = new Set<string>();
    for (const item of semis) {
      if (item.home_score === null || item.away_score === null || item.home_score === item.away_score) continue;
      const loser = item.home_score > item.away_score ? item.away_team_id : item.home_team_id;
      if (loser) losers.add(loser);
    }
    return {
      pool: teams.filter((team) => losers.has(team.id) || own.has(team.id)),
      note: "Тут доступні лише ті, хто програв у півфіналі.",
    };
  }

  if (match.round === 1) {
    return { pool: teams.filter((team) => !taken.has(team.id) || own.has(team.id)) };
  }

  const earlier = playoff.filter((item) => item.round < match.round && !item.is_third_place);
  const seen = new Set(earlier.flatMap((item) => [item.home_team_id, item.away_team_id]).filter((id): id is string => Boolean(id)));
  const winners = new Set<string>();
  for (const item of earlier.filter((entry) => entry.round === match.round - 1 && entry.status === "finished")) {
    if (item.home_score === null || item.away_score === null || item.home_score === item.away_score) continue;
    const winner = item.home_score > item.away_score ? item.home_team_id : item.away_team_id;
    if (winner) winners.add(winner);
  }
  return {
    pool: teams.filter((team) => ((winners.has(team.id) || !seen.has(team.id)) && !taken.has(team.id)) || own.has(team.id)),
    note: "Тут доступні переможці попереднього раунду та команди, які ще не грали (вільний прохід).",
  };
}

// Чи вже зіграно матчі, куди потрапляють команди цього матчу (щоб попередити про скидання).
export function downstreamPlayed(match: MatchRow, playoff: MatchRow[]): boolean {
  const playoffRounds = Math.max(0, ...playoff.map((item) => item.round));
  if (match.stage !== "playoff" || match.is_third_place || match.round >= playoffRounds) return false;
  const played = (item: MatchRow) => item.status !== "scheduled" || item.home_score !== null || item.away_score !== null;
  const next = playoff.find((item) => !item.is_third_place && item.round === match.round + 1 && item.position === Math.floor(match.position / 2));
  const third = match.round === playoffRounds - 1 ? playoff.find((item) => item.is_third_place) : undefined;
  return Boolean((next && played(next)) || (third && played(third)));
}
