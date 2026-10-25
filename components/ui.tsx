import Link from "next/link";
import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { matchStatusLabel, tournamentStatusLabel } from "@/lib/format";
import type { MatchStatus, TournamentStatus } from "@/types";

export function TournamentStatusBadge({ status }: { status: TournamentStatus }) {
  return <span className={`badge badge--${status}`}>{tournamentStatusLabel[status]}</span>;
}

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  return <span className={`badge badge--${status}`}>{matchStatusLabel[status]}</span>;
}

export function DemoBadge() {
  return <span className="badge badge--demo">Демо</span>;
}

interface EmptyStateProps {
  title: string;
  text?: string;
  href?: string;
  linkLabel?: string;
  icon?: ReactNode;
}

export function EmptyState({ title, text, href, linkLabel, icon }: EmptyStateProps) {
  return (
    <div className="empty">
      <span className="empty__icon" aria-hidden="true">{icon ?? <Inbox size={26} strokeWidth={1.5} />}</span>
      <h3 className="empty__title">{title}</h3>
      {text ? <p className="empty__text">{text}</p> : null}
      {href && linkLabel ? (
        <Link href={href} className="btn btn--secondary">{linkLabel}</Link>
      ) : null}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Навігаційний ланцюжок" className="breadcrumbs">
      <ol>
        {items.map((item, index) => (
          <li key={item.label}>
            {item.href ? (
              <Link href={item.href}>{item.label}</Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
            {index < items.length - 1 ? <span className="breadcrumbs__sep" aria-hidden="true">/</span> : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SectionHeading({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {href && linkLabel ? <Link href={href} className="text-link">{linkLabel}</Link> : null}
    </div>
  );
}

interface FilterOption<T extends string> {
  value: T;
  label: string;
}

export function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="filter-group" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`chip${option.value === value ? " chip--active" : ""}`}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
