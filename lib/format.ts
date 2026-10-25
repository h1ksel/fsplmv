import type { Match, MatchStatus, TournamentFormat, TournamentStatus } from "@/types";

const MONTHS = [
  "січня", "лютого", "березня", "квітня", "травня", "червня",
  "липня", "серпня", "вересня", "жовтня", "листопада", "грудня",
];

export const tournamentStatusLabel: Record<TournamentStatus, string> = {
  upcoming: "Майбутній",
  live: "Поточний",
  finished: "Завершений",
};

export const matchStatusLabel: Record<MatchStatus, string> = {
  scheduled: "Запланований",
  live: "Триває",
  finished: "Завершений",
};

export const formatLabel: Record<TournamentFormat, string> = {
  playoff: "Плей-оф",
  groups: "Груповий етап",
  "groups-playoff": "Група та плей-офф",
};

export function formatDate(iso?: string, withTime = false): string {
  if (!iso) return "Дата уточнюється";
  const [datePart, timePart] = iso.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return "Дата уточнюється";
  const base = `${day} ${MONTHS[month - 1]} ${year}`;
  return withTime && timePart ? `${base}, ${timePart.slice(0, 5)}` : base;
}

export function roundTitle(totalRounds: number, round: number): string {
  const left = totalRounds - round;
  if (left === 0) return "Фінал";
  if (left === 1) return "Півфінали";
  if (left === 2) return "Чвертьфінали";
  return `1/${2 ** left} фіналу`;
}

export function pluralTeams(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} команда`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} команди`;
  return `${count} команд`;
}

export function getWinnerId(match: Match): string | null {
  if (match.status !== "finished") return null;
  if (match.homeScore === null || match.awayScore === null) return null;
  if (match.homeScore === match.awayScore) return null;
  return match.homeScore > match.awayScore ? match.homeTeamId : match.awayTeamId;
}
