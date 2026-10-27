import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, Trophy } from "lucide-react";
import AutoRefresh from "@/components/AutoRefresh";
import TournamentView from "@/components/tournament/TournamentView";
import { Breadcrumbs, TournamentStatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { toDocItems } from "@/lib/documents";
import { photoUrl } from "@/lib/photos";
import { repository } from "@/lib/repository";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tournament = await repository.getTournament(slug);
  return { title: tournament?.name ?? "Турнір не знайдено" };
}

export const revalidate = 20;

// Порожній список: сторінки турнірів будуються при першому заході та кешуються на revalidate секунд.
export async function generateStaticParams() {
  return [];
}

export default async function TournamentPage({ params }: Props) {
  const { slug } = await params;
  const tournament = await repository.getTournament(slug);
  if (!tournament) notFound();

  const [teams, matches, standings, players, photos, documents] = await Promise.all([
    repository.getTeams(tournament.id),
    repository.getMatches(tournament.id),
    repository.getStandings(tournament.id),
    repository.getPlayers(tournament.id),
    repository.getPhotos(tournament.id),
    repository.getDocuments(tournament.id),
  ]);
  const cover = photos.find((photo) => photo.isCover) ?? null;
  const gallery = photos.map((photo) => ({ id: photo.id, url: photoUrl(photo.path), caption: photo.caption }));

  return (
    <div className="container page stack">
      <Breadcrumbs
        items={[
          { label: "Головна", href: "/" },
          { label: "Турніри", href: "/tournaments" },
          { label: tournament.name },
        ]}
      />
      {cover ? (
        <div className="tournament-banner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(cover.path)} alt={cover.caption || tournament.name} />
        </div>
      ) : null}
      <header className="tournament-head">
        <div className="tournament-card__badges">
          <TournamentStatusBadge status={tournament.status} />
        </div>
        <h1>{tournament.name}</h1>
        <ul className="meta-list meta-list--row">
          <li><Trophy size={16} aria-hidden="true" /> {tournament.sport}</li>
          <li><CalendarDays size={16} aria-hidden="true" /> {formatDate(tournament.startDate)}</li>
        </ul>
      </header>
      {tournament.status === "live" ? <AutoRefresh /> : null}
      <TournamentView tournament={tournament} teams={teams} matches={matches} standings={standings} players={players} photos={gallery} documents={toDocItems(documents)} />
    </div>
  );
}
