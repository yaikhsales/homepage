"use client";

/* Attendance card — shown after a sign-up and saved to the phone or laptop.
 *
 * Drawn on a canvas so it is one PNG: the person keeps it in their photos
 * and shows it at the door, where staff match the four-letter check-in code
 * against the Yai events list. Khmer sits above English, Chinese small
 * underneath, as everywhere on Yai pages.
 *
 * The save starts on its own. Some phones block a download that was not
 * started by a tap, so the card is also shown as an image (long-press to
 * save) with a Save button underneath.
 */

import { sessionPlatform } from "@/lib/event-sessions";
import { useEffect, useRef, useState } from "react";
import { evT, type EvLang } from "./strings";
import type { EventViewData } from "./EventView";

const W = 1080;
const PAD = 72;
const FONT =
  '"Inter", "Khmer Sangam MN", "Noto Sans Khmer", "Khmer OS Battambang", "PingFang SC", "Noto Sans SC", ' +
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';
const ICON: Record<string, string> = { morning: "☕🍰", lunch: "🍽️", afternoon: "🫖" };
const CATER: Record<string, string> = { morning: "Coffee & snack", lunch: "Lunch", afternoon: "Afternoon tea" };

function dayLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const wd = d.toLocaleDateString("en-GB", { weekday: "short" });
  const mo = d.toLocaleDateString("en-GB", { month: "long" });
  return `${wd} ${d.getDate()} ${mo} ${d.getFullYear()}`;
}

