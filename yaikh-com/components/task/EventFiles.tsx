"use client";

/* Handouts and slides for one of our events, in the Yai events panel.
 *
 * 3 slots of A4 handout (JPG/PNG) — public at all times, the advert.
 * 3 slots of slides (PDF) — public only from the first day of the event
 * until 7 days after its last day.
 * Photos of the session on the chosen day — once that session is over they are
 * its slideshow on yaikh.com/events. */

import { useEffect, useRef, useState } from "react";
import type { TaskEvent } from "./TaskCalendar";
import { formatDateRange } from "@/lib/event-format";
import { FILE_RULES } from "@/lib/event-files";

type F = NonNullable<TaskEvent["files"]>[number];
const KINDS = [
  { kind: "handout" as const, title: "A4 handouts", hint: "JPG or PNG · public any time", accept: "image/jpeg,image/png" },
  { kind: "slides" as const, title: "Slides", hint: "PDF · open from the event day until 7 days after", accept: "application/pdf" },
];

/* The page signs out after a minute without a mouse or key. Choosing photos in the computer's own window, or sending
 * them, is work too: count it, for 5 minutes at most. Returns the stop. */
function stayAwake(): () => void {
  const id = window.setInterval(() => window.dispatchEvent(new Event("scroll")), 10_000);
  const end = window.setTimeout(() => window.clearInterval(id), 5 * 60_000);
  return () => { window.clearInterval(id); window.clearTimeout(end); };
}

/* A phone photo is 3 to 12 MB and carries the place it was taken. Drawn again at 1600 px it is about 300 KB, upright, without the place. */
async function shrink(file: File): Promise<File> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.82));
  if (!blob) throw new Error("not a picture");
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

function size(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;
}

