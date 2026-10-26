import { createClient } from "@supabase/supabase-js";
import { computeStandings } from "@/lib/standings";
import { toDocument, toMatch, toPhoto, toPlayer, toSiteLink, toTeam, toTournament } from "@/lib/mappers";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/client";
import type { TournamentRepository } from "@/types";
import type { DocumentRow, MatchRow, PhotoRow, PlayerRow, SiteLinkRow, TeamRow, TournamentRow } from "@/types/db";

function db() {
  return createClient(supabaseUrl as string, supabaseKey as string, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function loadTeams(tournamentId: string) {
  const { data, error } = await db()
    .from("teams")
    .select("*")
    .eq("tournament_id", tournamentId)
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data as TeamRow[]).map(toTeam);
}

async function loadMatches(tournamentId: string) {
  const { data, error } = await db()
    .from("matches")
    .select("*")
    .eq("tournament_id", tournamentId)
    .order("round")
    .order("position");
  if (error) throw new Error(error.message);
  return (data as MatchRow[]).map(toMatch);
}

// Фото необов’язкові: якщо таблицю ще не створено (migration-004), сайт працює без них.
async function loadPhotos(build: (q: ReturnType<ReturnType<typeof db>["from"]>) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  try {
    const { data, error } = await build(db().from("tournament_photos"));
    if (error || !Array.isArray(data)) return [];
    return (data as PhotoRow[]).map(toPhoto);
  } catch {
    return [];
  }
}

export const supabaseRepository: TournamentRepository = {
  async getTournaments() {
    const { data, error } = await db().from("tournaments").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data as TournamentRow[]).map(toTournament);
  },
  async getTournament(slug) {
    const { data, error } = await db().from("tournaments").select("*").eq("slug", slug).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? toTournament(data as TournamentRow) : null;
  },
  getTeams: loadTeams,
  getMatches: loadMatches,
  async getPlayers(tournamentId) {
    const { data, error } = await db()
      .from("players")
      .select("*")
      .eq("tournament_id", tournamentId)
      .order("stat", { ascending: false })
      .order("name");
    if (error) throw new Error(error.message);
    return (data as PlayerRow[]).map(toPlayer);
  },
  async getStandings(tournamentId) {
    const [teams, matches] = await Promise.all([loadTeams(tournamentId), loadMatches(tournamentId)]);
    return computeStandings(teams, matches);
  },
  async getSiteLinks() {
    const { data, error } = await db().from("site_links").select("*").order("sort").order("created_at");
    if (error) throw new Error(error.message);
    return (data as SiteLinkRow[]).map(toSiteLink);
  },
  getPhotos(tournamentId) {
    return loadPhotos((q) => q.select("*").eq("tournament_id", tournamentId).order("sort").order("created_at"));
  },
  async getDocuments(tournamentId) {
    // Якщо таблицю ще не створено (migration-005), сайт працює без документів.
    try {
      const { data, error } = await db()
        .from("tournament_documents")
        .select("*")
        .eq("tournament_id", tournamentId)
        .order("sort")
        .order("created_at");
      if (error || !Array.isArray(data)) return [];
      return (data as DocumentRow[]).map(toDocument);
    } catch {
      return [];
    }
  },
  getCoverPhotos() {
    return loadPhotos((q) => q.select("*").eq("is_cover", true));
  },
  getHomePhotos(limit) {
    return loadPhotos((q) => q.select("*").eq("show_on_home", true).order("created_at", { ascending: false }).limit(limit));
  },
  async getRecentResults(limit) {
    const { data, error } = await db()
      .from("matches")
      .select("*")
      .eq("status", "finished")
      .order("starts_at", { ascending: false, nullsFirst: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data as MatchRow[]).map(toMatch);
  },
};
