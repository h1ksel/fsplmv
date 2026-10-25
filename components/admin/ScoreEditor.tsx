"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { matchStatusLabel } from "@/lib/format";
import { getBrowserClient } from "@/lib/supabase/client";
import type { MatchStatus } from "@/types";
import type { MatchRow } from "@/types/db";

interface Props {
  match: MatchRow;
  teamNames: Record<string, string>;
  label: string;
  onSaved: (message: string) => void;
}

const statuses: MatchStatus[] = ["scheduled", "live", "finished"];

function Stepper({ value, onChange, label }: { value: number; onChange: (value: number) => void; label: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" className="stepper__btn" onClick={() => onChange(Math.max(0, value - 1))} aria-label="Мінус один">
        <Minus size={20} aria-hidden="true" />
      </button>
      <input
        className="stepper__value"
        inputMode="numeric"
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0))}
      />
      <button type="button" className="stepper__btn" onClick={() => onChange(value + 1)} aria-label="Плюс один">
        <Plus size={20} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function ScoreEditor({ match, teamNames, label, onSaved }: Props) {
  const [home, setHome] = useState(match.home_score ?? 0);
  const [away, setAway] = useState(match.away_score ?? 0);
  const [status, setStatus] = useState<MatchStatus>(match.status);
  const [startsAt, setStartsAt] = useState(match.starts_at ? match.starts_at.slice(0, 16) : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const ready = Boolean(match.home_team_id && match.away_team_id);
  const homeName = match.home_team_id ? teamNames[match.home_team_id] : "Визначиться";
  const awayName = match.away_team_id ? teamNames[match.away_team_id] : "Визначиться";

  async function save(nextStatus: MatchStatus) {
    const sb = getBrowserClient();
    if (!sb) return;
    setBusy(true);
    setError("");
    const { error: rpcError } = await sb.rpc("set_match_result", {
      p_match: match.id,
      p_home: nextStatus === "scheduled" ? null : home,
      p_away: nextStatus === "scheduled" ? null : away,
      p_status: nextStatus,
    });
    setBusy(false);
    if (rpcError) return setError(rpcError.message);
    onSaved(`Збережено: ${homeName} — ${awayName}`);
  }

  async function saveDate() {
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: updateError } = await sb
      .from("matches")
      .update({ starts_at: startsAt || null })
      .eq("id", match.id);
    if (updateError) setError(updateError.message);
  }

  return (
    <li className="card score-card">
      <div className="score-card__head">
        <span className="muted">{label}</span>
        <span className={`badge badge--${match.status}`}>{matchStatusLabel[match.status]}</span>
      </div>

      {ready ? (
        <>
          <div className="score-card__side">
            <span className="score-card__name">{homeName}</span>
            <Stepper value={home} onChange={setHome} label={`Рахунок: ${homeName}`} />
          </div>
          <div className="score-card__side">
            <span className="score-card__name">{awayName}</span>
            <Stepper value={away} onChange={setAway} label={`Рахунок: ${awayName}`} />
          </div>

          <div className="filter-group" role="group" aria-label="Статус матчу">
            {statuses.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip${status === item ? " chip--active" : ""}`}
                aria-pressed={status === item}
                onClick={() => setStatus(item)}
              >
                {matchStatusLabel[item]}
              </button>
            ))}
          </div>

          <div className="score-card__actions">
            <button type="button" className="btn btn--secondary" disabled={busy} onClick={() => save(status)}>
              Зберегти
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={busy}
              onClick={() => {
                setStatus("finished");
                void save("finished");
              }}
            >
              <Check size={18} aria-hidden="true" /> Матч завершено
            </button>
          </div>

          <label className="field">
            <span className="field__label">Дата й час</span>
            <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} onBlur={saveDate} />
          </label>
        </>
      ) : (
        <>
          <p>{homeName} — {awayName}</p>
          <p className="muted">Матч стане доступним, коли визначаться обидві команди.</p>
        </>
      )}
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
    </li>
  );
}
