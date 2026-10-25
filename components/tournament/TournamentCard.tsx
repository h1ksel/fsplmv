import Link from "next/link";
import { CalendarDays, Users } from "lucide-react";
import { DemoBadge, TournamentStatusBadge } from "@/components/ui";
import { formatDate, formatLabel, pluralTeams } from "@/lib/format";
import type { Tournament } from "@/types";

interface Props {
  tournament: Tournament;
  teamsCount: number;
}

export default function TournamentCard({ tournament, teamsCount }: Props) {
  const date =
    tournament.status === "finished"
      ? `Сезон ${tournament.season}`
      : formatDate(tournament.startDate);

  return (
    <article className="card tournament-card">
      <div className="tournament-card__badges">
        <TournamentStatusBadge status={tournament.status} />
        {tournament.isDemo ? <DemoBadge /> : null}
      </div>
      <h3 className="tournament-card__title">{tournament.name}</h3>
      <p className="muted">{tournament.sport} · {formatLabel[tournament.format]}</p>
      <ul className="meta-list">
        <li><CalendarDays size={16} aria-hidden="true" /> {date}</li>
        <li>
          <Users size={16} aria-hidden="true" />{" "}
          {teamsCount > 0 ? pluralTeams(teamsCount) : "Учасників не додано"}
        </li>
      </ul>
      <Link
        href={`/tournaments/${tournament.slug}`}
        className="btn btn--secondary"
        aria-label={`Дивитися турнір: ${tournament.name}`}
      >
        Дивитися
      </Link>
    </article>
  );
}
