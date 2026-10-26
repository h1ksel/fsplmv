"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { roundTitle } from "@/lib/format";
import { downstreamPlayed, playoffPool } from "@/lib/match-pool";
import { getBrowserClient } from "@/lib/supabase/client";
import type { DocumentRow, MatchRow, TeamRow, TournamentRow } from "@/types/db";
import { useRole } from "./role";
import ScoreEditor from "./ScoreEditor";

export default function MatchAdmin({ id }: { id: string }) {
  const router = useRouter();
  const isAdmin = useRole() === "admin";
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [match, setMatch] = useState<MatchRow | null>(null);
  const [tournament, setTournament] = useState<TournamentRow | null>(null);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [message, setMessage] = useState("");
  const [backSlug, setBackSlug] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    const found = await sb.from("matches").select("*").eq("id", id).maybeSingle();
    const row = found.data as MatchRow | null;
    if (!row) {
      // Матч видалено: повертаємося до турніру.
      return setState("missing");
    }
    const [t, tm, all, docs] = await Promise.all([
      sb.from("tournaments").select("*").eq("id", row.tournament_id).maybeSingle(),
      sb.from("teams").select("*").eq("tournament_id", row.tournament_id).order("created_at"),
      sb.from("matches").select("*").eq("tournament_id", row.tournament_id).order("round").order("position"),
      sb.from("tournament_documents").select("*").eq("match_id", id).order("sort").order("created_at"),
    ]);
    setMatch(row);
    setTournament((t.data as TournamentRow | null) ?? null);
    if (t.data) setBackSlug((t.data as TournamentRow).slug);
    setTeams((tm.data as TeamRow[]) ?? []);
    setMatches((all.data as MatchRow[]) ?? []);
    setDocuments((docs.data as DocumentRow[]) ?? []);
    setState("ready");
  }, [id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (state === "missing" && backSlug) router.replace(`/tournaments/${backSlug}`);
  }, [state, backSlug, router]);

  const playoff = useMemo(() => matches.filter((item) => item.stage === "playoff"), [matches]);
  const teamNames = useMemo(() => Object.fromEntries(teams.map((team) => [team.id, team.name])), [teams]);

  if (state === "loading") return <p className="muted">Завантаження…</p>;
  if (state === "missing" || !match || !tournament) return <p className="muted">Матч не знайдено.</p>;

  const playoffRounds = Math.max(0, ...playoff.map((item) => item.round));
  const label = match.stage === "group"
    ? `Груповий етап, тур ${match.round}`
    : match.is_third_place
      ? "Матч за 3 місце"
      : roundTitle(playoffRounds, match.round);
  const pool = match.stage === "playoff" ? playoffPool(match, playoff, teams) : { pool: teams, note: undefined };

  return (
    <div className="stack">
      <div className="stack stack--tight">
        <Link href={`/tournaments/${tournament.slug}`} className="text-link admin-back">
          <ArrowLeft size={16} aria-hidden="true" /> До турніру «{tournament.name}»
        </Link>
        <h1>Керування матчем</h1>
        {message ? <p className="notice" role="status">{message}</p> : null}
      </div>
      <ul className="grid">
        <ScoreEditor
          key={`${match.id}-${match.status}-${match.home_score}-${match.away_score}-${match.home_team_id}-${match.away_team_id}-${pool.pool.map((team) => team.id).join(",")}`}
          match={match}
          teams={teams}
          teamPool={match.stage === "playoff" ? pool.pool : undefined}
          poolNote={pool.note}
          teamNames={teamNames}
          docs={documents}
          limited={!isAdmin}
          warnReset={downstreamPlayed(match, playoff)}
          label={label}
          canDelete={match.stage === "group"}
          onSaved={async (text) => {
            setMessage(text);
            await reload();
          }}
        />
      </ul>
    </div>
  );
}
