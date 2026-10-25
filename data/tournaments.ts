import type { Tournament } from "@/types";

export const tournaments: Tournament[] = [
  {
    id: "mf",
    slug: "demo-minifootball-cup",
    name: "Кубок з міні-футболу",
    sport: "Міні-футбол",
    status: "live",
    format: "playoff",
    season: "2026/27",
    startDate: "2026-10-12",
    endDate: "2026-10-30",
    description:
      "Демонстраційний турнір із плей-оф на вісім команд. Показує, як виглядатимуть сітка, рахунок і просування переможців.",
    rules: { allowsDraws: false, diffLabel: "Різниця м’ячів" },
    isDemo: true,
  },
  {
    id: "bb",
    slug: "demo-basketball-3x3",
    name: "Баскетбол 3×3",
    sport: "Баскетбол",
    status: "upcoming",
    format: "groups-playoff",
    season: "2026/27",
    startDate: "2026-11-15",
    description:
      "Демонстраційний турнір без учасників і матчів. Показує порожні стани сітки, матчів і таблиці.",
    rules: { allowsDraws: false, diffLabel: "Різниця очок" },
    isDemo: true,
  },
  {
    id: "vb",
    slug: "demo-volleyball-groups",
    name: "Волейбольний турнір, груповий етап",
    sport: "Волейбол",
    status: "finished",
    format: "groups",
    season: "2025/26",
    startDate: "2026-03-10",
    endDate: "2026-03-24",
    description:
      "Демонстраційний завершений турнір за круговою системою. Таблиця розраховується з результатів матчів.",
    rules: { allowsDraws: false, diffLabel: "Різниця партій" },
    isDemo: true,
  },
  {
    id: "ft",
    slug: "demo-football-group-final",
    name: "Футбольний турнір із фіналом",
    sport: "Футбол",
    status: "finished",
    format: "groups-playoff",
    season: "2024/25",
    startDate: "2024-09-20",
    endDate: "2024-10-11",
    description:
      "Демонстраційний турнір: груповий етап із нічиїми та фінал двох найкращих команд.",
    rules: { allowsDraws: true, diffLabel: "Різниця м’ячів" },
    isDemo: true,
  },
];