/** Break text into lines that fit `max` px; Khmer has no spaces between
 * words, so a word too long for a line is broken by character. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/(\s+)/)) {
    const next = line + word;
    if (ctx.measureText(next).width <= max) { line = next; continue; }
    if (line.trim()) lines.push(line.trim());
    line = "";
    for (const ch of Array.from(word)) {
      if (ctx.measureText(line + ch).width > max && line) { lines.push(line); line = ""; }
      line += ch;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function sessionOn(ev: EventViewData, day: string) {
  return ev.sessions?.find((s) => day >= s.date && day <= (s.endDate || s.date));
}

async function drawCard(ev: EventViewData, name: string, code: string, day: string, link: string): Promise<HTMLCanvasElement> {
  // If this day is one of our online Teams sessions, the join details get
  // their own block on the card so the attendee has everything to click
  // straight from their saved image.
  const session = sessionOn(ev, day);
  try { await document.fonts?.ready; } catch { /* fine */ }
  const logo = await loadImage("/images/yai-logo.jpg");

  // Two passes: measure the height on a scratch canvas, then draw for real.
  const render = (ctx: CanvasRenderingContext2D, paint: boolean): number => {
    const text = (s: string, x: number, y: number, size: number, weight: number, color: string, spacing = 0) => {
      ctx.font = `${weight} ${size}px ${FONT}`;
      if (!paint) return;
      ctx.fillStyle = color;
      if (spacing && "letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
      ctx.fillText(s, x, y);
      if (spacing && "letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
    };
    const block = (s: string, size: number, weight: number, color: string, gap: number, y: number): number => {
      ctx.font = `${weight} ${size}px ${FONT}`;
      for (const l of wrap(ctx, s, W - PAD * 2)) {
        y += size * 1.25;
        text(l, PAD, y, size, weight, color);
      }
      return y + gap;
    };

    // Largest size (down to `min`) at which one line of text fits `max` px.
    const fit = (str: string, max: number, size: number, weight: number, min = 16, spacing = 0) => {
      for (; size > min; size -= 2) {
        ctx.font = `${weight} ${size}px ${FONT}`;
        if (ctx.measureText(str).width + spacing * str.length <= max) break;
      }
      return size;
    };

    let y = PAD;
    // Header: logo, then the card's name — Khmer over English.
    if (paint && logo) ctx.drawImage(logo, PAD, y, 96, 96);
    text("កាតចូលរួម", PAD + 120, y + 40, 34, 700, "#FDBA74");
    text("ATTENDANCE CARD", PAD + 120, y + 84, 30, 800, "#FFFFFF", 4);
    y += 96 + 40;

    if (ev.titleKm) y = block(ev.titleKm, 46, 700, "#FFFFFF", 6, y);
    y = block(ev.title, ev.titleKm ? 38 : 50, 800, "#FFFFFF", 4, y);
    if (ev.titleZh) y = block(ev.titleZh, 28, 600, "rgba(255,255,255,0.75)", 0, y);
    y += 30;

    // When, time and place on one line (wraps only if it must).
    const sessionTime = session?.time || ev.time;
    const online = session?.mode === "online";
    const platformName = sessionPlatform(session?.join?.link);
    const sessionVenue = online ? `Online${platformName ? ` · ${platformName}` : ""}` : session?.venue || ev.venue;
    const when = [`📅 ${dayLabel(day)}`, sessionTime && `🕘 ${sessionTime}`, sessionVenue && `${online ? "💻" : "📍"} ${sessionVenue}`]
      .filter(Boolean).join("     ");
    y = block(when, 32, 600, "#FFFFFF", 6, y);
    // Coffee and lunch are served at the venue, not to someone joining online.
    const extras: string[] = [];
    if (!online) for (const c of ev.catering) extras.push(`${ICON[c] || "•"} ${CATER[c] || c}`);
    const mapUrl = session?.mapUrl || (!online ? ev.mapUrl : "");
    if (mapUrl) extras.push(`🗺️ ${mapUrl.replace(/^https?:\/\//, "")}`);
    if (extras.length) y = block(extras.join("     "), 28, 500, "#BFDBFE", 0, y);

    // Online session: two ways in, side by side, steps in Khmer, English, Chinese.
    const join = session?.join;
    if (join?.link) {
      y += 28;
      const platform = sessionPlatform(join.link);
      const idUrl = platform === "Teams" ? "microsoft.com/microsoft-teams/join-a-meeting" : platform === "Zoom" ? "zoom.us/join" : "";
      const GAP = 36, BOX = 28;
      const colW = (W - PAD * 2 - BOX * 2 - GAP) / 2;
      const x1 = PAD + BOX, x2 = x1 + colW + GAP;
      const col = (x: number, yy: number, parts: [string, number, number, string, number][]) => {
        for (const [str, size, weight, color, gap] of parts) {
          ctx.font = `${weight} ${size}px ${FONT}`;
          for (const l of wrap(ctx, str, colW)) { yy += size * 1.3; text(l, x, yy, size, weight, color); }
          yy += gap;
        }
        return yy;
      };
      const steps = (key: "joinByLinkSteps" | "joinByIdSteps"): [string, number, number, string, number][] =>
        (["km", "en", "zh"] as EvLang[]).map((l, i) => [
          evT(l, key).replace("{url}", evT(l, "pageBelow")), i === 1 ? 24 : 22, 500,
          i === 1 ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.72)", 8,
        ]);
      const top = y + BOX;
      const left = col(x1, top, [
        [`${evT("km", "joinByLink")} · ${evT("en", "joinByLink").replace("① ", "")}`, 30, 800, "#93C5FD", 12],
        ...steps("joinByLinkSteps"),
        [join.link, 24, 600, "#BFDBFE", 0],
      ]);
      const right = join.meetingId || join.passcode ? col(x2, top, [
        [`${evT("km", "joinById")}`, 26, 800, "#93C5FD", 2],
        [evT("en", "joinById").replace("② ", ""), 24, 700, "#93C5FD", 12],
        ...steps("joinByIdSteps"),
        ...(idUrl ? [[idUrl, fit(idUrl, colW, 24, 700, 14), 700, "#BFDBFE", 14] as [string, number, number, string, number]] : []),
        ...(join.meetingId ? [["Meeting ID", 22, 700, "rgba(255,255,255,0.7)", 0] as [string, number, number, string, number], [join.meetingId, fit(join.meetingId, colW, 46, 900, 24), 900, "#FFFFFF", 10] as [string, number, number, string, number]] : []),
        ...(join.passcode ? [["Passcode · លេខសម្ងាត់ · 密码", 22, 700, "rgba(255,255,255,0.7)", 0] as [string, number, number, string, number], [join.passcode, fit(join.passcode, colW, 46, 900, 24), 900, "#FFFFFF", 0] as [string, number, number, string, number]] : []),
      ]) : top;
      const bottom = Math.max(left, right) + BOX;
      if (paint) {
        ctx.strokeStyle = "rgba(147,197,253,0.8)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect?.(PAD, y, W - PAD * 2, bottom - y, 24);
        if (!ctx.roundRect) ctx.rect(PAD, y, W - PAD * 2, bottom - y);
        ctx.stroke();
        if (join.meetingId || join.passcode) {
          ctx.fillStyle = "rgba(147,197,253,0.35)";
          ctx.fillRect(x2 - GAP / 2 - 1, y + BOX, 2, bottom - y - BOX * 2);
        }
      }
      y = bottom;
    }

    // Name on the left, the check-in code big on the right.
    y += 40;
    if (paint) { ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(PAD, y, W - PAD * 2, 2); }
    y += 36;
    const codeW = 400, codeH = 180;
    const nameW = W - PAD * 2 - codeW - 40;
    ctx.font = `800 56px ${FONT}`;
    const nameLines = wrap(ctx, name, nameW);
    const rowH = Math.max(codeH, nameLines.length * 70);
    let ny = y + (rowH - nameLines.length * 70) / 2;
    for (const l of nameLines) { ny += 60; text(l, PAD, ny, 56, 800, "#FFFFFF"); ny += 10; }
    const cx = W - PAD - codeW, cy = y + (rowH - codeH) / 2;
    if (paint) {
      ctx.fillStyle = "#F97316";
      ctx.beginPath();
      ctx.roundRect?.(cx, cy, codeW, codeH, 28);
      if (!ctx.roundRect) ctx.rect(cx, cy, codeW, codeH);
      ctx.fill();
      const cs = fit(code, codeW - 60, 120, 900, 60, 14);
      ctx.font = `900 ${cs}px ${FONT}`;
      const cw = ctx.measureText(code).width + 14 * (code.length - 1);
      text(code, cx + (codeW - cw) / 2, cy + codeH / 2 + cs * 0.36, cs, 900, "#FFFFFF", 14);
    }
    y += rowH + 36;

    text(link, PAD, y + 26, 26, 600, "rgba(255,255,255,0.55)");
    return y + 26 + PAD;
  };

  const scratch = document.createElement("canvas").getContext("2d")!;
  const H = Math.ceil(render(scratch, false));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#1E2A6B");
  g.addColorStop(0.6, "#2B2350");
  g.addColorStop(1, "#4A2A3A");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";
  render(ctx, true);
  return canvas;
}

