import { matches } from "@/data/matches";
import { standings } from "@/data/standings";
import { teams } from "@/data/teams";
import { tournaments } from "@/data/tournaments";
import type { TournamentRepository } from "@/types";

export const localRepository: TournamentRepository = {
  async getTournaments() {
    return tournaments;
  },
  async getTournament(slug) {
    return tournaments.find((item) => item.slug === slug) ?? null;
  },
  async getTeams(tournamentId) {
    return teams.filter((item) => item.tournamentId === tournamentId);
  },
  async getMatches(tournamentId) {
    return matches.filter((item) => item.tournamentId === tournamentId);
  },
  async getPlayers() {
    return [];
  },
  async getSiteLinks() {
    return [];
  },
  async getDocuments() {
    return [];
  },
  async getPhotos() {
    return [];
  },
  async getCoverPhotos() {
    return [];
  },
  async getHomePhotos() {
    return [];
  },
  async getStandings(tournamentId) {
    return standings[tournamentId] ?? [];
  },
  async getRecentResults(limit) {
    return matches
      .filter((item) => item.status === "finished")
      .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
      .slice(0, limit);
  },
};
