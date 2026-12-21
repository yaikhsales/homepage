"use client";

/* The job-post poster — one component for the public JOIN Yai section, the
 * /jobposter page the dashboard shows in its preview (and saves as PNG),
 * and nothing else. Drawn at a fixed 540 × 720 (3:4) and scaled to fit, so
 * every screen and the PNG show the same layout. Inline styles only, so
 * html2canvas copies it faithfully. Khmer on top, English below.
 *
 * Three templates: teal (dark tech), orange (bright factory), blue (clean
 * corporate). All details are the demo company's — nothing real. */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import QRCode from "qrcode";
import { COMPANY, POSTER_TEXT, dateEn, dateKm, joinUrl, local, salaryText, type JobPost, type TemplateId } from "@/lib/job-post";

export const POSTER_W = 540;
export const POSTER_H = 720;

const FONT =
  '"Kantumruy Pro", "Noto Sans Khmer", "Khmer Sangam MN", "Khmer OS Battambang", "Leelawadee UI", Inter, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

type Theme = {
  bg: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  headline: string;
  headlineShadow: string;
  box: string;
  boxBorder: string;
  pill: string;
  pillBorder: string;
  pillText: string;
  pillEn: string;
  tick: string;
  strip: string;
  stripText: string;
  closeBg: string;
  closeText: string;
};

const THEMES: Record<TemplateId, Theme> = {
  teal: {
    bg: "radial-gradient(120% 80% at 80% 15%, #0b3b47 0%, #06202a 45%, #040f16 100%)",
    text: "#e6fbff",
    muted: "#9fd3dc",
    accent: "#2dd4bf",
    accent2: "#38bdf8",
    headline: "#f0fdff",
    headlineShadow: "0 0 18px rgba(45,212,191,.55), 0 2px 0 #0e7490",
    box: "rgba(13, 40, 52, .72)",
    boxBorder: "rgba(94, 234, 212, .35)",
    pill: "linear-gradient(90deg, rgba(14,116,144,.35), rgba(16,185,129,.25))",
    pillBorder: "#2dd4bf",
    pillText: "#ffffff",
    pillEn: "#5eead4",
    tick: "#34d399",
    strip: "rgba(4, 15, 22, .85)",
    stripText: "#e6fbff",
    closeBg: "rgba(13, 40, 52, .9)",
    closeText: "#e6fbff",
  },
  orange: {
    bg: "linear-gradient(180deg, #fff7ed 0%, #ffffff 55%, #fff1e6 100%)",
    text: "#1f2937",
    muted: "#6b7280",
    accent: "#f97316",
    accent2: "#ea580c",
    headline: "#c2410c",
    headlineShadow: "0 2px 0 #fed7aa",
    box: "#ffffff",
    boxBorder: "#fdba74",
    pill: "#fff7ed",
    pillBorder: "#f97316",
    pillText: "#7c2d12",
    pillEn: "#ea580c",
    tick: "#16a34a",
    strip: "#f97316",
    stripText: "#ffffff",
    closeBg: "#7c2d12",
    closeText: "#ffffff",
  },
  blue: {
    bg: "linear-gradient(160deg, #0b2a6f 0%, #143c8c 38%, #eef3ff 38.1%, #ffffff 100%)",
    text: "#0f172a",
    muted: "#475569",
    accent: "#2563eb",
    accent2: "#1d4ed8",
    headline: "#ffffff",
    headlineShadow: "0 2px 10px rgba(0,0,0,.25)",
    box: "#ffffff",
    boxBorder: "#bfdbfe",
    pill: "#eff6ff",
    pillBorder: "#2563eb",
    pillText: "#0f172a",
    pillEn: "#1d4ed8",
    tick: "#2563eb",
    strip: "#0b2a6f",
    stripText: "#ffffff",
    closeBg: "#2563eb",
    closeText: "#ffffff",
  },
};

function Mesh({ color }: { color: string }) {
  // A decorative network of dots and lines, top-right — echoes the "AI" look without any real logo.
  const pts: [number, number][] = [
    [40, 30], [95, 15], [150, 35], [190, 80], [170, 135], [120, 160], [65, 140], [25, 95], [85, 85], [140, 95], [105, 45], [55, 60], [160, 60], [95, 125],
  ];
  const links: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [8, 9], [8, 10], [8, 11], [9, 12], [9, 13], [10, 1], [11, 0], [12, 2], [13, 5], [8, 13], [9, 4], [11, 7], [10, 12], [6, 13],
  ];
  return (
    <svg width="210" height="180" viewBox="0 0 210 180" style={{ position: "absolute", right: 18, top: 70, opacity: 0.9 }} aria-hidden>
      {links.map(([a, b], i) => (
        <line key={i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} stroke={color} strokeOpacity={0.55} strokeWidth={1.2} />
      ))}
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 4.5 : 3} fill={color} />
      ))}
    </svg>
  );
}

