import { Table2 } from "lucide-react";
import { EmptyState } from "@/components/ui";
import type { StandingRow, TournamentRules } from "@/types";

interface Props {
  rows: StandingRow[];
  teamNames: Record<string, string>;
  rules: TournamentRules;
}

export default function StandingsTable({ rows, teamNames, rules }: Props) {
  if (rows.length === 0 || rows.every((row) => row.played === 0)) {
    return (
      <EmptyState
        icon={<Table2 size={26} strokeWidth={1.5} />}
        title="Таблиця поки порожня"
        text="Рядки з’являться після перших зіграних матчів групового етапу."
      />
    );
  }

  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Турнірна таблиця, прокручується по горизонталі">
      <table className="table">
        <thead>
          <tr>
            <th scope="col" className="table__place"><abbr title="Місце">М</abbr></th>
            <th scope="col" className="table__team">Команда</th>
            <th scope="col"><abbr title="Ігри">І</abbr></th>
            <th scope="col"><abbr title="Перемоги">В</abbr></th>
            {rules.allowsDraws ? <th scope="col"><abbr title="Нічиї">Н</abbr></th> : null}
            <th scope="col"><abbr title="Поразки">П</abbr></th>
            <th scope="col"><abbr title={rules.diffLabel}>Р</abbr></th>
            <th scope="col"><abbr title="Очки">О</abbr></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.teamId}>
              <td className="table__place">{index + 1}</td>
              <th scope="row" className="table__team">{teamNames[row.teamId]}</th>
              <td>{row.played}</td>
              <td>{row.won}</td>
              {rules.allowsDraws ? <td>{row.drawn}</td> : null}
              <td>{row.lost}</td>
              <td>{row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}</td>
              <td className="table__points">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="table__legend muted">
        М — місце, І — ігри, В — перемоги, {rules.allowsDraws ? "Н — нічиї, " : ""}П — поразки, Р — {rules.diffLabel.toLowerCase()}, О — очки.
      </p>
    </div>
  );
}
