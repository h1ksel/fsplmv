"use client";

import { rememberReturnPath } from "@/components/AuthReturn";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getBrowserClient } from "@/lib/supabase/client";

const PENDING_KEY = "fsplmv-pending-vote";
export const OPEN_TAB_KEY = "fsplmv-open-votes-tab";

interface VotingValue {
  enabled: boolean;
  email: string | null;
  loggedIn: boolean;
  counts: Record<string, Record<string, number>>;
  mine: Record<string, string>;
  error: string;
  vote: (matchId: string, teamId: string) => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const VotingContext = createContext<VotingValue>({
  enabled: false,
  email: null,
  loggedIn: false,
  counts: {},
  mine: {},
  error: "",
  vote: async () => undefined,
  signIn: async () => undefined,
  signOut: async () => undefined,
});

export function useVoting(): VotingValue {
  return useContext(VotingContext);
}

function readPending(): { matchId: string; teamId: string } | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as { matchId?: string; teamId?: string };
    return value.matchId && value.teamId ? { matchId: value.matchId, teamId: value.teamId } : null;
  } catch {
    return null;
  }
}

function writePending(value: { matchId: string; teamId: string } | null) {
  try {
    if (value) window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(value));
    else window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // сховище може бути недоступним
  }
}

export default function VotingProvider({
  tournamentId,
  matchIds,
  children,
}: {
  tournamentId: string;
  matchIds: string[];
  children: ReactNode;
}) {
  const [enabled, setEnabled] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [counts, setCounts] = useState<Record<string, Record<string, number>>>({});
  const [mine, setMine] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const idsKey = matchIds.join(",");
  const pendingDone = useRef(false);

  const load = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    const { data, error: rpcError } = await sb.rpc("tournament_votes", { p_tournament: tournamentId });
    // Якщо migration-011 ще не виконано, голосування просто не показується.
    if (rpcError) return setEnabled(false);
    const map: Record<string, Record<string, number>> = {};
    for (const row of (data as { match_id: string; team_id: string; votes: number | string }[]) ?? []) {
      (map[row.match_id] ??= {})[row.team_id] = Number(row.votes);
    }
    setCounts(map);
    setEnabled(true);

    const { data: sessionData } = await sb.auth.getSession();
    const user = sessionData.session?.user;
    setLoggedIn(Boolean(user));
    setEmail(user?.email ?? null);
    if (!user) return setMine({});

    // Голос, обраний до входу через Google, віддаємо одразу після повернення.
    const pending = readPending();
    if (pending && !pendingDone.current) {
      pendingDone.current = true;
      writePending(null);
      await sb.rpc("cast_vote", { p_match: pending.matchId, p_team: pending.teamId });
      const refreshed = await sb.rpc("tournament_votes", { p_tournament: tournamentId });
      if (!refreshed.error) {
        const next: Record<string, Record<string, number>> = {};
        for (const row of (refreshed.data as { match_id: string; team_id: string; votes: number | string }[]) ?? []) {
          (next[row.match_id] ??= {})[row.team_id] = Number(row.votes);
        }
        setCounts(next);
      }
    }

    const ids = idsKey ? idsKey.split(",") : [];
    if (ids.length === 0) return setMine({});
    const { data: rows } = await sb.from("match_votes").select("match_id, team_id").in("match_id", ids);
    const own: Record<string, string> = {};
    for (const row of (rows as { match_id: string; team_id: string }[]) ?? []) own[row.match_id] = row.team_id;
    setMine(own);
  }, [tournamentId, idsKey]);

  useEffect(() => {
    void load();
    const sb = getBrowserClient();
    const sub = sb?.auth.onAuthStateChange(() => {
      setTimeout(() => void load(), 0);
    });
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30000);
    return () => {
      sub?.data.subscription.unsubscribe();
      window.clearInterval(timer);
    };
  }, [load]);

  const signIn = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    setError("");
    try {
      window.sessionStorage.setItem(OPEN_TAB_KEY, "1");
    } catch {
      // сховище може бути недоступним
    }
    rememberReturnPath();
    const { error: oauthError } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}` },
    });
    if (oauthError) setError("Вхід через Google ще не налаштовано. Спробуйте пізніше.");
  }, []);

  const signOut = useCallback(async () => {
    await getBrowserClient()?.auth.signOut();
    setMine({});
    setLoggedIn(false);
    setEmail(null);
  }, []);

  const vote = useCallback(
    async (matchId: string, teamId: string) => {
      const sb = getBrowserClient();
      if (!sb) return;
      setError("");
      if (!loggedIn) {
        writePending({ matchId, teamId });
        return signIn();
      }
      const same = mine[matchId] === teamId;
      const { error: rpcError } = same
        ? await sb.rpc("clear_vote", { p_match: matchId })
        : await sb.rpc("cast_vote", { p_match: matchId, p_team: teamId });
      if (rpcError) setError(rpcError.message);
      await load();
    },
    [loggedIn, mine, signIn, load],
  );

  const value = useMemo<VotingValue>(
    () => ({ enabled, email, loggedIn, counts, mine, error, vote, signIn, signOut }),
    [enabled, email, loggedIn, counts, mine, error, vote, signIn, signOut],
  );

  return <VotingContext.Provider value={value}>{children}</VotingContext.Provider>;
}
