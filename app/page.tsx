import Link from "next/link";
import { ArrowRight } from "lucide-react";
import TournamentCard from "@/components/tournament/TournamentCard";
import { EmptyState, SectionHeading } from "@/components/ui";
import { coverUrlMap } from "@/lib/photos";
import { repository } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [tournaments, coverPhotos] = await Promise.all([
    repository.getTournaments(),
    repository.getCoverPhotos(),
  ]);
  const covers = coverUrlMap(coverPhotos);

  const details = await Promise.all(
    tournaments.map(async (item) => ({
      tournament: item,
      teams: await repository.getTeams(item.id),
    })),
  );
  const current = details.filter((item) => item.tournament.status !== "finished");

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
          <div className="hero__logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="ФСПЛМВ" />
          </div>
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
      </div>
    </>
  );
}
