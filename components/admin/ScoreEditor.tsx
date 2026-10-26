"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { matchStatusLabel } from "@/lib/format";
import { getBrowserClient } from "@/lib/supabase/client";
import type { MatchStatus } from "@/types";
import type { DocumentRow, MatchRow, TeamRow } from "@/types/db";
import DocumentsEditor from "./DocumentsEditor";

interface Props {
  match: MatchRow;
  teams: TeamRow[];
  teamPool?: TeamRow[];
  poolNote?: string;
  docs?: DocumentRow[];
  limited?: boolean;
  warnReset?: boolean;
  teamNames: Record<string, string>;
  label: string;
  canDelete?: boolean;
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

export default function ScoreEditor({ match, teams, teamPool, poolNote, docs = [], limited = false, warnReset = false, teamNames, label, canDelete = false, onSaved }: Props) {
  const [home, setHome] = useState(match.home_score ?? 0);
  const [away, setAway] = useState(match.away_score ?? 0);
  const [status, setStatus] = useState<MatchStatus>(match.status);
  const [startsAt, setStartsAt] = useState(match.starts_at ? match.starts_at.slice(0, 16) : "");
  const [homeTeam, setHomeTeam] = useState(match.home_team_id ?? "");
  const [awayTeam, setAwayTeam] = useState(match.away_team_id ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Список для вибору: лише дозволені команди, без уже вибраної в сусідньому полі цього матчу.
  const pool = teamPool ?? teams;
  const optionsFor = (current: string, other: string) =>
    pool.filter((team) => team.id === current || team.id !== other);
  const homeOptions = optionsFor(homeTeam, awayTeam);
  const awayOptions = optionsFor(awayTeam, homeTeam);

  const ready = Boolean(match.home_team_id && match.away_team_id);
  const homeName = match.home_team_id ? teamNames[match.home_team_id] : "Визначиться";
  const awayName = match.away_team_id ? teamNames[match.away_team_id] : "Визначиться";

  async function save(nextStatus: MatchStatus) {
    const sb = getBrowserClient();
    if (!sb) return;
    if (warnReset) {
      const oldWinner = match.status === "finished" && match.home_score !== null && match.away_score !== null && match.home_score !== match.away_score
        ? (match.home_score > match.away_score ? match.home_team_id : match.away_team_id)
        : null;
      const newWinner = nextStatus === "finished" && home !== away ? (home > away ? match.home_team_id : match.away_team_id) : null;
      if (oldWinner !== newWinner && !window.confirm("Наступні матчі з цими командами вже зіграні. Якщо змінити переможця, ці матчі буде скинуто, а команди в сітці оновляться. Продовжити?")) return;
    }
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
    const { error: updateError } = await sb.rpc("set_match_time", {
      p_match: match.id,
      p_starts_at: startsAt || null, // як і раніше: час зберігається без зсуву часових поясів
    });
    if (updateError && /could not find|schema cache|does not exist/i.test(updateError.message)) {
      // migration-006 ще не виконано: старий спосіб збереження часу.
      const legacy = await sb.from("matches").update({ starts_at: startsAt || null }).eq("id", match.id);
      if (legacy.error) setError(legacy.error.message);
      return;
    }
    if (updateError) setError(updateError.message);
  }

  async function saveTeams() {
    const sb = getBrowserClient();
    if (!sb) return;
    if (homeTeam && homeTeam === awayTeam) return setError("Виберіть дві різні команди");
    setBusy(true);
    setError("");
    let { error: updateError } = await sb.rpc("set_match_teams", {
      p_match: match.id,
      p_home: homeTeam || null,
      p_away: awayTeam || null,
    });
    if (updateError && /could not find|schema cache|does not exist/i.test(updateError.message)) {
      // migration-008 ще не виконано: старий спосіб (лише для адміністратора).
      ({ error: updateError } = await sb
        .from("matches")
        .update({ home_team_id: homeTeam || null, away_team_id: awayTeam || null })
        .eq("id", match.id));
    }
    setBusy(false);
    if (updateError) return setError(updateError.message);
    onSaved("Команди матчу збережено");
  }

  async function removeMatch() {
    if (!window.confirm("Видалити цей матч?")) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: deleteError } = await sb.from("matches").delete().eq("id", match.id);
    if (deleteError) return setError(deleteError.message);
    onSaved("Матч видалено");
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
      <details className="match-teams">
        <summary>Команди матчу</summary>
        <div className="stack stack--tight">
          <label className="field">
            <span className="field__label">Команда 1</span>
            <select value={homeTeam} onChange={(e) => setHomeTeam(e.target.value)}>
              <option value="">Визначиться</option>
              {homeOptions.map((team) => (
                <option key={team.id} value={team.id}>{team.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Команда 2</span>
            <select value={awayTeam} onChange={(e) => setAwayTeam(e.target.value)}>
              <option value="">Визначиться</option>
              {awayOptions.map((team) => (
                <option key={team.id} value={team.id}>{team.name}</option>
              ))}
            </select>
          </label>
          {poolNote ? <p className="muted">{poolNote}</p> : null}
          {pool.length === 0 ? <p className="muted">Немає доступних команд для вибору.</p> : null}
          {match.status === "finished" ? (
            <p className="muted">Матч уже завершено. Після зміни команд збережіть результат ще раз.</p>
          ) : null}
          <div className="score-card__actions">
            <button type="button" className="btn btn--secondary btn--small" disabled={busy} onClick={saveTeams}>Зберегти команди</button>
            {canDelete ? (
              <button type="button" className="btn btn--danger btn--small" onClick={removeMatch}>Видалити матч</button>
            ) : null}
          </div>
        </div>
      </details>
      {limited ? null : (
      <details className="match-teams">
        <summary>Регламент і файли{docs.length > 0 ? ` (${docs.length})` : ""}</summary>
        <DocumentsEditor tournamentId={match.tournament_id} matchId={match.id} docs={docs} onChanged={onSaved} />
      </details>
      )}
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
    </li>
  );
}
