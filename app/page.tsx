import Link from "next/link";
import { ArrowRight } from "lucide-react";
import MatchRow from "@/components/tournament/MatchRow";
import TournamentCard from "@/components/tournament/TournamentCard";
import { DemoBadge, EmptyState, SectionHeading } from "@/components/ui";
import { repository } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [tournaments, recent] = await Promise.all([
    repository.getTournaments(),
    repository.getRecentResults(4),
  ]);

  const details = await Promise.all(
    tournaments.map(async (item) => ({
      tournament: item,
      teams: await repository.getTeams(item.id),
    })),
  );
  const teamsById = Object.fromEntries(details.flatMap((item) => item.teams.map((team) => [team.id, team.name])));
  const tournamentById = Object.fromEntries(tournaments.map((item) => [item.id, item]));

  const current = details.filter((item) => item.tournament.status !== "finished");
  const archived = details.filter((item) => item.tournament.status === "finished");

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <h1>Шкільні турніри</h1>
          <p className="hero__text">Розклад, турнірні сітки та результати змагань в одному місці</p>
          <Link href="/tournaments" className="btn btn--primary">
            До турнірів <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="container page stack stack--wide">
        <section>
          <SectionHeading title="Актуальні турніри" href="/tournaments" linkLabel="Усі турніри" />
          {current.length > 0 ? (
            <div className="grid">
              {current.map(({ tournament, teams }) => (
                <TournamentCard key={tournament.id} tournament={tournament} teamsCount={teams.length} />
              ))}
            </div>
          ) : (
            <EmptyState title="Поки турнірів немає" text="Актуальні турніри з’являться тут." />
          )}
        </section>

        <section>
          <SectionHeading title="Останні результати" />
          {recent.length > 0 ? (
            <>
              <p className="muted demo-note"><DemoBadge /> Зразки результатів для перевірки інтерфейсу</p>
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
                <TournamentCard key={tournament.id} tournament={tournament} teamsCount={teams.length} />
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
