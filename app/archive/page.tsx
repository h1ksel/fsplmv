import type { Metadata } from "next";
import TournamentBrowser from "@/components/tournament/TournamentBrowser";
import { Breadcrumbs } from "@/components/ui";
import { repository } from "@/lib/repository";

export const metadata: Metadata = { title: "Архів" };

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  const finished = (await repository.getTournaments()).filter((item) => item.status === "finished");
  const counts = Object.fromEntries(
    await Promise.all(
      finished.map(async (item) => [item.id, (await repository.getTeams(item.id)).length] as const),
    ),
  );

  return (
    <div className="container page stack">
      <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Архів" }]} />
      <h1>Архів турнірів</h1>
      <TournamentBrowser
        tournaments={finished}
        teamsCounts={counts}
        variant="archive"
        emptyTitle="Архів поки порожній"
        emptyText="Завершені турніри з’являться тут після закінчення змагань."
      />
    </div>
  );
}
