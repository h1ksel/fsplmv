"use client";

import { useEffect, useRef, type ReactNode } from "react";

const MIN_SCALE = 0.5;

/** На вузьких екранах стискає сітку, щоб вона вміщалась повністю (але не менше за MIN_SCALE). */
export default function BracketFit({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;
    const fit = () => {
      content.style.zoom = "1";
      if (window.innerWidth > 720) return;
      const style = getComputedStyle(box);
      const available = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const natural = content.scrollWidth;
      if (natural > available && available > 0) {
        content.style.zoom = String(Math.max(MIN_SCALE, available / natural));
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    window.addEventListener("orientationchange", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("orientationchange", fit);
    };
  }, [children]);

  return (
    <div ref={outer} className="bracket-scroll" tabIndex={0} role="region" aria-label="Турнірна сітка, прокручується по горизонталі">
      <div ref={inner} className="bracket-fit">{children}</div>
    </div>
  );
}
