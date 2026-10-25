import { supabaseUrl } from "@/lib/supabase/client";

export const PHOTO_BUCKET = "tournament-photos";

export function photoUrl(path: string): string {
  if (!supabaseUrl) return "";
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
}

export function coverUrlMap(photos: { tournamentId: string; path: string }[]): Record<string, string> {
  return Object.fromEntries(photos.map((photo) => [photo.tournamentId, photoUrl(photo.path)]));
}
