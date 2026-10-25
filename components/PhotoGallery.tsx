"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface GalleryItem {
  id: string;
  url: string;
  caption: string;
  label?: string;
}

export default function PhotoGallery({ items }: { items: GalleryItem[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const close = useCallback(() => setIndex(null), []);
  const step = useCallback(
    (direction: 1 | -1) => setIndex((current) => (current === null ? null : (current + direction + items.length) % items.length)),
    [items.length],
  );

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (index !== null && !el.open) el.showModal();
    if (index === null && el.open) el.close();
  }, [index]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, step]);

  if (items.length === 0) return null;
  const current = index !== null ? items[index] : null;

  return (
    <>
      <ul className="gallery">
        {items.map((item, position) => (
          <li key={item.id}>
            <button type="button" className="gallery__item" onClick={() => setIndex(position)} aria-label={`Відкрити фото${item.caption ? `: ${item.caption}` : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt={item.caption || item.label || "Фото турніру"} loading="lazy" />
              {item.label ? <span className="gallery__label">{item.label}</span> : null}
            </button>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} className="lightbox" onClose={close} onClick={(event) => { if (event.target === dialog.current) close(); }}>
        {current ? (
          <figure className="lightbox__figure">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.url} alt={current.caption || current.label || "Фото турніру"} />
            {current.caption || current.label ? <figcaption>{[current.label, current.caption].filter(Boolean).join(" · ")}</figcaption> : null}
          </figure>
        ) : null}
        <button type="button" className="lightbox__btn lightbox__close" onClick={close} aria-label="Закрити">
          <X size={22} aria-hidden="true" />
        </button>
        {items.length > 1 ? (
          <>
            <button type="button" className="lightbox__btn lightbox__prev" onClick={() => step(-1)} aria-label="Попереднє фото">
              <ChevronLeft size={24} aria-hidden="true" />
            </button>
            <button type="button" className="lightbox__btn lightbox__next" onClick={() => step(1)} aria-label="Наступне фото">
              <ChevronRight size={24} aria-hidden="true" />
            </button>
          </>
        ) : null}
      </dialog>
    </>
  );
}
