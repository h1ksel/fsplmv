"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { EmptyState } from "@/components/ui";
import type { Player } from "@/types";

interface Props {
  players: Player[];
  teamNames: Record<string, string>;
  statLabel: string;
}

const PREVIEW_LIMIT = 10;

export default function PlayersTable({ players, teamNames, statLabel }: Props) {
  const [showAll, setShowAll] = useState(false);

  if (players.length === 0) {
    return (
      <EmptyState
        icon={<Users size={26} strokeWidth={1.5} />}
        title="Список гравців поки порожній"
        text="Найкращі гравці з’являться, коли організатор додасть гравців і результативність."
      />
    );
  }

  const sorted = [...players].sort((a, b) => b.stat - a.stat || a.name.localeCompare(b.name, "uk"));
  const places = sorted.map((player) => sorted.findIndex((item) => item.stat === player.stat) + 1);
  const visible = showAll ? sorted : sorted.slice(0, PREVIEW_LIMIT);

  return (
    <div className="stack stack--tight">
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Найкращі гравці, прокручується по горизонталі">
        <table className="table table--players">
          <thead>
            <tr>
              <th scope="col" className="table__place"><abbr title="Місце">М</abbr></th>
              <th scope="col" className="table__team">Гравець</th>
              <th scope="col" className="table__club">Команда</th>
              <th scope="col">{statLabel}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((player, index) => (
              <tr key={player.id} className={places[index] <= 3 && player.stat > 0 ? "is-top-player" : undefined}>
                <td className="table__place">{places[index]}</td>
                <th scope="row" className="table__team">{player.name}</th>
                <td className="table__club">{player.teamId ? teamNames[player.teamId] ?? "–" : "–"}</td>
                <td className="table__points">{player.stat}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > PREVIEW_LIMIT ? (
        <button type="button" className="btn btn--secondary" onClick={() => setShowAll((value) => !value)} aria-expanded={showAll}>
          {showAll ? "Показати лише топ-10" : `Показати всіх (${sorted.length})`}
        </button>
      ) : null}
    </div>
  );
}
