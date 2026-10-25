"use client";

import { useState } from "react";
import { buildBracket, buildBracketAnyCount, emptySlots, nextPowerOfTwo, shuffle } from "@/lib/admin-utils";
import type { NewMatch, TeamRow } from "@/types/db";

type Mode = "auto" | "manual";

interface Props {
  tournamentId: string;
  teams: TeamRow[];
  create: (rows: NewMatch[], message: string) => Promise<boolean>;
  fail: (message: string) => void;
}

const sizes = [1, 2, 4, 8, 16];

export default function BracketCreator({ tournamentId, teams, create, fail }: Props) {
  const [mode, setMode] = useState<Mode>("auto");
  const [selected, setSelected] = useState<string[]>(() => teams.map((team) => team.id));
  const [random, setRandom] = useState(true);
  const [thirdPlace, setThirdPlace] = useState(false);
  const [firstRound, setFirstRound] = useState(4);

  const autoRounds = selected.length >= 2 ? Math.log2(nextPowerOfTwo(selected.length)) : 0;
  const byes = selected.length >= 2 ? nextPowerOfTwo(selected.length) - selected.length : 0;
  const manualRounds = Math.log2(firstRound) + 1;
  const rounds = mode === "auto" ? autoRounds : manualRounds;
  const thirdPlaceAvailable = rounds >= 2;

  async function createAuto() {
    if (selected.length < 2) return fail("Виберіть щонайменше дві команди");
    const ordered = teams.filter((team) => selected.includes(team.id)).map((team) => team.id);
    await create(buildBracketAnyCount(tournamentId, random ? shuffle(ordered) : ordered, thirdPlace), "Сітку створено");
  }

  async function createManual() {
    await create(
      buildBracket(tournamentId, emptySlots(firstRound), thirdPlace),
      "Порожню сітку створено. Виберіть команди в картках матчів",
    );
  }

  return (
    <div className="card stack stack--tight">
      <h3>Турнірна сітка</h3>

      <div className="filter-group" role="group" aria-label="Спосіб створення сітки">
        <button type="button" className={`chip${mode === "auto" ? " chip--active" : ""}`} aria-pressed={mode === "auto"} onClick={() => setMode("auto")}>
          Автоматично
        </button>
        <button type="button" className={`chip${mode === "manual" ? " chip--active" : ""}`} aria-pressed={mode === "manual"} onClick={() => setMode("manual")}>
          Вручну
        </button>
      </div>

      {mode === "auto" ? (
        <>
          <p className="muted">Поставте галочки біля команд, які грають у сітці. Підійде будь-яка кількість від 2.</p>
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
          {byes > 0 ? (
            <p className="notice" role="status">
              Команд: {selected.length}. {byes === 1 ? "Одна команда пройде" : `${byes} ${byes < 5 ? "команди пройдуть" : "команд пройдуть"}`} у другий раунд без гри (вільний прохід).
              {random ? " Хто саме — визначить жеребкування." : " Це будуть перші в списку команди."}
            </p>
          ) : null}
          <label className="check">
            <input type="checkbox" checked={random} onChange={(e) => setRandom(e.target.checked)} />
            Випадковий порядок (жеребкування)
          </label>
        </>
      ) : (
        <>
          <p className="muted">
            Створюється порожня сітка потрібного розміру. Команди в матчі ви ставите самі в кожній картці, у блоці «Команди матчу».
            Якщо команд менше, ніж місць, поставте команду одразу в наступний раунд.
          </p>
          <div className="filter-group" role="group" aria-label="Кількість матчів першого раунду">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                className={`chip${firstRound === size ? " chip--active" : ""}`}
                aria-pressed={firstRound === size}
                onClick={() => setFirstRound(size)}
              >
                {size} {size === 1 ? "матч" : size < 5 ? "матчі" : "матчів"}
              </button>
            ))}
          </div>
          <p className="muted">Місць для команд у першому раунді: {firstRound * 2}</p>
        </>
      )}

      <label className="check">
        <input type="checkbox" checked={thirdPlace && thirdPlaceAvailable} disabled={!thirdPlaceAvailable} onChange={(e) => setThirdPlace(e.target.checked)} />
        Додати матч за 3 місце
      </label>

      {mode === "auto" ? (
        <button type="button" className="btn btn--secondary" onClick={createAuto}>Створити сітку ({selected.length})</button>
      ) : (
        <button type="button" className="btn btn--secondary" onClick={createManual}>Створити порожню сітку</button>
      )}
    </div>
  );
}
