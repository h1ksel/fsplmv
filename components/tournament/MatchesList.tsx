"use client";

import { useMemo, useState } from "react";
import { EmptyState, FilterGroup } from "@/components/ui";
import { roundTitle } from "@/lib/format";
import type { DocItem } from "@/lib/documents";
import type { Match, MatchStatus } from "@/types";
import MatchRow from "./MatchRow";

type Filter = "all" | MatchStatus;

const options: { value: Filter; label: string }[] = [
  { value: "all", label: "Усі" },
  { value: "scheduled", label: "Заплановані" },
  { value: "live", label: "Тривають" },
  { value: "finished", label: "Завершені" },
];

export default function MatchesList({ matches, teamNames, docsByMatch = {} }: { matches: Match[]; teamNames: Record<string, string>; docsByMatch?: Record<string, DocItem[]> }) {
  const [filter, setFilter] = useState<Filter>("all");

  const playoffRounds = useMemo(
    () => Math.max(0, ...matches.filter((item) => item.stage === "playoff").map((item) => item.round)),
    [matches],
  );

  const visible = useMemo(
    () =>
      matches
        .filter((item) => filter === "all" || item.status === filter)
        .sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999")),
    [matches, filter],
  );

  if (matches.length === 0) {
    return (
      <EmptyState
        title="Матчів поки немає"
        text="Розклад з’явиться після створення матчів турніру."
      />
    );
  }

  return (
    <div className="stack">
      <FilterGroup label="Статус матчу" options={options} value={filter} onChange={setFilter} />
      {visible.length > 0 ? (
        <ul className="grid grid--matches" aria-live="polite">
          {visible.map((item) => (
            <MatchRow
              key={item.id}
              match={item}
              teamNames={teamNames}
              docs={docsByMatch[item.id]}
              stageLabel={
                item.stage === "group"
                  ? `Груповий етап, тур ${item.round}`
                  : item.isThirdPlace
                    ? "Матч за 3 місце"
                    : roundTitle(playoffRounds, item.round)
              }
            />
          ))}
        </ul>
      ) : (
        <EmptyState title="Немає матчів з таким статусом" />
      )}
    </div>
  );
}