export function EventFiles({
  event,
  session,
  ready,
  onChange,
}: {
  event: TaskEvent;
  session: { date: string; endDate?: string; mode?: "online" | "onsite" };
  ready: boolean;
  onChange: (files: F[]) => void;
}) {
  const files = event.files || [];
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const photoInput = useRef<HTMLInputElement | null>(null);
  const awake = useRef<() => void>(() => {});
  useEffect(() => () => awake.current(), []);
  const photos = files.filter((f) => f.kind === "photo" && f.day === session.date);
  const room = FILE_RULES.photo.max - photos.length;
  const [saved, setSaved] = useState("");

  const choosePhotos = () => { awake.current(); awake.current = stayAwake(); photoInput.current?.click(); };

  const uploadPhotos = async (picked: File[]) => {
    awake.current(); awake.current = stayAwake();
    setError(null); setSaved("");
    const added: F[] = [];
    const failed: string[] = [];
    let reason = "";
    let left = 0;
    for (const [i, file] of picked.entries()) {
      if (added.length === room) { left = picked.length - i; break; }
      setBusy(`photo ${i + 1}/${picked.length}`);
      try {
        const body = new FormData();
        body.append("kind", "photo");
        body.append("day", session.date);
        body.append("file", await shrink(file).catch(() => { throw new Error("cannot be opened here. Save it as JPG or PNG first"); }));
        const res = await fetch(`/api/events/${event.id}/files`, { method: "POST", body, credentials: "same-origin" });
        const d = await res.json().catch(() => null);
        if (!res.ok || !d?.ok) throw new Error(d?.error || "upload failed");
        added.push(d.file);
        onChange([...files, ...added]);
      } catch (e) {
        failed.push(file.name); reason = e instanceof Error ? e.message : "upload failed";
      }
    }
    awake.current(); setBusy(null);
    if (added.length) setSaved(`${added.length} photo${added.length > 1 ? "s" : ""} saved`);
    const notes = [
      failed.length ? `Not saved: ${failed.join(", ")} (${reason}).` : "",
      left ? `Only ${FILE_RULES.photo.max} photos fit, so the last ${left} ${left > 1 ? "were" : "was"} left out.` : "",
    ].filter(Boolean).join(" ");
    if (notes) setError(notes);
  };

  const upload = async (kind: "handout" | "slides", file: File) => {
    setBusy(kind); setError(null);
    try {
      const body = new FormData();
      body.append("kind", kind);
      body.append("file", file);
      const res = await fetch(`/api/events/${event.id}/files`, { method: "POST", body, credentials: "same-origin" });
      const d = await res.json().catch(() => null);
      if (!res.ok || !d?.ok) { setError(d?.error || "Upload failed."); return; }
      onChange([...files, d.file]);
    } catch {
      setError("Network error.");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (f: F) => {
    if (!window.confirm(`Remove "${f.name}"?`)) return;
    setBusy(f.id); setError(null);
    try {
      const res = await fetch(`/api/events/${event.id}/files/${f.id}`, { method: "DELETE", credentials: "same-origin" });
      if (!res.ok) { setError("Could not remove it."); return; }
      onChange(files.filter((x) => x.id !== f.id));
    } catch {
      setError("Network error.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-4 border-t border-gray-200 pt-3 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
      {!ready && (
        <p className="mb-2 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
          File storage is not switched on yet — the Railway storage volume is being attached.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {KINDS.map(({ kind, title, hint, accept }) => {
          const list = files.filter((f) => f.kind === kind);
          return (
            <div key={kind}>
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {title} · {list.length}/3
              </p>
              <p className="mb-2 text-[10px] text-gray-400">{hint}</p>
              <ul className="space-y-1">
                {list.map((f) => (
                  <li key={f.id} className="flex items-center gap-2 text-[12px]">
                    <a href={`/api/events/${event.id}/files/${f.id}`} target="_blank" rel="noopener noreferrer"
                      className="min-w-0 flex-1 truncate font-semibold text-yai-blue underline">{f.name}</a>
                    <span className="shrink-0 text-gray-400">{size(f.size)}</span>
                    <button type="button" onClick={() => remove(f)} disabled={busy !== null}
                      className="shrink-0 px-1 text-gray-400 hover:text-rose-600" aria-label={`Remove ${f.name}`}>×</button>
                  </li>
                ))}
              </ul>
              {list.length < 3 && (
                <>
                  <input ref={(el) => { inputs.current[kind] = el; }} type="file" accept={accept} className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(kind, f); }} />
                  <button type="button" disabled={!ready || busy !== null}
                    onClick={() => inputs.current[kind]?.click()}
                    className="mt-1 rounded border border-dashed border-gray-400 px-2.5 py-1 text-[12px] font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50">
                    {busy === kind ? "Uploading…" : "+ Attach"}
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4 border-t border-gray-200 pt-3">
        <p className="text-[13px] font-bold text-yai-navy">
          Photos of {formatDateRange(session)}{session.mode ? ` (${session.mode === "online" ? "online" : "on-site"})` : ""} · {photos.length}/{FILE_RULES.photo.max}
        </p>
        <p className="mb-2 text-[12px] text-gray-600">
          Slideshow on <a href="/events" target="_blank" rel="noopener noreferrer" className="font-semibold text-yai-blue underline">yaikh.com/events</a> once this day is over. Everyone can see them. Each photo saves by itself; you can choose several at once.
        </p>
        <ul className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
          {photos.map((f) => (
            <li key={f.id} className="relative">
              <a href={`/api/events/${event.id}/files/${f.id}`} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/events/${event.id}/files/${f.id}`} alt={f.name} loading="lazy" className="aspect-[4/3] w-full rounded border border-gray-200 object-cover" />
              </a>
              <button type="button" onClick={() => remove(f)} disabled={busy !== null} aria-label={`Remove ${f.name}`}
                className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white/95 text-[17px] leading-none text-gray-800 shadow hover:bg-rose-600 hover:text-white">×</button>
            </li>
          ))}
          {Array.from({ length: room }, (_, i) => (
            <li key={`slot-${i}`}>
              <button type="button" disabled={!ready || busy !== null} onClick={choosePhotos}
                className="grid aspect-[4/3] w-full place-items-center rounded border border-dashed border-gray-400 text-[13px] font-semibold text-gray-700 hover:border-yai-orange hover:bg-orange-50 disabled:opacity-60">
                {i === 0 && busy?.startsWith("photo") ? `Saving ${busy}…` : `+ Photo ${photos.length + i + 1}`}
              </button>
            </li>
          ))}
        </ul>
        <input ref={photoInput} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden"
          onChange={(e) => { const list = Array.from(e.target.files || []); e.target.value = ""; if (list.length) void uploadPhotos(list); }} />
        {saved && !busy && <span role="status" className="text-[13px] font-semibold text-emerald-700">{saved} ✓</span>}
      </div>
      {error && <p role="alert" className="mt-2 text-[12px] font-semibold text-rose-600">{error}</p>}
    </div>
  );
}
