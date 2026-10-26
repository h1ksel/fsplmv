import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/ui";

export const metadata: Metadata = { title: "Умови користування" };

export default function TermsPage() {
  return (
    <div className="container page stack">
      <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Умови користування" }]} />
      <h1>Умови користування</h1>
      <p className="muted">Остання редакція: 26 жовтня 2026 року.</p>

      <section className="card stack stack--tight">
        <h2 className="h3">Загальне</h2>
        <p>Сайт ФСПЛМВ показує розклад, турнірні сітки та результати шкільних змагань. Переглядати його можна безкоштовно, без реєстрації.</p>
      </section>

      <section className="card stack stack--tight">
        <h2 className="h3">Голосування</h2>
        <p>Голосування за переможця матчу має розважальний характер. Воно ніяк не впливає на результати змагань і рішення суддів. Голосувати можна лише до початку матчу, один раз у кожному матчі, після входу через Google.</p>
      </section>

      <section className="card stack stack--tight">
        <h2 className="h3">Правила поведінки</h2>
        <p>Не можна створювати кілька облікових записів для накрутки голосів, перешкоджати роботі сайту або намагатися отримати доступ до панелі організаторів. Організатори можуть обмежити доступ і видалити голоси, що порушують ці правила.</p>
      </section>

      <section className="card stack stack--tight">
        <h2 className="h3">Точність даних</h2>
        <p>Розклад, склад команд і результати можуть змінюватися. Остаточними вважаються дані, затверджені організаторами та суддями турніру.</p>
      </section>

      <section className="card stack stack--tight">
        <h2 className="h3">Відповідальність</h2>
        <p>Сайт працює «як є». Ми докладаємо зусиль, щоб він працював безперебійно, але не гарантуємо цього і не відповідаємо за тимчасову недоступність.</p>
      </section>
    </div>
  );
}
