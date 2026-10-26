"use client";

import Link from "next/link";
import { Settings } from "lucide-react";
import { useIsStaff } from "./StaffProvider";

// Кнопка для організаторів: відкриває сторінку керування саме цим матчем.
export default function ManageLink({ matchId }: { matchId: string }) {
  if (!useIsStaff()) return null;
  return (
    <div className="manage-wrap">
      <Link href={`/admin/match/${matchId}`} className="btn btn--secondary btn--small manage-link">
        <Settings size={14} aria-hidden="true" /> Керувати
      </Link>
    </div>
  );
}