export function AttendanceCard({ ev, name, code, day, lang, recovered = false }: {
  ev: EventViewData; name: string; code: string; day: string; lang: EvLang; recovered?: boolean;
}) {
  const t = (k: Parameters<typeof evT>[1]) => evT(lang, k);
  const [url, setUrl] = useState<string | null>(null);
  const saved = useRef(false);
  const fileName = `yai-attendance-${code}.png`;
  const join = sessionOn(ev, day)?.join;
  const platform = sessionPlatform(join?.link);
  const idUrl = platform === "Teams" ? "microsoft.com/microsoft-teams/join-a-meeting" : platform === "Zoom" ? "zoom.us/join" : "";

  const save = (href: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  useEffect(() => {
    let alive = true;
    const link = `${window.location.host}${window.location.pathname}`;
    drawCard(ev, name, code, day, link).then((canvas) => {
      if (!alive) return;
      const href = canvas.toDataURL("image/png");
      setUrl(href);
      if (!saved.current) { saved.current = true; save(href); }
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  return (
    <div className="rounded-2xl border border-white/20 bg-white/10 p-4 text-center backdrop-blur-md sm:p-6">
      <p className="text-xl font-bold text-white">{t("doneTitle")}</p>
      {recovered && <p className="mt-1 text-[15px] font-semibold text-yai-amber">{t("recovered")}</p>}
      <p className="mt-1 text-[14px] text-white/75">{t("cardSaved")}</p>
      <p className="mt-3 text-[12px] font-semibold uppercase tracking-wider text-white/60">{t("checkIn")}</p>
      <p className="text-4xl font-black tracking-[0.3em] text-yai-orange">{code}</p>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`${t("card")} ${code}`} className="mx-auto mt-4 w-full max-w-sm rounded-xl shadow-2xl" />
      ) : (
        <p className="mt-4 text-white/60">…</p>
      )}
      {join && (
        // The card is a picture, so its link cannot be tapped; these can.
        <div className="mx-auto mt-4 grid max-w-sm gap-3 text-left">
          <div className="rounded-xl border border-white bg-white/10 p-4">
            <p className="text-base font-bold text-sky-200">{t("joinByLink")}</p>
            <p className="mt-1 text-sm text-white/85">{t("joinByLinkSteps")}</p>
            <a href={join.link} target="_blank" rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#5059C9] px-5 py-3 text-lg font-bold text-white shadow-lg hover:brightness-110">
              💻 {t("joinMeeting")}{platform ? ` · ${platform}` : ""}
            </a>
          </div>
          {(join.meetingId || join.passcode) && (
            <div className="rounded-xl border border-white bg-white/10 p-4">
              <p className="text-base font-bold text-sky-200">{t("joinById")}</p>
              <p className="mt-1 text-sm text-white/85">
                {t("joinByIdSteps").split("{url}")[0]}
                {idUrl ? (
                  <a href={`https://www.${idUrl}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline">{idUrl}</a>
                ) : "the meeting website"}
                {t("joinByIdSteps").split("{url}")[1]}
              </p>
              {join.meetingId && (
                <p className="mt-3 text-white"><span className="text-sm text-white/70">{t("meetingId")}</span><br />
                  <span className="select-all text-2xl font-extrabold tracking-wide">{join.meetingId}</span></p>
              )}
              {join.passcode && (
                <p className="mt-2 text-white"><span className="text-sm text-white/70">{t("passcode")}</span><br />
                  <span className="select-all text-2xl font-extrabold tracking-wide">{join.passcode}</span></p>
              )}
            </div>
          )}
        </div>
      )}
      <button type="button" disabled={!url} onClick={() => url && save(url)}
        className="mt-4 rounded-full bg-yai-orange px-6 py-2.5 text-[15px] font-bold text-white shadow-lg disabled:opacity-50">
        {t("saveCard")}
      </button>
    </div>
  );
}
