"use client";

import { useMemo } from "react";
import { CalendarDays, LogOut } from "lucide-react";
import { MatchStatusBadge } from "@/components/ui";
import { formatDate, roundTitle } from "@/lib/format";
import type { Match } from "@/types";
import MatchVote from "./MatchVote";
import VoteBar from "./VoteBar";
import { useVoting } from "./VotingProvider";

export default function VotingPanel({ matches, teamNames }: { matches: Match[]; teamNames: Record<string, string> }) {
  const { counts, enabled, loggedIn, email, signOut } = useVoting();

  const playoffRounds = useMemo(
    () => Math.max(0, ...matches.filter((item) => item.stage === "playoff").map((item) => item.round)),
    [matches],
  );
  const byDate = (a: Match, b: Match) => (a.date ?? "9999").localeCompare(b.date ?? "9999");
  const ready = matches.filter((item) => item.homeTeamId && item.awayTeamId);
  const open = ready.filter((item) => item.status === "scheduled").sort(byDate);
  const closed = ready
    .filter((item) => item.status !== "scheduled" && Object.values(counts[item.id] ?? {}).some((value) => value > 0))
    .sort(byDate);

  const stageLabel = (item: Match) =>
    item.stage === "group"
      ? `Груповий етап, тур ${item.round}`
      : item.isThirdPlace
        ? "Матч за 3 місце"
        : roundTitle(playoffRounds, item.round);

  const card = (item: Match) => (
    <li key={item.id} className="card match-row">
      <div className="match-row__head">
        <span className="muted">{stageLabel(item)}</span>
        <MatchStatusBadge status={item.status} />
      </div>
      <MatchVote match={item} teamNames={teamNames} stacked label={false} />
      <p className="muted match-row__date">
        <CalendarDays size={14} aria-hidden="true" /> {formatDate(item.date, true)}
      </p>
    </li>
  );

  return (
    <div className="stack">
      <VoteBar hasOpenMatches={open.length > 0} />
      <section className="vote-section">
        <h2 className="h3">Хто переможе?</h2>
        {open.length > 0 ? (
          <ul className="grid grid--matches">{open.map(card)}</ul>
        ) : (
          <p className="muted">Зараз немає матчів, за які можна проголосувати. Вони з’являться, коли в матчі визначаться обидві команди.</p>
        )}
      </section>
      {closed.length > 0 ? (
        <section className="vote-section">
          <h2 className="h3">Підсумки голосування</h2>
          <ul className="grid grid--matches">{closed.map(card)}</ul>
        </section>
      ) : null}
      {enabled && loggedIn ? (
        <div className="vote-signout">
          <p className="muted">Ви увійшли як {email}</p>
          <button type="button" className="btn btn--secondary btn--small" onClick={() => void signOut()}>
            <LogOut size={16} aria-hidden="true" /> Вийти
          </button>
        </div>
      ) : null}
    </div>
  );
}
