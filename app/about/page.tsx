import type { Metadata } from "next";
import { CalendarClock, GitBranch, ListOrdered, Newspaper } from "lucide-react";
import { Breadcrumbs } from "@/components/ui";

export const metadata: Metadata = { title: "Про проєкт" };

const features = [
  { icon: Newspaper, title: "Публікація змагань", text: "Окрема сторінка для кожного турніру: опис, учасники та статус." },
  { icon: CalendarClock, title: "Розклади", text: "Дата й час матчів, фільтр за статусом." },
  { icon: GitBranch, title: "Турнірні сітки", text: "Плей-оф з будь-якою кількістю раундів і просуванням переможців." },
  { icon: ListOrdered, title: "Результати й таблиці", text: "Рахунок матчів і турнірні таблиці групового етапу." },
];

export default function AboutPage() {
  return (
    <div className="container page stack">
      <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Про проєкт" }]} />
      <h1>Про проєкт</h1>
      <p className="lead">
        ФСПЛМВ — платформа для публікації шкільних змагань. Тут зібрано розклади,
        турнірні сітки та результати, щоб учні, вчителі й адміністрація знаходили їх в одному місці.
      </p>
      <div className="grid">
        {features.map(({ icon: Icon, title, text }) => (
          <section key={title} className="card stack stack--tight">
            <span className="empty__icon" aria-hidden="true"><Icon size={22} strokeWidth={1.5} /></span>
            <h2 className="h3">{title}</h2>
            <p className="muted">{text}</p>
          </section>
        ))}
      </div>
      <section className="card stack stack--tight">
        <h2 className="h3">Поточний стан</h2>
        <p>
          Сайт перебуває в розробці та працює в демонстраційному режимі. Турніри, команди й результати
          на сторінках — зразки для перевірки інтерфейсу, вони позначені як «Демо».
        </p>
      </section>
    </div>
  );
}