function Tick({ color }: { color: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden>
      <path d="M4 12.5l5 5L20 6.5" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The poster at its native 540 × 720. */
const dateZh = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? `${m[1]}年${Number(m[2])}月${Number(m[3])}日` : iso;
};

export function JobPoster({ post, id }: { post: JobPost; id?: string }) {
  const th = THEMES[post.template] || THEMES.teal;
  const T = POSTER_TEXT;
  const zh = post.lang === "zh";
  const L = (b: { km: string; en: string; zh?: string }) => local(b, zh ? "zh" : "km");
  const salary = salaryText(post.salary);
  const link = post.no ? joinUrl(post.no).replace("https://", "") : "yaikh.com/join";
  // Scannable QR → the same apply link the dashboard's "Link" button copies (Gamini 12-21).
  // Drawn locally as a data URL, so html2canvas copies it into the PNG.
  const qrUrl = post.no ? joinUrl(post.no) : "https://yaikh.com/join";
  const [qr, setQr] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(qrUrl, { margin: 1, width: 240, errorCorrectionLevel: "M", color: { dark: "#0f172a", light: "#ffffff" } })
      .then((u: string) => live && setQr(u))
      .catch(() => live && setQr(""));
    return () => {
      live = false;
    };
  }, [qrUrl]);
  const light = post.template !== "teal";

  const root: CSSProperties = {
    position: "relative",
    width: POSTER_W,
    height: POSTER_H,
    overflow: "hidden",
    background: th.bg,
    color: th.text,
    fontFamily: FONT,
    borderRadius: 18,
    boxSizing: "border-box",
    padding: "22px 26px 0",
  };

  return (
    <div id={id} style={root} data-poster={post.template}>
      {post.template === "teal" && <Mesh color={th.accent} />}
      {post.template === "orange" && (
        <div style={{ position: "absolute", right: -60, top: -60, width: 240, height: 240, borderRadius: "50%", background: "radial-gradient(circle, #fdba74 0%, rgba(253,186,116,0) 70%)" }} />
      )}

      {/* Logo row */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, position: "relative" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={COMPANY.logo} alt="" width={50} height={50} style={{ width: 50, height: 50, borderRadius: "50%", background: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,.25)" }} />
        <div style={{ lineHeight: 1.15 }}>
          <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: 0.4, color: post.template === "blue" ? "#ffffff" : th.text }}>{COMPANY.name}</div>
          <div style={{ fontSize: 11, color: post.template === "blue" ? "#c7d2fe" : th.muted }}>{zh ? "金边" : COMPANY.cityKm} · {COMPANY.city}</div>
        </div>
      </div>

      {/* Headline */}
      <div style={{ position: "relative", marginTop: 16 }}>
        <div style={{ fontSize: 56, fontWeight: 900, lineHeight: 1.1, color: th.headline, textShadow: th.headlineShadow }}>{L(T.headline)}</div>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: post.template === "blue" ? "#bfdbfe" : th.accent, marginTop: 2 }}>{T.headline.en}</div>
        <div style={{ fontSize: 17, fontWeight: 700, marginTop: 6, color: post.template === "blue" ? "#ffffff" : th.text }}>{L(T.subtitle)}</div>
        <div style={{ fontSize: 13, color: post.template === "blue" ? "#dbeafe" : th.muted }}>{T.subtitle.en}</div>
      </div>

      {/* Intro box */}
      <div
        style={{
          position: "relative",
          marginTop: 12,
          background: th.box,
          border: `1px solid ${th.boxBorder}`,
          borderLeft: `4px solid ${th.accent}`,
          borderRadius: 12,
          padding: "8px 12px",
          boxShadow: light ? "0 4px 14px rgba(15,23,42,.08)" : "none",
        }}
      >
        <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>{L(T.intro)}</div>
        <div style={{ fontSize: 10.5, lineHeight: 1.35, color: th.muted, marginTop: 2 }}>{T.intro.en}</div>
      </div>

      {/* Positions */}
      <div
        style={{
          position: "relative",
          marginTop: 10,
          background: th.box,
          border: `1px solid ${th.boxBorder}`,
          borderRadius: 14,
          padding: "10px 14px",
          boxShadow: light ? "0 4px 14px rgba(15,23,42,.08)" : "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, borderBottom: `2px solid ${th.accent}`, paddingBottom: 4, marginBottom: 8 }}>
          <span style={{ fontSize: 17, fontWeight: 800 }}>{L(T.positions)}</span>
          <span style={{ fontSize: 12, color: th.muted }}>{T.positions.en}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {post.titles.slice(0, 3).map((t, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "baseline",
                flexWrap: "wrap",
                gap: 8,
                background: th.pill,
                border: `1.5px solid ${th.pillBorder}`,
                borderRadius: 999,
                padding: "4px 14px",
              }}
            >
              <span style={{ fontSize: 16, fontWeight: 800, color: th.pillText }}>{L(t) || t.en}</span>
              {t.en && L(t) && <span style={{ fontSize: 13, fontWeight: 700, color: th.pillEn }}>({t.en})</span>}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 2 }}>
          {salary && (
            <div style={{ display: "flex", gap: 8 }}>
              <Tick color={th.tick} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 800 }}>{L(salary)}</div>
                <div style={{ fontSize: 10.5, color: th.muted }}>{salary.en}</div>
              </div>
            </div>
          )}
          {T.benefits.slice(0, salary ? 2 : 3).map((b, i) => (
            <div key={i} style={{ display: "flex", gap: 8 }}>
              <Tick color={th.tick} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{L(b)}</div>
                <div style={{ fontSize: 10.5, color: th.muted }}>{b.en}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Contact strip + closing date, pinned to the bottom */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, background: th.strip, color: th.stripText, padding: "10px 124px 14px 20px" }}>
        <div style={{ display: "flex", justifyContent: "center", gap: 14, fontSize: 12.5, flexWrap: "wrap" }}>
          <span>
            {L(T.apply)} · {T.apply.en}: <b>{link}</b>
          </span>
          <span style={{ opacity: 0.6 }}>|</span>
          <span>{COMPANY.email}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
          <div
            style={{
              background: th.closeBg,
              color: th.closeText,
              border: `1.5px solid ${th.accent}`,
              borderRadius: 999,
              padding: "5px 18px",
              textAlign: "center",
              lineHeight: 1.25,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 800 }}>
              {zh ? `${T.closing.zh}：${dateZh(post.closing_at)}` : `${T.closing.km}៖ ${dateKm(post.closing_at)}`}
            </div>
            <div style={{ fontSize: 10.5, opacity: 0.85 }}>
              {T.closing.en}: {dateEn(post.closing_at)}
            </div>
          </div>
        </div>
      </div>

      {/* QR: scan → apply page, bottom-right over the strip */}
      {qr && (
        <div
          data-poster-qr={qrUrl}
          style={{
            position: "absolute",
            right: 16,
            bottom: 12,
            width: 96,
            background: "#ffffff",
            borderRadius: 10,
            padding: "6px 6px 4px",
            boxShadow: "0 4px 14px rgba(0,0,0,.25)",
            border: `2px solid ${th.accent}`,
            textAlign: "center",
            boxSizing: "border-box",
          }}
        >
          <img src={qr} alt="QR" width={80} height={80} style={{ display: "block", margin: "0 auto", width: 80, height: 80 }} />
          <div style={{ fontSize: 9, fontWeight: 800, color: "#0f172a", lineHeight: 1.2, marginTop: 2 }}>
            {zh ? T.scan.zh : T.scan.km}
          </div>
          <div style={{ fontSize: 8, color: "#475569", lineHeight: 1.1 }}>{T.scan.en}</div>
        </div>
      )}
    </div>
  );
}

/** The poster scaled to the width of its container (keeps the 3:4 shape). */
export function ScaledPoster({ post, maxWidth = POSTER_W, id }: { post: JobPost; maxWidth?: number; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(Math.min(maxWidth, POSTER_W));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setW(Math.min(maxWidth, el.clientWidth || maxWidth));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxWidth]);
  const k = w / POSTER_W;
  return (
    <div ref={ref} style={{ width: "100%", maxWidth, minWidth: 0 }}>
      <div style={{ width: w, height: POSTER_H * k, overflow: "hidden", borderRadius: 18 * k, boxShadow: "0 12px 30px rgba(15,23,42,.25)" }}>
        <div style={{ transform: `scale(${k})`, transformOrigin: "top left", width: POSTER_W, height: POSTER_H }}>
          <JobPoster post={post} id={id} />
        </div>
      </div>
    </div>
  );
}
