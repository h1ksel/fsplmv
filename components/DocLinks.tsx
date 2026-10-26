import { ExternalLink, FileText } from "lucide-react";
import type { DocItem } from "@/lib/documents";

export default function DocLinks({ docs, compact = false }: { docs: DocItem[]; compact?: boolean }) {
  if (docs.length === 0) return null;
  return (
    <ul className={`doc-links${compact ? " doc-links--compact" : ""}`}>
      {docs.map((doc) => (
        <li key={doc.id}>
          <a href={doc.href} target="_blank" rel="noopener noreferrer" className="doc-link">
            {doc.isFile ? <FileText size={18} aria-hidden="true" /> : <ExternalLink size={18} aria-hidden="true" />}
            <span className="doc-link__text">
              <span className="doc-link__title">{doc.title}</span>
              <span className="doc-link__meta">{doc.meta}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
