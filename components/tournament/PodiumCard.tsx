import Link from "next/link";
import { Medal, Trophy } from "lucide-react";
import type { Podium } from "@/lib/podium";

interface Props {
  podium: Podium;
  teamNames: Record<string, string>;
  /** Підзаголовок, наприклад назва турніру. */
  subtitle?: string;
  href?: string;
  compact?: boolean;
}

export default function PodiumCard({ podium, teamNames, subtitle, href, compact = false }: Props) {
  const rows = [
    { place: 1, id: podium.first },
    { place: 2, id: podium.second },
    { place: 3, id: podium.third },
  ];
  const body = (
    <>
      <h2 className="h3 podium__title"><Trophy size={20} aria-hidden="true" /> Призери{subtitle ? <span className="podium__sub">{subtitle}</span> : null}</h2>
      <ol className="podium__list">
        {rows.map((row) => (
          <li key={row.place} className={`podium__item podium__item--${row.place}`}>
            <span className="podium__place"><Medal size={20} aria-hidden="true" /> {row.place} місце</span>
            <span className={`podium__name${row.id ? "" : " podium__name--empty"}`}>{row.id ? (teamNames[row.id] ?? "–") : "Визначиться"}</span>
          </li>
        ))}
      </ol>
    </>
  );
  const className = `card podium${compact ? " podium--compact" : ""}`;
  return href ? (
    <Link href={href} className={`${className} podium--link`} aria-label={`Призери${subtitle ? `: ${subtitle}` : ""}. Відкрити турнір`}>{body}</Link>
  ) : (
    <section className={className} aria-label="Призери турніру">{body}</section>
  );
}
