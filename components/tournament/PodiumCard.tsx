import { Medal, Trophy } from "lucide-react";
import type { Podium } from "@/lib/podium";

export default function PodiumCard({ podium, teamNames }: { podium: Podium; teamNames: Record<string, string> }) {
  const rows = [
    { place: 1, id: podium.first },
    { place: 2, id: podium.second },
    ...(podium.third ? [{ place: 3, id: podium.third }] : []),
  ];
  return (
    <section className="card podium" aria-label="Призери турніру">
      <h2 className="h3 podium__title"><Trophy size={20} aria-hidden="true" /> Призери</h2>
      <ol className="podium__list">
        {rows.map((row) => (
          <li key={row.place} className={`podium__item podium__item--${row.place}`}>
            <span className="podium__place"><Medal size={20} aria-hidden="true" /> {row.place} місце</span>
            <span className="podium__name">{teamNames[row.id] ?? "–"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
