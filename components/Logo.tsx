import { existsSync } from "node:fs";
import path from "node:path";
import { Shapes } from "lucide-react";

const LOGO_FILES = ["logo.svg", "logo.png"];

function findLogo(): string | null {
  const found = LOGO_FILES.find((file) => existsSync(path.join(process.cwd(), "public", file)));
  return found ? `/${found}` : null;
}

export default function Logo() {
  const src = findLogo();
  return (
    <span className={`logo${src ? " logo--image" : ""}`} aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="logo__image" />
      ) : (
        <Shapes size={22} strokeWidth={1.75} />
      )}
    </span>
  );
}
