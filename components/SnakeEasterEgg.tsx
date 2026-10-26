"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const GRID = 16;
const CELL = 20;
const SIZE = GRID * CELL;
const BEST_KEY = "fsplmv-snake-best";

type Point = { x: number; y: number };
type Dir = "up" | "down" | "left" | "right";

const VECTORS: Record<Dir, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

type Phase = "ready" | "playing" | "over";

interface Game {
  snake: Point[];
  dir: Dir;
  queue: Dir[];
  food: Point;
  score: number;
  phase: Phase;
}

function randomFood(snake: Point[]): Point {
  const free: Point[] = [];
  for (let x = 0; x < GRID; x += 1) {
    for (let y = 0; y < GRID; y += 1) {
      if (!snake.some((s) => s.x === x && s.y === y)) free.push({ x, y });
    }
  }
  return free[Math.floor(Math.random() * free.length)] ?? { x: 0, y: 0 };
}

function newGame(phase: Phase = "ready"): Game {
  const mid = Math.floor(GRID / 2);
  const snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  return { snake, dir: "right", queue: [], food: randomFood(snake), score: 0, phase };
}

function readBest(): number {
  try {
    const value = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function writeBest(value: number) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // ignore: storage can be unavailable
  }
}

function draw(ctx: CanvasRenderingContext2D, game: Game) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  for (let x = 0; x < GRID; x += 1) {
    for (let y = 0; y < GRID; y += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#eaf6ec" : "#dff0e3";
      ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
  }

  // мяч
  const fx = game.food.x * CELL + CELL / 2;
  const fy = game.food.y * CELL + CELL / 2;
  ctx.beginPath();
  ctx.arc(fx, fy, CELL * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#1f3d2a";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(fx, fy, CELL * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = "#1f3d2a";
  ctx.fill();

  // змея
  game.snake.forEach((segment, index) => {
    const pad = index === 0 ? 1 : 2;
    const x = segment.x * CELL + pad;
    const y = segment.y * CELL + pad;
    const size = CELL - pad * 2;
    ctx.fillStyle = index === 0 ? "#24583a" : index % 2 === 0 ? "#347747" : "#3f8a55";
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 5);
    ctx.fill();
  });

  // глаза
  const head = game.snake[0];
  const v = VECTORS[game.dir];
  const cx = head.x * CELL + CELL / 2 + v.x * 4;
  const cy = head.y * CELL + CELL / 2 + v.y * 4;
  const px = -v.y * 4;
  const py = v.x * 4;
  ctx.fillStyle = "#ffffff";
  [[cx + px, cy + py], [cx - px, cy - py]].forEach(([ex, ey]) => {
    ctx.beginPath();
    ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#1f3d2a";
  [[cx + px + v.x, cy + py + v.y], [cx - px + v.x, cy - py + v.y]].forEach(([ex, ey]) => {
    ctx.beginPath();
    ctx.arc(ex, ey, 1.2, 0, Math.PI * 2);
    ctx.fill();
  });
}

export default function SnakeEasterEgg() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game>(newGame());
  const timerRef = useRef<number | null>(null);
  const touchRef = useRef<Point | null>(null);

  const [open, setOpen] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");

  const render = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) draw(ctx, gameRef.current);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    const game = gameRef.current;
    game.phase = "over";
    stopTimer();
    setPhase("over");
    setBest((prev) => {
      if (game.score > prev) {
        writeBest(game.score);
        return game.score;
      }
      return prev;
    });
  }, [stopTimer]);

  const tick = useCallback(() => {
    const game = gameRef.current;
    if (game.phase !== "playing") return;

    const next = game.queue.shift();
    if (next && next !== OPPOSITE[game.dir]) game.dir = next;

    const v = VECTORS[game.dir];
    const head = game.snake[0];
    const target = { x: head.x + v.x, y: head.y + v.y };
    const ate = target.x === game.food.x && target.y === game.food.y;
    const body = ate ? game.snake : game.snake.slice(0, -1);

    const hitWall = target.x < 0 || target.y < 0 || target.x >= GRID || target.y >= GRID;
    const hitSelf = body.some((s) => s.x === target.x && s.y === target.y);
    if (hitWall || hitSelf) {
      finish();
      render();
      return;
    }

    game.snake = [target, ...body];
    if (ate) {
      game.score += 1;
      setScore(game.score);
      if (game.snake.length >= GRID * GRID) {
        render();
        finish();
        return;
      }
      game.food = randomFood(game.snake);
      // с каждым мячом чуть быстрее, но не быстрее 120 мс
      stopTimer();
      timerRef.current = window.setInterval(tick, Math.max(120, 230 - game.score * 3));
    }
    render();
  }, [finish, render, stopTimer]);

  const start = useCallback(() => {
    stopTimer();
    gameRef.current = newGame("playing");
    setScore(0);
    setPhase("playing");
    render();
    timerRef.current = window.setInterval(tick, 230);
  }, [render, stopTimer, tick]);

  const turn = useCallback(
    (dir: Dir) => {
      const game = gameRef.current;
      if (game.phase === "ready" || game.phase === "over") {
        start();
        gameRef.current.dir = dir === "left" ? "right" : dir;
        return;
      }
      const last = game.queue[game.queue.length - 1] ?? game.dir;
      if (dir !== last && dir !== OPPOSITE[last] && game.queue.length < 3) game.queue.push(dir);
    },
    [start],
  );

  const openGame = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    gameRef.current = newGame();
    setScore(0);
    setPhase("ready");
    setBest(readBest());
    dialog.showModal();
    setOpen(true);
  };

  const closeGame = () => {
    stopTimer();
    dialogRef.current?.close();
  };

  useEffect(() => {
    if (open) render();
  }, [open, render]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      stopTimer();
      setOpen(false);
    };
    dialog.addEventListener("close", onClose);
    return () => {
      dialog.removeEventListener("close", onClose);
      stopTimer();
    };
  }, [stopTimer]);

  useEffect(() => {
    if (!open) return;
    const map: Record<string, Dir> = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      w: "up",
      s: "down",
      a: "left",
      d: "right",
      ц: "up",
      ы: "down",
      ф: "left",
      в: "right",
    };
    const onKey = (event: KeyboardEvent) => {
      const dir = map[event.key] ?? map[event.key.toLowerCase()];
      if (dir) {
        event.preventDefault();
        turn(dir);
      } else if (event.key === " " || event.key === "Enter") {
        if (gameRef.current.phase !== "playing") {
          event.preventDefault();
          start();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, start, turn]);

  const onTouchStart = (event: React.TouchEvent) => {
    const t = event.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    const from = touchRef.current;
    touchRef.current = null;
    if (!from) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - from.x;
    const dy = t.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
      if (gameRef.current.phase !== "playing") start();
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? "right" : "left");
    else turn(dy > 0 ? "down" : "up");
  };

  return (
    <>
      <button
        type="button"
        className="egg-ball"
        onClick={openGame}
        aria-label="Маленький сюрприз"
        title="🙂"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 7.5l3.4 2.5-1.3 4h-4.2l-1.3-4z" fill="currentColor" />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        className="snake"
        aria-label="Змійка"
        onClick={(event) => {
          if (event.target === dialogRef.current) closeGame();
        }}
      >
        <div className="snake__box">
          <div className="snake__top">
            <p className="snake__title">Змійка</p>
            <p className="snake__score">
              Рахунок: <strong>{score}</strong> · Рекорд: <strong>{Math.max(best, score)}</strong>
            </p>
            <button type="button" className="snake__close" onClick={closeGame} aria-label="Закрити">
              ✕
            </button>
          </div>

          <div className="snake__field" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <canvas ref={canvasRef} width={SIZE} height={SIZE} className="snake__canvas" />
            {phase !== "playing" ? (
              <div className="snake__overlay">
                <p className="snake__overlay-title">
                  {phase === "over" ? `Гру закінчено: ${score}` : "Збирай м’ячі"}
                </p>
                <button type="button" className="btn btn--primary" onClick={start}>
                  {phase === "over" ? "Ще раз" : "Грати"}
                </button>
                <p className="snake__hint">Стрілки / WASD або свайп</p>
              </div>
            ) : null}
          </div>

          <div className="snake__pad" aria-label="Керування">
            <button type="button" className="snake__key snake__key--up" onClick={() => turn("up")} aria-label="Вгору">▲</button>
            <button type="button" className="snake__key snake__key--left" onClick={() => turn("left")} aria-label="Вліво">◀</button>
            <button type="button" className="snake__key snake__key--down" onClick={() => turn("down")} aria-label="Вниз">▼</button>
            <button type="button" className="snake__key snake__key--right" onClick={() => turn("right")} aria-label="Вправо">▶</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
