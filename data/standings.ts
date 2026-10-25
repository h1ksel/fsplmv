import { computeStandings } from "@/lib/standings";
import type { StandingRow } from "@/types";
import { matches } from "./matches";
import { teams } from "./teams";

const groupTournamentIds = ["vb", "ft"];

export const standings: Record<string, StandingRow[]> = Object.fromEntries(
  groupTournamentIds.map((id) => [
    id,
    computeStandings(
      teams.filter((team) => team.tournamentId === id),
      matches.filter((item) => item.tournamentId === id),
    ),
  ]),
);
