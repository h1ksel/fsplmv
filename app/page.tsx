import Link from "next/link";
import { ArrowRight } from "lucide-react";
import MatchRow from "@/components/tournament/MatchRow";
import TournamentCard from "@/components/tournament/TournamentCard";
import { EmptyState, SectionHeading } from "@/components/ui";
import PhotoGallery from "@/components/PhotoGallery";
import PodiumCard from "@/components/tournament/PodiumCard";
import { computePodium } from "@/lib/podium";
import { coverUrlMap, photoUrl } from "@/lib/photos";
import { repository } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [tournaments, recent, coverPhotos, homePhotos] = await Promise.all([
    repository.getTournaments(),
    repository.getRecentResults(4),
    repository.getCoverPhotos(),
    repository.getHomePhotos(12),
  ]);
  const covers = coverUrlMap(coverPhotos);

  // Призери останнього (найновішого) турніру: показуються навіть якщо турнір ще не завершено.
  const latest = tournaments[0];
  const [latestMatches, latestTeams] = latest
    ? await Promise.all([repository.getMatches(latest.id), repository.getTeams(latest.id)])
    : [[], []];
  const latestPodium = computePodium(latestMatches);
  const latestTeamNames = Object.fromEntries(latestTeams.map((team) => [team.id, team.name]));

  const details = await Promise.all(
    tournaments.map(async (item) => ({
      tournament: item,
      teams: await repository.getTeams(item.id),
    })),
  );
  const teamsById = Object.fromEntries(details.flatMap((item) => item.teams.map((team) => [team.id, team.name])));
  const tournamentById = Object.fromEntries(tournaments.map((item) => [item.id, item]));

  const galleryItems = homePhotos.map((photo) => ({
    id: photo.id,
    url: photoUrl(photo.path),
    caption: photo.caption,
    label: tournamentById[photo.tournamentId]?.name,
  }));

  const current = details.filter((item) => item.tournament.status !== "finished");
  const archived = details.filter((item) => item.tournament.status === "finished");

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__main">
            <h1>Шкільні турніри</h1>
            <p className="hero__text">Розклад, турнірні сітки та результати змагань в одному місці</p>
            <Link href="/tournaments" className="btn btn--primary">
              До турнірів <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          {latest && latestPodium ? (
            <div className="hero__podium">
              <PodiumCard podium={latestPodium} teamNames={latestTeamNames} subtitle={latest.name} href={`/tournaments/${latest.slug}`} compact />
            </div>
          ) : (
            <div className="hero__logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="ФСПЛМВ" />
            </div>
          )}
        </div>
      </section>

      <div className="container page stack stack--wide">
        <section>
          <SectionHeading title="Актуальні турніри" href="/tournaments" linkLabel="Усі турніри" />
          {current.length > 0 ? (
            <div className="grid">
              {current.map(({ tournament, teams }) => (
                <TournamentCard key={tournament.id} tournament={tournament} teamsCount={teams.length} coverUrl={covers[tournament.id]} />
              ))}
            </div>
          ) : (
            <EmptyState title="Поки турнірів немає" text="Актуальні турніри з’являться тут." />
          )}
        </section>

        {galleryItems.length > 0 ? (
          <section>
            <SectionHeading title="Фото" />
            <PhotoGallery items={galleryItems} />
          </section>
        ) : null}

        <section>
          <SectionHeading title="Останні результати" />
          {recent.length > 0 ? (
            <>
              <ul className="grid grid--matches">
                {recent.map((item) => (
                  <MatchRow
                    key={item.id}
                    match={item}
                    teamNames={teamsById}
                    stageLabel={tournamentById[item.tournamentId]?.name ?? ""}
                  />
                ))}
              </ul>
            </>
          ) : (
            <EmptyState title="Результатів поки немає" text="Підсумки матчів з’являться після перших ігор." />
          )}
        </section>

        <section>
          <SectionHeading title="Архів турнірів" href="/archive" linkLabel="Відкрити архів" />
          {archived.length > 0 ? (
            <div className="grid">
              {archived.map(({ tournament, teams }) => (
                <TournamentCard key={tournament.id} tournament={tournament} teamsCount={teams.length} coverUrl={covers[tournament.id]} />
              ))}
            </div>
          ) : (
            <EmptyState title="Архів поки порожній" text="Завершені турніри зберігатимуться тут." />
          )}
        </section>
      </div>
    </>
  );
}
