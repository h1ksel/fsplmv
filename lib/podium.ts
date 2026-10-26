import type { Match } from "@/types";
import { getWinnerId } from "@/lib/format";

export interface Podium {
  first: string | null;
  second: string | null;
  third: string | null;
}

/**
 * Призери плей-оф. Місця заповнюються, коли відомі: фінал завершено → 1 і 2 місце,
 * матч за 3 місце завершено → 3 місце. Без плей-оф повертає null.
 */
export function computePodium(matches: Match[]): Podium | null {
  const playoff = matches.filter((item) => item.stage === "playoff");
  const main = playoff.filter((item) => !item.isThirdPlace);
  if (main.length === 0) return null;
  const lastRound = Math.max(...main.map((item) => item.round));
  const final = main.find((item) => item.round === lastRound && item.position === 0);

  let first: string | null = null;
  let second: string | null = null;
  if (final && final.status === "finished") {
    const winner = getWinnerId(final);
    if (winner && final.homeTeamId && final.awayTeamId) {
      first = winner;
      second = winner === final.homeTeamId ? final.awayTeamId : final.homeTeamId;
    }
  }
  const thirdMatch = playoff.find((item) => item.isThirdPlace);
  const third = thirdMatch && thirdMatch.status === "finished" ? getWinnerId(thirdMatch) : null;
  return { first, second, third };
}

export function podiumIsComplete(podium: Podium | null): podium is Podium {
  return Boolean(podium && podium.first);
}
