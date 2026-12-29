"use client";

/* The round language flags: homepage bar, phone menu, and the pages behind the menu. `big` = 32px, shown at every width. */
import { useLang, type Lang } from "@/app/i18n";

export default function LangFlags({ scrolled = false, big = false, only, onPick }: { scrolled?: boolean; big?: boolean; only?: Lang[]; onPick?: (l: Lang) => void }) {
  const { lang, setLang } = useLang();
  const langs: Array<{ code: Lang; label: string; svg: React.ReactNode }> = [
    { code: "km", label: "ខ្មែរ · Khmer",       svg: <FlagKH /> },
    { code: "en", label: "English",              svg: <FlagGB /> },
    { code: "zh", label: "中文 · Chinese",       svg: <FlagCN /> },
    { code: "ja", label: "日本語 · Japanese",    svg: <FlagJP /> },
    { code: "ko", label: "한국어 · Korean",       svg: <FlagKR /> },
    { code: "bn", label: "বাংলা · Bengali",     svg: <FlagBD /> },
    { code: "hi", label: "हिन्दी · Hindi",       svg: <FlagIN /> },
  ];
  const shown = only ? only.map((c) => langs.find((l) => l.code === c)!) : langs;
  return (
    <div className={big ? "flex flex-wrap items-center gap-3" : "hidden md:flex items-center gap-1 xl:gap-1.5"}>
      {shown.map((l) => (
        <button
          key={l.code}
          type="button"
          title={l.label}
          aria-label={`Switch to ${l.label}`}
          aria-pressed={lang === l.code}
          onClick={() => { setLang(l.code); onPick?.(l.code); }}
          className={`group relative ${big ? "w-8 h-8" : "w-6 h-6 min-[1440px]:w-7 min-[1440px]:h-7"} rounded-full overflow-hidden transition-all hover:-translate-y-0.5 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-yai-amber ${
            lang === l.code ? "ring-2 ring-yai-amber scale-110" : ""
          }`}
          style={{
            // 3D domed button: drop shadow + amber ring outline
            boxShadow: scrolled
              ? "0 2px 5px rgba(10,31,71,0.35), 0 0 0 1px rgba(10,31,71,0.15)"
              : "0 3px 8px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.55)",
          }}
        >
          {/* Flag artwork */}
          <span className="absolute inset-0 block rounded-full overflow-hidden">
            {l.svg}
          </span>
          {/* Glossy top highlight (the "dome" effect) */}
          <span
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 80% 60% at 50% 18%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.18) 35%, transparent 60%)",
            }}
          />
          {/* Inset rim shadow — gives the button its rim/edge */}
          <span
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              boxShadow:
                "inset 0 1px 1px rgba(255,255,255,0.5), inset 0 -2px 4px rgba(0,0,0,0.35)",
            }}
          />
          {/* Hover ring */}
          <span className="absolute inset-0 rounded-full pointer-events-none ring-0 group-hover:ring-2 ring-yai-amber transition-all" />
        </button>
      ))}
    </div>
  );
}

