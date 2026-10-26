import { CalendarDays } from "lucide-react";
import { MatchStatusBadge } from "@/components/ui";
import DocLinks from "@/components/DocLinks";
import type { DocItem } from "@/lib/documents";
import { formatDate, getWinnerId } from "@/lib/format";
import type { Match } from "@/types";
import ManageLink from "./ManageLink";
import MatchVote from "./MatchVote";

interface Props {
  match: Match;
  teamNames: Record<string, string>;
  stageLabel: string;
  docs?: DocItem[];
}

export default function MatchRow({ match, teamNames, stageLabel, docs = [] }: Props) {
  const winner = getWinnerId(match);
  const rows = [
    { id: match.homeTeamId, score: match.homeScore },
    { id: match.awayTeamId, score: match.awayScore },
  ];

  return (
    <li className="card match-row">
      <div className="match-row__head">
        <span className="muted">{stageLabel}</span>
        <MatchStatusBadge status={match.status} />
      </div>
      <div className="match-row__teams">
        {rows.map((row, index) => (
          <div key={index} className={`match-row__team${row.id && row.id === winner ? " is-winner" : ""}`}>
            <span className={row.id ? "" : "muted"}>{row.id ? teamNames[row.id] : "Визначиться"}</span>
            <span className="score">{row.score ?? "–"}</span>
          </div>
        ))}
      </div>
      <p className="muted match-row__date">
        <CalendarDays size={14} aria-hidden="true" /> {formatDate(match.date, true)}
      </p>
      <MatchVote match={match} teamNames={teamNames} />
      {docs.length > 0 ? (
        <div className="match-docs">
          <DocLinks docs={docs} compact />
        </div>
      ) : null}
      <ManageLink matchId={match.id} />
    </li>
  );
}
