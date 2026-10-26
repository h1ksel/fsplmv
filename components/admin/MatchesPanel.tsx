"use client";

import { useMemo, useState, type FormEvent } from "react";
import { roundTitle } from "@/lib/format";
import { buildRoundRobin, buildThirdPlaceMatch } from "@/lib/admin-utils";
import { getBrowserClient } from "@/lib/supabase/client";
import type { DocumentRow, MatchRow, NewMatch, TeamRow, TournamentRow } from "@/types/db";
import BracketCreator from "./BracketCreator";
import { useRole } from "./role";
import ScoreEditor from "./ScoreEditor";

interface Props {
  tournament: TournamentRow;
  teams: TeamRow[];
  matches: MatchRow[];
  documents?: DocumentRow[];
  canManage?: boolean;
  notify: (message: string) => void;
  reload: () => Promise<void>;
}

export default function MatchesPanel({ tournament, teams, matches, documents = [], canManage = true, notify, reload }: Props) {
  const isAdmin = useRole() === "admin";
  const [error, setError] = useState("");
  const [groupRound, setGroupRound] = useState("1");
  const [groupHome, setGroupHome] = useState("");
  const [groupAway, setGroupAway] = useState("");

  const teamNames = useMemo(() => Object.fromEntries(teams.map((team) => [team.id, team.name])), [teams]);
  const playoff = matches.filter((item) => item.stage === "playoff");
  const group = matches.filter((item) => item.stage === "group");
  const playoffRounds = Math.max(0, ...playoff.map((item) => item.round));
  const hasThirdPlace = playoff.some((item) => item.is_third_place);
  const hasPlayoff = tournament.format !== "groups";
  const hasGroups = tournament.format !== "playoff";

  async function insertMatches(rows: NewMatch[], message: string): Promise<boolean> {
    const sb = getBrowserClient();
    if (!sb) return false;
    setError("");
    const { error: insertError } = await sb.from("matches").insert(rows);
    if (insertError) {
      setError(insertError.message);
      return false;
    }
    notify(message);
    await reload();
    return true;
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

  function createRoundRobin() {
    if (teams.length < 2) return setError("Додайте щонайменше дві команди");
    void insertMatches(buildRoundRobin(tournament.id, teams.map((team) => team.id)), "Матчі групового етапу створено");
  }

  function addThirdPlace() {
    void insertMatches([buildThirdPlaceMatch(tournament.id, playoffRounds)], "Матч за 3 місце додано");
  }

  function addGroupMatch(event: FormEvent) {
    event.preventDefault();
    const round = Number(groupRound);
    if (!Number.isInteger(round) || round < 1) return setError("Номер туру має бути числом від 1");
    if (!groupHome || !groupAway) return setError("Виберіть обидві команди");
    if (groupHome === groupAway) return setError("Виберіть дві різні команди");
    const inRound = group.filter((item) => item.round === round);
    const position = inRound.length > 0 ? Math.max(...inRound.map((item) => item.position)) + 1 : 0;
    void insertMatches(
      [{
        tournament_id: tournament.id,
        stage: "group",
        round,
        position,
        home_team_id: groupHome,
        away_team_id: groupAway,
        status: "scheduled",
        is_third_place: false,
      }],
      "Матч додано",
    ).then((ok) => {
      if (ok) {
        setGroupHome("");
        setGroupAway("");
      }
    });
  }

  // Які команди можна ставити в матч плей-оф:
  // 1 раунд: усі, крім тих, що вже стоять в інших матчах цього раунду.
  // Далі: лише переможці завершених матчів попереднього раунду та команди, яких у попередніх раундах немає (вільний прохід).
  function playoffPool(match: MatchRow): { pool: TeamRow[]; note?: string } {
    const sameRound = playoff.filter((item) => item.round === match.round && item.id !== match.id && !item.is_third_place);
    const taken = new Set(sameRound.flatMap((item) => [item.home_team_id, item.away_team_id]).filter((id): id is string => Boolean(id)));
    const own = new Set([match.home_team_id, match.away_team_id].filter((id): id is string => Boolean(id)));

    if (match.is_third_place) {
      const semis = playoff.filter((item) => item.round === match.round - 1 && !item.is_third_place && item.status === "finished");
      const losers = new Set<string>();
      for (const item of semis) {
        if (item.home_score === null || item.away_score === null || item.home_score === item.away_score) continue;
        const loser = item.home_score > item.away_score ? item.away_team_id : item.home_team_id;
        if (loser) losers.add(loser);
      }
      return {
        pool: teams.filter((team) => losers.has(team.id) || own.has(team.id)),
        note: "Тут доступні лише ті, хто програв у півфіналі.",
      };
    }

    if (match.round === 1) {
      return { pool: teams.filter((team) => !taken.has(team.id) || own.has(team.id)) };
    }

    const earlier = playoff.filter((item) => item.round < match.round && !item.is_third_place);
    const seen = new Set(earlier.flatMap((item) => [item.home_team_id, item.away_team_id]).filter((id): id is string => Boolean(id)));
    const winners = new Set<string>();
    for (const item of earlier.filter((entry) => entry.round === match.round - 1 && entry.status === "finished")) {
      if (item.home_score === null || item.away_score === null || item.home_score === item.away_score) continue;
      const winner = item.home_score > item.away_score ? item.home_team_id : item.away_team_id;
      if (winner) winners.add(winner);
    }
    return {
      pool: teams.filter((team) => ((winners.has(team.id) || !seen.has(team.id)) && !taken.has(team.id)) || own.has(team.id)),
      note: "Тут доступні переможці попереднього раунду та команди, які ще не грали (вільний прохід).",
    };
  }

  // Чи вже зіграно матчі, куди потрапляють команди цього матчу (щоб попередити про скидання).
  function downstreamPlayed(match: MatchRow): boolean {
    if (match.stage !== "playoff" || match.is_third_place || match.round >= playoffRounds) return false;
    const played = (item: MatchRow) => item.status !== "scheduled" || item.home_score !== null || item.away_score !== null;
    const next = playoff.find((item) => !item.is_third_place && item.round === match.round + 1 && item.position === Math.floor(match.position / 2));
    const third = match.round === playoffRounds - 1 ? playoff.find((item) => item.is_third_place) : undefined;
    return Boolean((next && played(next)) || (third && played(third)));
  }

  const playoffRoundsList = Array.from({ length: playoffRounds }, (_, index) => index + 1);
  const groupRoundsList = [...new Set(group.map((item) => item.round))].sort((a, b) => a - b);

  const saved = async (message: string) => {
    notify(message);
    await reload();
  };

  return (
    <section className="stack">
      <h2>Матчі</h2>
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}

      {canManage && hasGroups && group.length === 0 ? (
        <div className="card stack stack--tight">
          <h3>Груповий етап</h3>
          <p className="muted">Кожна команда зіграє з кожною. Матчі розподіляться по турах автоматично. Нижче можна додавати матчі й вручну.</p>
          <button type="button" className="btn btn--secondary" onClick={createRoundRobin}>Створити матчі групового етапу</button>
        </div>
      ) : null}

      {canManage && hasPlayoff && playoff.length === 0 ? (
        <BracketCreator tournamentId={tournament.id} teams={teams} create={insertMatches} fail={setError} />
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
                  key={`${item.id}-${item.status}-${item.home_score}-${item.away_score}-${item.home_team_id}-${item.away_team_id}-${playoffPool(item).pool.map((team) => team.id).join(",")}`}
                  match={item}
                  teams={teams}
                  teamPool={playoffPool(item).pool}
                  poolNote={playoffPool(item).note}
                  teamNames={teamNames}
                  docs={documents.filter((doc) => doc.match_id === item.id)}
                  limited={!isAdmin}
                  warnReset={downstreamPlayed(item)}
                  label={item.is_third_place ? "Матч за 3 місце" : roundTitle(playoffRounds, round)}
                  onSaved={saved}
                />
              ))}
          </ul>
        </div>
      ))}

      {canManage && playoff.length > 0 && !hasThirdPlace && playoffRounds >= 2 ? (
        <div>
          <button type="button" className="btn btn--secondary btn--small" onClick={addThirdPlace}>Додати матч за 3 місце</button>
        </div>
      ) : null}

      {groupRoundsList.map((round) => (
        <div key={`g${round}`} className="stack stack--tight">
          <h3>Груповий етап, тур {round}</h3>
          <ul className="grid grid--matches">
            {group
              .filter((item) => item.round === round)
              .sort((a, b) => a.position - b.position)
              .map((item) => (
                <ScoreEditor
                  key={`${item.id}-${item.status}-${item.home_score}-${item.away_score}-${item.home_team_id}-${item.away_team_id}`}
                  match={item}
                  teams={teams}
                  teamNames={teamNames}
                  docs={documents.filter((doc) => doc.match_id === item.id)}
                  limited={!isAdmin}
                  warnReset={downstreamPlayed(item)}
                  label={`Тур ${round}`}
                  canDelete={canManage}
                  onSaved={saved}
                />
              ))}
          </ul>
        </div>
      ))}

      {canManage && hasGroups && teams.length >= 2 ? (
        <form className="card stack stack--tight" onSubmit={addGroupMatch}>
          <h3>Додати матч групового етапу</h3>
          <div className="form__row">
            <label className="field">
              <span className="field__label">Тур</span>
              <input type="number" min={1} inputMode="numeric" value={groupRound} onChange={(e) => setGroupRound(e.target.value)} />
            </label>
          </div>
          <div className="form__row">
            <label className="field">
              <span className="field__label">Команда 1</span>
              <select value={groupHome} onChange={(e) => setGroupHome(e.target.value)}>
                <option value="">Виберіть команду</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>{team.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field__label">Команда 2</span>
              <select value={groupAway} onChange={(e) => setGroupAway(e.target.value)}>
                <option value="">Виберіть команду</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>{team.name}</option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit" className="btn btn--secondary">Додати матч</button>
        </form>
      ) : null}

      {canManage && (playoff.length > 0 || group.length > 0) ? (
        <div className="admin-danger">
          {playoff.length > 0 ? <button type="button" className="btn btn--danger btn--small" onClick={() => clear("playoff")}>Видалити сітку</button> : null}
          {group.length > 0 ? <button type="button" className="btn btn--danger btn--small" onClick={() => clear("group")}>Видалити матчі групи</button> : null}
        </div>
      ) : null}
    </section>
  );
}
