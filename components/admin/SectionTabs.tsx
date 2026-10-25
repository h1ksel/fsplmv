"use client";

import { useEffect, useRef, useState } from "react";

export interface SectionTab {
  id: string;
  label: string;
}

const OFFSET = 150;

export default function SectionTabs({ items }: { items: SectionTab[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const elements = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
      if (elements.length === 0) return;
      let current = elements[0].id;
      for (const el of elements) {
        if (el.getBoundingClientRect().top - OFFSET <= 0) current = el.id;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = elements[elements.length - 1].id;
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items]);

  useEffect(() => {
    const box = scroller.current;
    const tab = document.getElementById(`section-tab-${active}`);
    if (!box || !tab) return;
    box.scrollTo({ left: tab.offsetLeft - box.clientWidth / 2 + tab.clientWidth / 2, behavior: "auto" });
  }, [active]);

  function go(event: React.MouseEvent, id: string) {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    setActive(id);
  }

  return (
    <nav className="section-tabs" aria-label="Розділи сторінки турніру">
      <div className="section-tabs__scroll" ref={scroller}>
        {items.map((item) => (
          <a
            key={item.id}
            id={`section-tab-${item.id}`}
            href={`#${item.id}`}
            className={`section-tabs__link${active === item.id ? " section-tabs__link--active" : ""}`}
            aria-current={active === item.id ? "true" : undefined}
            onClick={(event) => go(event, item.id)}
          >
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
