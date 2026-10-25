import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, Trophy } from "lucide-react";
import TournamentView from "@/components/tournament/TournamentView";
import { Breadcrumbs, DemoBadge, TournamentStatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { repository } from "@/lib/repository";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const tournaments = await repository.getTournaments();
  return tournaments.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tournament = await repository.getTournament(slug);
  return { title: tournament?.name ?? "Турнір не знайдено" };
}

export default async function TournamentPage({ params }: Props) {
  const { slug } = await params;
  const tournament = await repository.getTournament(slug);
  if (!tournament) notFound();

  const [teams, matches, standings] = await Promise.all([
    repository.getTeams(tournament.id),
    repository.getMatches(tournament.id),
    repository.getStandings(tournament.id),
  ]);

  return (
    <div className="container page stack">
      <Breadcrumbs
        items={[
          { label: "Головна", href: "/" },
          { label: "Турніри", href: "/tournaments" },
          { label: tournament.name },
        ]}
      />
      <header className="tournament-head">
        <div className="tournament-card__badges">
          <TournamentStatusBadge status={tournament.status} />
          {tournament.isDemo ? <DemoBadge /> : null}
        </div>
        <h1>{tournament.name}</h1>
        <ul className="meta-list meta-list--row">
          <li><Trophy size={16} aria-hidden="true" /> {tournament.sport}</li>
          <li><CalendarDays size={16} aria-hidden="true" /> {formatDate(tournament.startDate)}</li>
        </ul>
      </header>
      <TournamentView tournament={tournament} teams={teams} matches={matches} standings={standings} />
    </div>
  );
}
