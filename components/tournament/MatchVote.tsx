"use client";

import type { Match } from "@/types";
import { useVoting } from "./VotingProvider";

function votesWord(count: number): string {
  const last = count % 10;
  const lastTwo = count % 100;
  if (last === 1 && lastTwo !== 11) return "голос";
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return "голоси";
  return "голосів";
}

export default function MatchVote({ match, teamNames, label = true, stacked = false }: { match: Match; teamNames: Record<string, string>; label?: boolean; stacked?: boolean }) {
  const { enabled, counts, mine, vote } = useVoting();
  const { homeTeamId, awayTeamId } = match;
  if (!enabled || !homeTeamId || !awayTeamId) return null;

  const open = match.status === "scheduled";
  const own = counts[match.id] ?? {};
  const homeVotes = own[homeTeamId] ?? 0;
  const awayVotes = own[awayTeamId] ?? 0;
  const total = homeVotes + awayVotes;
  // Після початку матчу показуємо лише підсумок, і лише якщо хтось голосував.
  if (!open && total === 0) return null;

  const choice = mine[match.id];
  const sides = [
    { id: homeTeamId, votes: homeVotes },
    { id: awayTeamId, votes: awayVotes },
  ];

  return (
    <div className={`vote${stacked ? " vote--stacked" : ""}`} role="group" aria-label="Голосування за переможця">
      {label ? <span className="vote__label">{open ? "Хто переможе?" : "Прогнози глядачів"}</span> : null}
      {sides.map((side) => {
        const percent = total > 0 ? Math.round((side.votes / total) * 100) : 0;
        const inner = (
          <>
            <span className="vote__fill" style={{ width: `${percent}%` }} aria-hidden="true" />
            <span className="vote__name">{teamNames[side.id]}</span>
            <span className="vote__pct">{percent}%</span>
          </>
        );
        return open ? (
          <button
            key={side.id}
            type="button"
            className={`vote__btn${choice === side.id ? " is-mine" : ""}`}
            aria-pressed={choice === side.id}
            onClick={() => void vote(match.id, side.id)}
          >
            {inner}
          </button>
        ) : (
          <div key={side.id} className={`vote__btn vote__btn--static${choice === side.id ? " is-mine" : ""}`}>
            {inner}
          </div>
        );
      })}
      {total > 0 ? <span className="vote__meta muted">{total} {votesWord(total)}</span> : null}
    </div>
  );
}