/* ─── tiny round-clipped flag SVGs (no external assets needed) ─── */
function FlagKH() {
  return (
    /* Real Cambodia flag PNG — the proper Angkor Wat silhouette + correct
       blue / red proportions, far cleaner than the hand-drawn SVG. */
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/images/flag-kh.png"
      alt=""
      className="w-full h-full object-cover"
      draggable={false}
    />
  );
}
function FlagGB() {
  return (
    <svg viewBox="0 0 60 60" className="w-full h-full">
      <g>
        <rect width="60" height="60" fill="#012169" />
        <path d="M0,0 L60,60 M60,0 L0,60" stroke="#fff" strokeWidth="10" />
        <path d="M0,0 L60,60 M60,0 L0,60" stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 V60 M0,30 H60" stroke="#fff" strokeWidth="14" />
        <path d="M30,0 V60 M0,30 H60" stroke="#C8102E" strokeWidth="8" />
      </g>
    </svg>
  );
}
function FlagCN() {
  return (
    <svg viewBox="0 0 60 60" className="w-full h-full">
      <g>
        <rect width="60" height="60" fill="#DE2910" />
        <Star cx={15} cy={15} r={6} />
        <Star cx={26} cy={8} r={2.2} />
        <Star cx={31} cy={14} r={2.2} />
        <Star cx={31} cy={22} r={2.2} />
        <Star cx={26} cy={28} r={2.2} />
      </g>
    </svg>
  );
}
function FlagJP() {
  return (
    <svg viewBox="0 0 60 60" className="w-full h-full">
      <g>
        <rect width="60" height="60" fill="#fff" />
        <circle cx="30" cy="30" r="12" fill="#BC002D" />
      </g>
    </svg>
  );
}
function FlagKR() {
  /* South Korea — Taegukgi. White field, red-and-blue taegeuk (yin-yang)
     circle in the centre, four black trigrams at the corners. */
  return (
    <svg viewBox="0 0 60 60" className="w-full h-full">
      <g>
        <rect width="60" height="60" fill="#fff" />
        {/* Taegeuk — red top half, blue bottom half */}
        <circle cx="30" cy="30" r="11" fill="#C60C30" />
        <path
          d="M 30 19 a 11 11 0 0 1 0 22 a 5.5 5.5 0 0 1 0 -11 a 5.5 5.5 0 0 0 0 -11"
          fill="#003478"
        />
        {/* 4 trigrams — corners, slightly inset */}
        <g fill="#000">
          {/* top-left: Geon (☰) — three solid bars */}
          <rect x="7"  y="13"  width="9" height="1.4" />
          <rect x="7"  y="15.6" width="9" height="1.4" />
          <rect x="7"  y="18.2" width="9" height="1.4" />
          {/* top-right: Gam (☵) — solid · broken · broken (centred breaks) */}
          <rect x="44" y="13"   width="9" height="1.4" />
          <rect x="44" y="15.6" width="3.6" height="1.4" />
          <rect x="49.4" y="15.6" width="3.6" height="1.4" />
          <rect x="44" y="18.2" width="3.6" height="1.4" />
          <rect x="49.4" y="18.2" width="3.6" height="1.4" />
          {/* bottom-left: Ri (☲) — broken · solid · broken */}
          <rect x="7"  y="41"   width="3.6" height="1.4" />
          <rect x="12.4" y="41" width="3.6" height="1.4" />
          <rect x="7"  y="43.6" width="9" height="1.4" />
          <rect x="7"  y="46.2" width="3.6" height="1.4" />
          <rect x="12.4" y="46.2" width="3.6" height="1.4" />
          {/* bottom-right: Gon (☷) — three broken bars */}
          <rect x="44" y="41"   width="3.6" height="1.4" />
          <rect x="49.4" y="41"   width="3.6" height="1.4" />
          <rect x="44" y="43.6" width="3.6" height="1.4" />
          <rect x="49.4" y="43.6" width="3.6" height="1.4" />
          <rect x="44" y="46.2" width="3.6" height="1.4" />
          <rect x="49.4" y="46.2" width="3.6" height="1.4" />
        </g>
      </g>
    </svg>
  );
}

function FlagBD() {
  return (
    <svg viewBox="0 0 60 60" className="w-full h-full">
      <g>
        <rect width="60" height="60" fill="#006A4E" />
        <circle cx="27" cy="30" r="12" fill="#F42A41" />
      </g>
    </svg>
  );
}
function FlagIN() {
  return (
    <svg viewBox="0 0 60 60" className="w-full h-full">
      <g>
        <rect width="60" height="20" fill="#FF9933" />
        <rect y="20" width="60" height="20" fill="#fff" />
        <rect y="40" width="60" height="20" fill="#138808" />
        <circle cx="30" cy="30" r="6" fill="none" stroke="#000080" strokeWidth="1" />
        <circle cx="30" cy="30" r="1.5" fill="#000080" />
      </g>
    </svg>
  );
}
function Star({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r / 2.5;
    return `${cx + rr * Math.cos(angle)},${cy + rr * Math.sin(angle)}`;
  }).join(" ");
  return <polygon points={points} fill="#FFDE00" />;
}
