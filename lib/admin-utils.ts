import type { NewMatch } from "@/types/db";

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z", и: "y", і: "i", ї: "i",
  й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh",
  ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "iu", я: "ia", ы: "y", э: "e", ё: "io", ъ: "",
};

export function slugify(name: string): string {
  const base = [...name.toLowerCase()]
    .map((char) => TRANSLIT[char] ?? char)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || "turnir"}-${Math.random().toString(36).slice(2, 6)}`;
}

export function isPowerOfTwo(count: number): boolean {
  return count >= 2 && (count & (count - 1)) === 0;
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildBracket(
  tournamentId: string,
  slots: (string | null)[],
  withThirdPlace: boolean,
): NewMatch[] {
  const rounds = Math.log2(slots.length);
  const matches: NewMatch[] = [];
  for (let round = 1; round <= rounds; round += 1) {
    const count = slots.length / 2 ** round;
    for (let position = 0; position < count; position += 1) {
      matches.push({
        tournament_id: tournamentId,
        stage: "playoff",
        round,
        position,
        home_team_id: round === 1 ? slots[position * 2] : null,
        away_team_id: round === 1 ? slots[position * 2 + 1] : null,
        status: "scheduled",
        is_third_place: false,
      });
    }
  }
  if (withThirdPlace && rounds >= 2) matches.push(buildThirdPlaceMatch(tournamentId, rounds));
  return matches;
}

function bitReversed(count: number): number[] {
  const bits = Math.log2(count);
  return Array.from({ length: count }, (_, index) => {
    let reversed = 0;
    for (let bit = 0; bit < bits; bit += 1) if (index & (1 << bit)) reversed |= 1 << (bits - 1 - bit);
    return reversed;
  }).map((_, order) => order).sort((a, b) => {
    const rev = (value: number) => {
      let r = 0;
      for (let bit = 0; bit < bits; bit += 1) if (value & (1 << bit)) r |= 1 << (bits - 1 - bit);
      return r;
    };
    return rev(a) - rev(b);
  });
}

export function nextPowerOfTwo(count: number): number {
  let size = 2;
  while (size < count) size *= 2;
  return size;
}

/**
 * Сітка для будь-якої кількості команд (від 2).
 * Якщо кількість не степінь двійки, частина команд проходить у другий раунд без гри («вільний прохід»):
 * їх одразу ставлять у матчі другого раунду, а порожніх матчів першого раунду не створюють.
 * Перші в списку команди отримують вільний прохід; вони розподіляються по різних парах.
 */
export function buildBracketAnyCount(tournamentId: string, teamIds: string[], withThirdPlace: boolean): NewMatch[] {
  const size = nextPowerOfTwo(teamIds.length);
  if (size === teamIds.length) return buildBracket(tournamentId, teamIds, withThirdPlace);

  const firstRound = size / 2;
  const byeCount = size - teamIds.length;
  const pairs = bitReversed(firstRound / 2);
  const byeOrder = [...pairs.map((k) => k * 2), ...pairs.map((k) => k * 2 + 1)];
  const byePositions = byeOrder.slice(0, byeCount);
  const byeTeams = teamIds.slice(0, byeCount);
  const rest = teamIds.slice(byeCount);

  const slots: (string | null)[] = Array.from({ length: size }, () => null);
  const skipped = new Set<number>();
  let next = 0;
  for (let position = 0; position < firstRound; position += 1) {
    if (byePositions.includes(position)) {
      skipped.add(position);
    } else {
      slots[position * 2] = rest[next++];
      slots[position * 2 + 1] = rest[next++];
    }
  }

  const matches = buildBracket(tournamentId, slots, withThirdPlace).filter(
    (match) => !(match.round === 1 && skipped.has(match.position)),
  );
  byePositions.forEach((position, index) => {
    const target = matches.find((match) => match.round === 2 && !match.is_third_place && match.position === Math.floor(position / 2));
    if (!target) return;
    if (position % 2 === 0) target.home_team_id = byeTeams[index];
    else target.away_team_id = byeTeams[index];
  });
  return matches;
}

export function buildThirdPlaceMatch(tournamentId: string, finalRound: number): NewMatch {
  return {
    tournament_id: tournamentId,
    stage: "playoff",
    round: finalRound,
    position: 1,
    home_team_id: null,
    away_team_id: null,
    status: "scheduled",
    is_third_place: true,
  };
}

export function emptySlots(firstRoundMatches: number): null[] {
  return Array.from({ length: firstRoundMatches * 2 }, () => null);
}

export function buildRoundRobin(tournamentId: string, teamIds: string[]): NewMatch[] {
  const slots: (string | null)[] = [...teamIds];
  if (slots.length % 2 === 1) slots.push(null);
  const size = slots.length;
  const matches: NewMatch[] = [];
  for (let round = 0; round < size - 1; round += 1) {
    let position = 0;
    for (let i = 0; i < size / 2; i += 1) {
      const home = slots[i];
      const away = slots[size - 1 - i];
      if (home && away) {
        matches.push({
          tournament_id: tournamentId,
          stage: "group",
          round: round + 1,
          position,
          home_team_id: home,
          away_team_id: away,
          status: "scheduled",
          is_third_place: false,
        });
        position += 1;
      }
    }
    slots.splice(1, 0, slots.pop() as string | null);
  }
  return matches;
}
