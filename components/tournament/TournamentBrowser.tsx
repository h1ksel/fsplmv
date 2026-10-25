"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { EmptyState, FilterGroup } from "@/components/ui";
import type { Tournament, TournamentStatus } from "@/types";
import TournamentCard from "./TournamentCard";

type StatusFilter = "all" | TournamentStatus;

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Усі" },
  { value: "upcoming", label: "Майбутні" },
  { value: "live", label: "Поточні" },
  { value: "finished", label: "Завершені" },
];

interface Props {
  tournaments: Tournament[];
  teamsCounts: Record<string, number>;
  covers?: Record<string, string>;
  variant: "catalog" | "archive";
  emptyTitle: string;
  emptyText?: string;
}

export default function TournamentBrowser({ tournaments, teamsCounts, covers, variant, emptyTitle, emptyText }: Props) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [season, setSeason] = useState("all");
  const [sport, setSport] = useState("all");

  const seasons = useMemo(() => [...new Set(tournaments.map((item) => item.season))].sort().reverse(), [tournaments]);
  const sports = useMemo(() => [...new Set(tournaments.map((item) => item.sport))].sort(), [tournaments]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tournaments.filter((item) => {
      if (variant === "catalog" && status !== "all" && item.status !== status) return false;
      if (variant === "archive" && season !== "all" && item.season !== season) return false;
      if (variant === "archive" && sport !== "all" && item.sport !== sport) return false;
      return !needle || item.name.toLowerCase().includes(needle);
    });
  }, [tournaments, status, query, season, sport, variant]);

  const hasSource = tournaments.length > 0;

  return (
    <div className="stack">
      {hasSource ? (
        <div className="toolbar">
          {variant === "catalog" ? (
            <FilterGroup label="Статус турніру" options={statusOptions} value={status} onChange={setStatus} />
          ) : (
            <div className="toolbar__selects">
              <label className="field">
                <span className="field__label">Сезон</span>
                <select value={season} onChange={(event) => setSeason(event.target.value)}>
                  <option value="all">Усі сезони</option>
                  {seasons.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field__label">Вид спорту</span>
                <select value={sport} onChange={(event) => setSport(event.target.value)}>
                  <option value="all">Усі види</option>
                  {sports.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <label className="search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Пошук за назвою"
              aria-label="Пошук за назвою турніру"
            />
          </label>
        </div>
      ) : null}

      {visible.length > 0 ? (
        <div className="grid" aria-live="polite">
          {visible.map((item) => (
            <TournamentCard key={item.id} tournament={item} teamsCount={teamsCounts[item.id] ?? 0} coverUrl={covers?.[item.id]} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={hasSource ? "Нічого не знайдено" : emptyTitle}
          text={hasSource ? "Змініть фільтри або пошуковий запит." : emptyText}
          href="/"
          linkLabel="На головну"
        />
      )}
    </div>
  );
}
