import type { Team } from "@/types";

function makeTeams(tournamentId: string, count: number): Team[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${tournamentId}-${index + 1}`,
    tournamentId,
    name: `Команда ${index + 1}`,
  }));
}

export const teams: Team[] = [
  ...makeTeams("mf", 8),
  ...makeTeams("vb", 4),
  ...makeTeams("ft", 4),
];
