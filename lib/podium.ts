import type { Match } from "@/types";
import { getWinnerId } from "@/lib/format";

export interface Podium {
  first: string;
  second: string;
  third: string | null;
}

/** Підсумки плей-оф: фінал завершено → 1 і 2 місце; матч за 3 місце завершено → 3 місце. */
export function computePodium(matches: Match[]): Podium | null {
  const playoff = matches.filter((item) => item.stage === "playoff");
  const main = playoff.filter((item) => !item.isThirdPlace);
  if (main.length === 0) return null;
  const lastRound = Math.max(...main.map((item) => item.round));
  const final = main.find((item) => item.round === lastRound && item.position === 0);
  if (!final || final.status !== "finished") return null;
  const first = getWinnerId(final);
  if (!first || !final.homeTeamId || !final.awayTeamId) return null;
  const second = first === final.homeTeamId ? final.awayTeamId : final.homeTeamId;
  const thirdMatch = playoff.find((item) => item.isThirdPlace);
  const third = thirdMatch && thirdMatch.status === "finished" ? getWinnerId(thirdMatch) : null;
  return { first, second, third };
}
