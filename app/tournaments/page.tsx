import type { Metadata } from "next";
import TournamentBrowser from "@/components/tournament/TournamentBrowser";
import { Breadcrumbs } from "@/components/ui";
import { coverUrlMap } from "@/lib/photos";
import { repository } from "@/lib/repository";

export const metadata: Metadata = { title: "Турніри" };

export const dynamic = "force-dynamic";

export default async function TournamentsPage() {
  const tournaments = await repository.getTournaments();
  const counts = Object.fromEntries(
    await Promise.all(
      tournaments.map(async (item) => [item.id, (await repository.getTeams(item.id)).length] as const),
    ),
  );

  const covers = coverUrlMap(await repository.getCoverPhotos());

  return (
    <div className="container page stack">
      <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Турніри" }]} />
      <h1>Турніри</h1>
      <TournamentBrowser
        tournaments={tournaments}
        teamsCounts={counts}
        covers={covers}
        variant="catalog"
        emptyTitle="Поки турнірів немає"
        emptyText="Коли з’являться перші турніри, їх буде показано тут."
      />
    </div>
  );
}
