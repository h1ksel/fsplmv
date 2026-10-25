"use client";

import { useMemo, useState } from "react";
import { roundTitle } from "@/lib/format";
import { buildBracket, buildRoundRobin, isPowerOfTwo, shuffle } from "@/lib/admin-utils";
import { getBrowserClient } from "@/lib/supabase/client";
import type { MatchRow, TeamRow, TournamentRow } from "@/types/db";
import ScoreEditor from "./ScoreEditor";

interface Props {
  tournament: TournamentRow;
  teams: TeamRow[];
  matches: MatchRow[];
  notify: (message: string) => void;
  reload: () => Promise<void>;
}

export default function MatchesPanel({ tournament, teams, matches, notify, reload }: Props) {
  const [selected, setSelected] = useState<string[]>(() => teams.map((team) => team.id));
  const [random, setRandom] = useState(true);
  const [error, setError] = useState("");

  const teamNames = useMemo(() => Object.fromEntries(teams.map((team) => [team.id, team.name])), [teams]);
  const playoff = matches.filter((item) => item.stage === "playoff");
  const group = matches.filter((item) => item.stage === "group");
  const playoffRounds = Math.max(0, ...playoff.map((item) => item.round));
  const hasPlayoff = tournament.format !== "groups";
  const hasGroups = tournament.format !== "playoff";

  async function insertMatches(rows: object[], message: string) {
    const sb = getBrowserClient();
    if (!sb) return;
    setError("");
    const { error: insertError } = await sb.from("matches").insert(rows);
    if (insertError) return setError(insertError.message);
    notify(message);
    await reload();
  }

  async function clear(stage: "group" | "playoff") {
    const text = stage === "playoff" ? "Видалити всю турнірну сітку разом з результатами?" : "Видалити всі матчі групового етапу разом з результатами?";
    if (!window.confirm(text)) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: deleteError } = await sb.from("matches").delete().eq("tournament_id", tournament.id).eq("stage", stage);
    if (deleteError) return setError(deleteError.message);
    notify("Видалено");
    await reload();
  }

  function createBracket() {
    if (!isPowerOfTwo(selected.length)) {
      return setError("Для сітки потрібна кількість команд 2, 4, 8, 16 або 32. Зараз вибрано: " + selected.length);
    }
    const ordered = teams.filter((team) => selected.includes(team.id)).map((team) => team.id);
    void insertMatches(buildBracket(tournament.id, random ? shuffle(ordered) : ordered), "Сітку створено");
  }

  function createRoundRobin() {
    if (teams.length < 2) return setError("Додайте щонайменше дві команди");
    void insertMatches(buildRoundRobin(tournament.id, teams.map((team) => team.id)), "Матчі групового етапу створено");
  }

  const playoffRoundsList = Array.from({ length: playoffRounds }, (_, index) => index + 1);
  const groupRoundsList = [...new Set(group.map((item) => item.round))].sort((a, b) => a - b);

  return (
    <section className="stack">
      <h2>Матчі</h2>
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}

      {hasGroups && group.length === 0 ? (
        <div className="card stack stack--tight">
          <h3>Груповий етап</h3>
          <p className="muted">Кожна команда зіграє з кожною. Матчі розподіляться по турах автоматично.</p>
          <button type="button" className="btn btn--secondary" onClick={createRoundRobin}>Створити матчі групового етапу</button>
        </div>
      ) : null}

      {hasPlayoff && playoff.length === 0 ? (
        <div className="card stack stack--tight">
          <h3>Турнірна сітка</h3>
          <p className="muted">Виберіть команди сітки. Їх кількість має бути 2, 4, 8, 16 або 32.</p>
          <ul className="team-pick">
            {teams.map((team) => (
              <li key={team.id}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={selected.includes(team.id)}
                    onChange={(e) =>
                      setSelected((current) => (e.target.checked ? [...current, team.id] : current.filter((id) => id !== team.id)))
                    }
                  />
                  {team.name}
                </label>
              </li>
            ))}
          </ul>
          <label className="check">
            <input type="checkbox" checked={random} onChange={(e) => setRandom(e.target.checked)} />
            Випадковий порядок (жеребкування)
          </label>
          <button type="button" className="btn btn--secondary" onClick={createBracket}>Створити сітку ({selected.length})</button>
        </div>
      ) : null}

      {playoffRoundsList.map((round) => (
        <div key={`p${round}`} className="stack stack--tight">
          <h3>{roundTitle(playoffRounds, round)}</h3>
          <ul className="grid grid--matches">
            {playoff
              .filter((item) => item.round === round)
              .sort((a, b) => a.position - b.position)
              .map((item) => (
                <ScoreEditor
                  key={`${item.id}-${item.status}-${item.home_score}-${item.away_score}-${item.home_team_id}-${item.away_team_id}`}
                  match={item}
                  teamNames={teamNames}
                  label={roundTitle(playoffRounds, round)}
                  onSaved={async (message) => {
                    notify(message);
                    await reload();
                  }}
                />
              ))}
          </ul>
        </div>
      ))}

      {groupRoundsList.map((round) => (
        <div key={`g${round}`} className="stack stack--tight">
          <h3>Груповий етап, тур {round}</h3>
          <ul className="grid grid--matches">
            {group
              .filter((item) => item.round === round)
              .sort((a, b) => a.position - b.position)
              .map((item) => (
                <ScoreEditor
                  key={`${item.id}-${item.status}-${item.home_score}-${item.away_score}`}
                  match={item}
                  teamNames={teamNames}
                  label={`Тур ${round}`}
                  onSaved={async (message) => {
                    notify(message);
                    await reload();
                  }}
                />
              ))}
          </ul>
        </div>
      ))}

      {playoff.length > 0 || group.length > 0 ? (
        <div className="admin-danger">
          {playoff.length > 0 ? <button type="button" className="btn btn--danger btn--small" onClick={() => clear("playoff")}>Видалити сітку</button> : null}
          {group.length > 0 ? <button type="button" className="btn btn--danger btn--small" onClick={() => clear("group")}>Видалити матчі групи</button> : null}
        </div>
      ) : null}
    </section>
  );
}
