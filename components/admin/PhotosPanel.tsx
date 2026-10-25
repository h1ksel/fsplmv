"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { PHOTO_BUCKET, photoUrl } from "@/lib/photos";
import { getBrowserClient } from "@/lib/supabase/client";
import type { PhotoRow } from "@/types/db";

const MAX_SIDE = 1600;
const MAX_PHOTOS = 40;

async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Браузер не підтримує обробку фото");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("Не вдалося стиснути фото");
  return blob;
}

function PhotoItem({
  photo,
  onChange,
  onRemove,
  onCover,
  onError,
}: {
  photo: PhotoRow;
  onChange: (id: string, values: Partial<PhotoRow>, text: string) => Promise<void>;
  onRemove: (photo: PhotoRow) => Promise<void>;
  onCover: (photo: PhotoRow) => Promise<void>;
  onError: (text: string) => void;
}) {
  const [caption, setCaption] = useState(photo.caption);
  void onError;
  return (
    <li className="card photo-admin__item">
      <div className="photo-admin__thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl(photo.path)} alt={photo.caption || "Фото турніру"} loading="lazy" />
        {photo.is_cover ? <span className="photo-admin__badge">Обкладинка</span> : null}
      </div>
      <label className="field">
        <span className="field__label">Підпис (необов’язково)</span>
        <input value={caption} maxLength={200} onChange={(e) => setCaption(e.target.value)} onBlur={() => caption !== photo.caption && void onChange(photo.id, { caption: caption.trim() }, "Підпис збережено")} />
      </label>
      <div className="photo-admin__checks">
        <label className="check">
          <input type="checkbox" checked={photo.show_on_home} onChange={(e) => void onChange(photo.id, { show_on_home: e.target.checked }, e.target.checked ? "Фото буде на головній" : "Фото прибрано з головної")} />
          На головній
        </label>
      </div>
      <div className="score-card__actions">
        <button type="button" className="btn btn--secondary btn--small" disabled={photo.is_cover} onClick={() => void onCover(photo)}>
          <Star size={16} aria-hidden="true" /> {photo.is_cover ? "Це обкладинка" : "Зробити обкладинкою"}
        </button>
        <button type="button" className="btn btn--danger btn--small" onClick={() => void onRemove(photo)}>
          <Trash2 size={16} aria-hidden="true" /> Видалити
        </button>
      </div>
    </li>
  );
}

export default function PhotosPanel({ tournamentId, notify }: { tournamentId: string; notify: (message: string) => void }) {
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    const { data, error: loadError } = await sb
      .from("tournament_photos")
      .select("*")
      .eq("tournament_id", tournamentId)
      .order("sort")
      .order("created_at");
    if (loadError) {
      setError(
        /does not exist|schema cache|relation/i.test(loadError.message)
          ? "Таблицю фото ще не створено. Виконайте файл migration-004.sql у SQL Editor Supabase."
          : loadError.message,
      );
    }
    setPhotos((data as PhotoRow[]) ?? []);
    setLoaded(true);
  }, [tournamentId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const sb = getBrowserClient();
    if (!sb || files.length === 0) return;
    if (photos.length + files.length > MAX_PHOTOS) {
      setError(`Максимум ${MAX_PHOTOS} фото на турнір`);
      return;
    }
    setError("");
    let hasCover = photos.some((photo) => photo.is_cover);
    let nextSort = photos.length > 0 ? Math.max(...photos.map((photo) => photo.sort)) + 1 : 0;
    let added = 0;
    for (let i = 0; i < files.length; i++) {
      setBusy(`Завантажується ${i + 1} з ${files.length}…`);
      const file = files[i];
      if (!file.type.startsWith("image/")) {
        setError(`«${file.name}» — це не зображення`);
        continue;
      }
      try {
        const blob = await compress(file);
        const path = `${tournamentId}/${crypto.randomUUID()}.jpg`;
        const upload = await sb.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
        if (upload.error) throw new Error(upload.error.message);
        const insert = await sb
          .from("tournament_photos")
          .insert({ tournament_id: tournamentId, path, is_cover: !hasCover, sort: nextSort });
        if (insert.error) {
          await sb.storage.from(PHOTO_BUCKET).remove([path]);
          throw new Error(insert.error.message);
        }
        hasCover = true;
        nextSort += 1;
        added += 1;
      } catch (e) {
        const text = e instanceof Error ? e.message : "Помилка завантаження";
        setError(/bucket not found/i.test(text) ? "Сховище фото не створено. Виконайте migration-004.sql у Supabase." : text);
      }
    }
    setBusy("");
    if (added > 0) notify(added === 1 ? "Фото додано" : `Додано фото: ${added}`);
    await load();
  }

  async function change(id: string, values: Partial<PhotoRow>, text: string) {
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: updateError } = await sb.from("tournament_photos").update(values).eq("id", id);
    if (updateError) return setError(updateError.message);
    setError("");
    notify(text);
    await load();
  }

  async function makeCover(photo: PhotoRow) {
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: rpcError } = await sb.rpc("set_cover_photo", { p_photo: photo.id });
    if (rpcError) return setError(rpcError.message);
    setError("");
    notify("Обкладинку змінено");
    await load();
  }

  async function remove(photo: PhotoRow) {
    if (!window.confirm("Видалити це фото?")) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: deleteError } = await sb.from("tournament_photos").delete().eq("id", photo.id);
    if (deleteError) return setError(deleteError.message);
    await sb.storage.from(PHOTO_BUCKET).remove([photo.path]);
    if (photo.is_cover) {
      const next = photos.find((item) => item.id !== photo.id);
      if (next) await sb.rpc("set_cover_photo", { p_photo: next.id });
    }
    setError("");
    notify("Фото видалено");
    await load();
  }

  return (
    <section className="card stack form">
      <h2>Фото</h2>
      <p className="muted">
        Фото показуються на сторінці турніру. Обкладинка стоїть угорі сторінки й на картці турніру, а відмічені «На головній» — у блоці «Фото» на головній сторінці. Великі фото стискаються автоматично.
      </p>
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      {busy ? <p className="notice" role="status">{busy}</p> : null}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={onFiles} />
      <button type="button" className="btn btn--primary" disabled={Boolean(busy)} onClick={() => input.current?.click()}>
        <ImagePlus size={18} aria-hidden="true" /> Додати фото
      </button>
      {loaded && photos.length === 0 && !error ? <p className="muted">Фото ще немає.</p> : null}
      <ul className="photo-admin">
        {photos.map((photo) => (
          <PhotoItem
            key={`${photo.id}-${photo.caption}-${photo.is_cover}-${photo.show_on_home}`}
            photo={photo}
            onChange={change}
            onRemove={remove}
            onCover={makeCover}
            onError={setError}
          />
        ))}
      </ul>
    </section>
  );
}
