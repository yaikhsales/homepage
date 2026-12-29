"use client";

/* The price ladder, steps 1 to 6. One list for the homepage (#pricing) and /subscribe, so the two can never differ. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutGroup } from "framer-motion";
import { useLang } from "@/app/i18n";

/* A word in the pictures below, in the language of the flag. */
const W = ({ k }: { k: string }) => <>{useLang().t(k)}</>;

/* ── Inline SVG icons used by the staircase ── */
/* ── Step 4 art: the two Ai Server boxes we install, and the two Ai add-ons ── */
/* Real product photos (Wikimedia Commons), cut out of their backgrounds. Their
   licences need the credit line under the staircase: keep it with the pictures. */
const SC_ArtMacMini = (
  <img src="/images/server-mac-mini.webp" alt="Mac mini Ai server" width={440} height={273} className="h-auto w-[98px] drop-shadow-md" />
);
const SC_ArtSpark = (
  <img src="/images/server-nvidia-spark.webp" alt="Nvidia Spark Ai server" width={440} height={320} className="h-auto w-[98px] drop-shadow-md" />
);
const SC_ArtServers = (
  <div className="flex flex-col items-center justify-center gap-1">
    {SC_ArtMacMini}
    <div className="text-[12px] font-bold leading-none text-yai-navy">Mac mini</div>
    <div className="text-[11px] font-semibold uppercase leading-none tracking-wider text-slate-600"><W k="st.or" /></div>
    {SC_ArtSpark}
    <div className="text-[12px] font-bold leading-none text-yai-navy">Nvidia Spark</div>
  </div>
);
const SC_ArtAdminAi = (
  <img src="/images/step-admin-team.webp" alt="Admin Ai: the administration team, each with a tablet, laptop, scanner or phone" width={480} height={545} className="h-auto w-[124px] max-w-none drop-shadow-md" />
);
const SC_ArtOperationAi = (
  <img src="/images/step-operation-line.webp" alt="Operation Ai: sewing line with a tablet at the machine and a supervisor checking on a tablet" width={480} height={414} className="h-auto w-[126px] max-w-none drop-shadow-md" />
);
const SC_IconCloudArrow = (
  <svg viewBox="0 0 40 28" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-8 w-10" aria-hidden="true">
    <path d="M10 22h19a6 6 0 000-12h-.7A9 9 0 0011 8.5 6.8 6.8 0 0010 22z" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16 17l4-4 4 4M20 13v10" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const SC_IconAiMachine = (
  <svg viewBox="0 0 40 30" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-8 w-10" aria-hidden="true">
    <rect x="4" y="3" width="32" height="20" rx="3" />
    <path d="M15 27h10M20 23v4" strokeLinecap="round" />
    <rect x="12" y="8" width="16" height="10" rx="2" />
    <circle cx="16" cy="13" r="1.2" fill="currentColor" stroke="none" />
    <path d="M20 10v6M24 10v6" strokeLinecap="round" />
  </svg>
);

/* ── Avatar-cluster blocks — 5 sizes from core team through factory ── */
const SC_ClusterTeam = (
  <div className="flex flex-col items-center gap-1.5">
    <div className="flex max-w-full items-center justify-center -space-x-2">
      {[1, 2, 3, 4, 6].map((n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={n} src={`/images/agent-${n}.png`} alt="" className="h-6 w-6 rounded-full object-cover ring-2 ring-white shadow-sm" />
      ))}
    </div>
    <div className="flex items-end gap-0.5 text-yai-blue h-2.5">
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-2 h-2 opacity-55">
        <path d="M21 11c0 3.9-4 7-9 7-1 0-2-.1-3-.4l-4 2.4 1-3.6C3 14.6 2.4 12.9 2.4 11c0-3.9 4-7 9-7s9.6 3.1 9.6 7z" />
      </svg>
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-2.5 h-2.5">
        <path d="M21 11c0 3.9-4 7-9 7-1 0-2-.1-3-.4l-4 2.4 1-3.6C3 14.6 2.4 12.9 2.4 11c0-3.9 4-7 9-7s9.6 3.1 9.6 7z" />
      </svg>
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-2 h-2 opacity-55">
        <path d="M21 11c0 3.9-4 7-9 7-1 0-2-.1-3-.4l-4 2.4 1-3.6C3 14.6 2.4 12.9 2.4 11c0-3.9 4-7 9-7s9.6 3.1 9.6 7z" />
      </svg>
    </div>
    <div className="text-[9px] font-bold text-yai-blue uppercase tracking-wider"><W k="st.team1" /></div>
  </div>
);

const SC_ClusterMidTeam = (
  <div className="flex flex-col items-center gap-1.5">
    <div className="grid grid-cols-7 gap-[2px]">
      {[1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 18, 20, 22].map((n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={n} src={`/images/agent-${n}.png`} alt="" className="w-[14px] h-[14px] rounded-full ring-[1.5px] ring-white shadow-sm object-cover" />
      ))}
    </div>
    <div className="text-[9px] font-bold text-yai-blue uppercase tracking-wider"><W k="st.team2" /></div>
  </div>
);

const SC_ClusterBigTeam = (
  <div className="flex flex-col items-center gap-1.5">
    <div className="grid grid-cols-7 gap-[1px]">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 24, 25, 26, 29, 30, 33, 38].map((n, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={`/images/agent-${n}.png`} alt="" className="w-[10px] h-[10px] rounded-full ring-[0.5px] ring-white object-cover" />
      ))}
    </div>
    <div className="text-[9px] font-bold text-yai-blue uppercase tracking-wider"><W k="st.team3" /></div>
  </div>
);

const SC_ClusterAgentic = (
  <div className="flex flex-col items-center gap-1">
    <div className="flex items-center -space-x-1.5">
      {[1, 4, 9, 22].map((n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={n} src={`/images/agent-${n}.png`} alt="" className="w-6 h-6 rounded-full ring-2 ring-white shadow-sm object-cover" />
      ))}
    </div>
    <div className="text-[8px] font-bold text-yai-blue uppercase tracking-wider">+ many others</div>
  </div>
);

const SC_ClusterBrain = (
  <div className="flex flex-col items-center gap-1.5 text-yai-orange">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-9 h-9">
      <path d="M9 4a2.6 2.6 0 00-2.6 2.6c-1.4 0-2.4 1-2.4 2.4 0 1 .6 1.9 1.5 2.3-.3.5-.5 1-.5 1.6a2.5 2.5 0 002.5 2.5v.6A2.6 2.6 0 009 19V4z" />
      <path d="M15 4a2.6 2.6 0 012.6 2.6c1.4 0 2.4 1 2.4 2.4 0 1-.6 1.9-1.5 2.3.3.5.5 1 .5 1.6a2.5 2.5 0 01-2.5 2.5v.6A2.6 2.6 0 0115 19V4z" />
      <line x1="12" y1="4" x2="12" y2="21" strokeLinecap="round" />
    </svg>
    <div className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/agent-boss.png" alt="" className="w-9 h-9 rounded-full ring-2 ring-white shadow object-cover" />
      <div className="absolute -top-1 -right-2 bg-white border border-yai-orange rounded-full w-4 h-4 flex items-center justify-center shadow-sm">
        <svg viewBox="0 0 24 24" fill="none" stroke="#F37021" strokeWidth="2.5" className="w-2.5 h-2.5">
          <path d="M21 11c0 3.9-4 7-9 7-1 0-2-.1-3-.4l-4 2.4 1-3.6C3 14.6 2.4 12.9 2.4 11c0-3.9 4-7 9-7s9.6 3.1 9.6 7z" />
        </svg>
      </div>
    </div>
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} viewBox="0 0 24 24" fill="currentColor" className="w-2.5 h-2.5">
          <path d="M3 21h18V11l-6 4V11l-6 4V7L3 11v10z" />
        </svg>
      ))}
    </div>
    <div className="text-[8px] font-bold uppercase tracking-wider leading-tight text-center">5 factories<br />1 chat</div>
  </div>
);

/* Steps 5–6: photo-real pictures. The drone and robot dog are real photos
   (Wikimedia Commons; credit line under the staircase). The face terminal and
   thermal camera are Ai-made product pictures with no brand. */
const SC_ArtFaceScan = (
  <img src="/images/step-face-terminal.webp" alt="Face recognition terminal" width={300} height={691} className="h-[138px] w-auto drop-shadow-md" />
);
const SC_ArtThermalCam = (
  <img src="/images/step-thermal-camera.webp" alt="Dual-lens thermal camera" width={440} height={190} className="h-auto w-[114px] drop-shadow-md" />
);
const SC_ArtDrone = (
  <img src="/images/step-drone.webp" alt="Camera drone" width={440} height={222} className="h-auto w-[126px] max-w-none drop-shadow-md" />
);
const SC_ArtPatrolRobot = (
  <img src="/images/step-robot-dog.webp" alt="Patrol robot dog" width={440} height={284} className="h-auto w-[118px] max-w-none drop-shadow-md" />
);

const SC_ArtVision = (
  <div className="flex flex-col items-center justify-center gap-4">{SC_ArtFaceScan}{SC_ArtThermalCam}</div>
);
const SC_ArtUnmanned = (
  <div className="flex flex-col items-center justify-center gap-7">{SC_ArtDrone}{SC_ArtPatrolRobot}</div>
);

type StaticStep = {
  step: string;
  stage: string;
  plan: string;
  sub: string; // a text key, as is `per`
  price: string;
  usdAmount: number;
  per: string;
  h: number;
  bg: string;
  accent: string;
  icon: React.ReactNode;
};

const HOMEPAGE_KHR_PER_USD = Number(process.env.NEXT_PUBLIC_SUBSCRIPTION_KHR_PER_USD) || 4100;
const formatHomepageKhr = (amount: number) => `${Math.round(amount).toLocaleString("en-US")} KHR`;

const SC_BEFORE: StaticStep[] = [
  { step: "1", stage: "Cloud · Starter",    plan: "Cloud · Starter",    sub: "st.sub1",     price: "$120",   usdAmount: 120,  per: "st.year", h: 250, bg: "from-sky-100 to-white",    accent: "text-yai-blue", icon: SC_ClusterTeam },
  { step: "2", stage: "Cloud · Growth",     plan: "Cloud · Growth",     sub: "st.sub2",     price: "$750",   usdAmount: 750,  per: "st.year", h: 290, bg: "from-sky-200 to-sky-50",   accent: "text-yai-blue", icon: SC_ClusterMidTeam },
  { step: "3", stage: "Cloud · Enterprise", plan: "Cloud · Enterprise", sub: "st.sub3", price: "$1,200", usdAmount: 1200, per: "st.year", h: 325, bg: "from-blue-200 to-blue-50", accent: "text-yai-blue", icon: SC_ClusterBigTeam },
];

const SC_AFTER: StaticStep[] = [
  { step: "5", stage: "Ai Vision Solutions", plan: "Ai Vision Solutions", sub: "st.sub5",      price: "", usdAmount: 0, per: "", h: 410, bg: "from-violet-200 to-violet-50", accent: "text-yai-blue", icon: SC_ArtVision },
  { step: "6", stage: "Unmanned Systems", plan: "Unmanned Systems", sub: "st.sub6", price: "", usdAmount: 0, per: "", h: 460, bg: "from-orange-200 to-orange-50", accent: "text-yai-orange", icon: SC_ArtUnmanned },
];

function SC_Price({ s }: { s: StaticStep }) {
  const { t } = useLang();
  if (!s.price) return null;
  const prefix = s.price.startsWith("+") ? "+" : "";
  return (
    <div className="flex min-h-[88px] flex-col items-center justify-center rounded-b-xl border border-yai-border bg-white px-1.5 py-2.5 text-center">
      <div className={`whitespace-nowrap text-[24px] font-extrabold leading-none tracking-tight ${s.accent}`}>{s.price.replace("+ ", "+")}</div>
      <div className="mt-1.5 whitespace-nowrap text-[12px] font-bold leading-tight text-slate-700">{prefix}{formatHomepageKhr(s.usdAmount * HOMEPAGE_KHR_PER_USD)}</div>
      <div className="mt-0.5 text-[12px] font-semibold leading-tight text-slate-600">{t(s.per)}</div>
    </div>
  );
}

function SC_StepCard({ s, mode, onContact, onBuy, chosen }: { s: StaticStep; mode: "buy" | "contact"; onContact?: () => void; onBuy?: (plan: string, options?: string[]) => void; chosen?: boolean }) {
  const { t } = useLang();
  const content = (
    <>
      <div className={`flex-1 rounded-t-2xl border border-b-0 border-yai-border bg-gradient-to-b ${s.bg} flex flex-col items-center p-2 text-center`}>
        <div className="text-[11px] font-bold uppercase tracking-widest text-slate-600">{t("st.step", s.step)}</div>
        <div className="text-[15px] font-bold text-yai-navy leading-tight mt-1.5 px-0.5">{s.stage}</div>
        <div className="text-[13px] font-semibold text-slate-700 mt-1 leading-snug">{t(s.sub)}</div>
        <div className={`${s.accent} flex-1 flex items-center justify-center`}>{s.icon}</div>
      </div>
      {/* The homepage uses Contact us for these stages; subscribe can select them. */}
      {mode === "buy" && <SC_Price s={s} />}
      <div className={`mt-2 w-full rounded-md px-1.5 py-2 text-center text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm ${mode === "buy" && !chosen ? "bg-yai-blue" : "bg-yai-orange"}`}>
        {chosen ? `${t("st.selected")} ✓` : mode === "buy" ? t("st.buy") : t("contact.us")}
      </div>
    </>
  );

  const className = "relative flex flex-col shrink-0 w-[132px] rounded-xl transition duration-200 hover:-translate-y-1 hover:drop-shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yai-orange";
  if (mode === "buy" && onBuy) {
    return <button type="button" onClick={() => onBuy(s.plan)} aria-pressed={!!chosen} aria-label={`${t("st.buy")}: ${s.plan}`} className={`${className} ${chosen ? "ring-[3px] ring-yai-orange ring-offset-2 ring-offset-yai-navy" : ""}`} style={{ height: s.h + 64 }}>{content}</button>;
  }
  if (mode === "buy") {
    return <Link href={`/subscribe?plan=${encodeURIComponent(s.plan)}`} aria-label={`${t("st.buy")}: ${s.plan}`} className={className} style={{ height: s.h + 64 }}>{content}</Link>;
  }
  return <button type="button" onClick={onContact} aria-label={`${t("contact.us")}: ${s.plan}`} className={className} style={{ height: s.h + 34 }}>{content}</button>;
}

type StepFourSelection = {
  active: boolean;
  administrative: boolean;
  operation: boolean;
};

function SC_ServerPillar({ selected, onSelect, onContact, onBuy, options }: { selected: boolean; onSelect: () => void; onContact: () => void; onBuy?: (plan: string, options?: string[]) => void; options: string[] }) {
  const { t } = useLang();
  return (
    <div className="relative flex flex-col shrink-0 w-[132px]" style={{ height: 424 }}>
      <button type="button" onClick={onSelect} aria-pressed={selected} className={`flex-1 rounded-t-2xl border border-b-0 border-yai-border bg-gradient-to-b from-indigo-100 to-white flex flex-col items-center p-2 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-yai-orange ${selected ? "ring-2 ring-inset ring-yai-orange" : "hover:brightness-95"}`}>
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">{t("st.step", 4)} · {t("st.required")}</div>
        <div className="text-[15px] font-bold text-yai-navy leading-tight mt-1.5 px-0.5">Ai Server</div>
        <div className="text-[13px] font-semibold text-slate-700 mt-1 leading-snug">{t("st.sub4")}</div>
        <div className="text-yai-blue flex-1 flex items-center justify-center transition-colors">{SC_ArtServers}</div>
      </button>
      <div className={`flex min-h-[88px] flex-col items-center justify-center rounded-b-xl border border-yai-border bg-white px-1.5 py-2.5 text-center ${selected ? "ring-2 ring-inset ring-yai-orange" : ""}`}>
        <div className="whitespace-nowrap text-[24px] font-extrabold leading-none tracking-tight text-yai-orange">$2,500</div>
        <div className="mt-1.5 whitespace-nowrap text-[12px] font-bold leading-tight text-slate-700">{formatHomepageKhr(2500 * HOMEPAGE_KHR_PER_USD)}</div>
        <div className="mt-0.5 text-[12px] font-semibold leading-tight text-slate-600">{t("st.hardware")}</div>
      </div>
      <div className="mt-2">
        <button type="button" onClick={selected ? (onBuy ? () => onBuy("Ai Server", options) : onContact) : onSelect} className={`w-full rounded-md px-1 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm ${selected ? "bg-yai-orange" : "bg-yai-blue"}`}>
          {selected ? (onBuy ? t("st.buy") : t("contact.us")) : t("st.selectFirst")}
        </button>
      </div>
    </div>
  );
}

function SC_TwinPillar({
  title,
  sub,
  icon,
  usdAmount,
  bg,
  accent,
  enabled,
  selected,
  onToggle,
}: {
  title: string;
  sub: string;
  icon: React.ReactNode;
  usdAmount: number;
  bg: string;
  accent: string;
  enabled: boolean;
  selected: boolean;
  onToggle: () => void;
}) {
  const { t } = useLang();
  return (
    <div className={`relative flex flex-col shrink-0 w-[132px] transition duration-200 `} style={{ height: 424 }}>
      <button
        type="button"
        disabled={!enabled}
        onClick={onToggle}
        aria-pressed={selected}
        aria-label={`${selected ? "Remove" : "Add"} ${title}`}
        className={`flex min-h-0 flex-1 flex-col rounded-xl text-center transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yai-orange ${enabled ? "hover:-translate-y-1 hover:drop-shadow-md" : "cursor-not-allowed"}`}
      >
        <div className={`flex flex-1 flex-col items-center rounded-t-2xl border border-b-0 border-yai-border bg-gradient-to-b ${bg} p-2 transition-colors ${selected ? "ring-2 ring-inset ring-yai-orange" : ""}`}>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">{t("st.step", 4)} · {t("st.optional")}</div>
          <div className="mt-1.5 px-0.5 text-[15px] font-bold leading-tight text-yai-navy">{title}</div>
          <div className="mt-1 text-[13px] font-semibold leading-snug text-slate-700">{t(sub)}</div>
          <div className={`flex flex-1 items-center justify-center transition-colors ${accent}`}>{icon}</div>
        </div>
        <div className={`flex min-h-[88px] flex-col items-center justify-center rounded-b-xl border border-yai-border bg-white px-1.5 py-2.5 text-center ${selected ? "ring-2 ring-inset ring-yai-orange" : ""}`}>
          <div className={`whitespace-nowrap text-[24px] font-extrabold leading-none tracking-tight ${accent}`}>+${usdAmount.toLocaleString("en-US")}</div>
          <div className="mt-1.5 whitespace-nowrap text-[12px] font-bold leading-tight text-slate-700">+{formatHomepageKhr(usdAmount * HOMEPAGE_KHR_PER_USD)}</div>
          <div className="mt-0.5 text-[12px] font-semibold leading-tight text-slate-600">{t("st.addon")}</div>
        </div>
      </button>
      <div className="mt-2">
        <button type="button" disabled={!enabled} onClick={onToggle} aria-pressed={selected} aria-label={`${selected ? "Remove" : "Add"} ${title}`} className={`w-full rounded-md border px-1 py-2 text-[10px] font-bold uppercase tracking-wide shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yai-orange ${selected ? "border-yai-blue bg-yai-blue text-white" : "border-yai-blue/40 bg-white text-yai-blue"} ${enabled ? "hover:border-yai-blue" : "cursor-not-allowed"}`}>
          {!enabled ? t("st.needs") : selected ? `${t("st.added")} ✓` : t("st.add")}
        </button>
      </div>
    </div>
  );
}

/** On the homepage "Buy" opens /subscribe. On /subscribe itself (`onBuy`) it picks the plan and goes on to the payment. */
export default function PricingStaircase({ onBuy, onOptionsChange, chosen }: { onBuy?: (plan: string, options?: string[]) => void; onOptionsChange?: (plan: string, options: string[]) => void; chosen?: string | null } = {}) {
  const { t } = useLang();
  const [noteA, noteB, noteC] = t("st.note").split("|");
  const [stepFour, setStepFour] = useState<StepFourSelection>({ active: false, administrative: false, operation: false });
  const [contactInterest, setContactInterest] = useState<{ plan: string; options: string[] } | null>(null);

  const selectStepFour = () => {
    setStepFour((current) => current.active ? current : { ...current, active: true });
  };

  const contactStepFour = () => {
    const options = [stepFour.administrative && "Admin Ai", stepFour.operation && "Operation Ai"].filter(Boolean) as string[];
    setContactInterest({ plan: "Ai Server", options });
  };

  const toggleStepFourOption = (key: "administrative" | "operation") => {
    const next = { ...stepFour, [key]: !stepFour[key] };
    setStepFour(next);
    onOptionsChange?.("Ai Server", [next.administrative && "Admin Ai", next.operation && "Operation Ai"].filter(Boolean) as string[]);
  };

  const stepFourOptions = [stepFour.administrative && "Admin Ai", stepFour.operation && "Operation Ai"].filter(Boolean) as string[];

  return (
    <>
      <div className="overflow-x-auto pb-4 -mx-1 px-1">
        <LayoutGroup>
          <div className="min-w-max">
            <div className="flex items-end gap-4">
              {SC_BEFORE.map((s) => (
                <div key={s.step} className="flex w-[132px] shrink-0 flex-col gap-1">
                  <div className="flex h-8 items-center justify-center text-white/80" aria-hidden="true">
                    {SC_IconCloudArrow}
                  </div>
                  <SC_StepCard s={s} mode="buy" onBuy={onBuy} chosen={!!onBuy && chosen === s.plan} />
                </div>
              ))}
              <div className="flex w-[132px] shrink-0 flex-col gap-1">
                <div className="flex h-8 items-center justify-center text-white/80" aria-hidden="true">
                  {SC_IconAiMachine}
                </div>
                <SC_ServerPillar selected={stepFour.active} onSelect={selectStepFour} onContact={contactStepFour} onBuy={onBuy} options={stepFourOptions} />
              </div>
              <SC_TwinPillar
                title="Admin Ai"
                sub="st.subAdmin"
                icon={SC_ArtAdminAi}
                usdAmount={5000}
                bg="from-sky-200 to-sky-50"
                accent="text-yai-blue"
                enabled={stepFour.active}
                selected={stepFour.administrative}
                onToggle={() => toggleStepFourOption("administrative")}
              />
              <SC_TwinPillar
                title="Operation Ai"
                sub="st.subOps"
                icon={SC_ArtOperationAi}
                usdAmount={10000}
                bg="from-emerald-200 to-emerald-50"
                accent="text-emerald-700"
                enabled={stepFour.active}
                selected={stepFour.operation}
                onToggle={() => toggleStepFourOption("operation")}
              />
              {SC_AFTER.map((s) => (
                <SC_StepCard
                  key={s.step}
                  s={s}
                  mode={onBuy ? "buy" : "contact"}
                  onBuy={onBuy}
                  onContact={() => setContactInterest({ plan: s.plan, options: [] })}
                  chosen={!!onBuy && chosen === s.plan}
                />
              ))}
            </div>
            {/* Phase labels spanning their pillars (towers 124w + 16px gaps · matches Journey ladder) */}
            <div className="flex gap-4 mt-3">
              <div style={{ width: 6 * 132 + 5 * 16 }} className="shrink-0 rounded-md bg-white/10 border border-white/25 py-2 text-center">
                <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-white">{t("st.phase1")}</span>
              </div>
              <div style={{ width: 2 * 132 + 1 * 16 }} className="shrink-0 rounded-md bg-yai-orange/20 border border-yai-orange/50 py-2 text-center">
                <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-yai-amber">{t("st.phase2")}</span>
              </div>
            </div>

          </div>
        </LayoutGroup>
      </div>

      <p className="text-sm text-white/80 italic mt-3">
        {noteA}<span className="text-yai-amber font-semibold">{noteB}</span>{noteC}
      </p>
      <p className="mt-1 text-[11px] leading-snug text-white/55">
        Photos, cut out from the originals: <a href="https://commons.wikimedia.org/wiki/File:Mac_mini_2024_(cropped).jpg" target="_blank" rel="noopener noreferrer" className="underline">Mac mini</a> by Seasider53, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline">CC BY 4.0</a> · <a href="https://commons.wikimedia.org/wiki/File:Nvidia_DGX_Spark_oblique_view_dllu.jpg" target="_blank" rel="noopener noreferrer" className="underline">Nvidia Spark</a> by Daniel Lu, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA 4.0</a> · <a href="https://commons.wikimedia.org/w/index.php?curid=165765158" target="_blank" rel="noopener noreferrer" className="underline">Drone</a> by A.BourgeoisP, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline">CC BY 4.0</a> · <a href="https://commons.wikimedia.org/wiki/File:Boston_Dynamics_Spot_in_Milan.jpg" target="_blank" rel="noopener noreferrer" className="underline">Robot dog</a> by Saggittarius A, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA 4.0</a>. Face terminal and thermal camera: Ai-made pictures.
      </p>

      <ContactInterestModal interest={contactInterest} onClose={() => setContactInterest(null)} />
    </>
  );
}

function ContactInterestModal({ interest, onClose }: { interest: { plan: string; options: string[] } | null; onClose: () => void }) {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!interest) return;
    setEmail("");
    setWebsite("");
    setStatus("idle");
    setError("");
  }, [interest]);

  if (!interest) return null;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const response = await fetch("/api/plan-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, plan: interest.plan, options: interest.options, website }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || t("ci.error"));
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : t("ci.error"));
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="plan-interest-title" className="fixed inset-0 z-[100] flex items-center justify-center bg-yai-navy/65 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-[0.18em] text-yai-orange">{t("contact.us")}</div>
            <h3 id="plan-interest-title" className="mt-1 font-serif text-2xl font-semibold text-yai-navy">{t("ci.title", interest.plan)}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label={t("close")} className="text-2xl leading-none text-gray-400 hover:text-yai-navy">×</button>
        </div>
        {interest.options.length > 0 && <p className="mt-3 text-sm text-gray-600">{t("ci.options", interest.options.join(", "))}</p>}

        {status === "sent" ? (
          <div className="mt-6 rounded-xl bg-green-50 p-4 text-sm text-green-800">
            {t("ci.thanks", email)}
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="plan-interest-email" className="block text-sm font-semibold text-yai-navy">{t("ci.email")}</label>
              <input id="plan-interest-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" className="mt-1 w-full rounded-lg border border-yai-border px-3 py-2.5 text-sm text-yai-navy outline-none focus:border-yai-blue focus:ring-2 focus:ring-yai-blue/20" />
            </div>
            <div className="hidden" aria-hidden="true">
              <label htmlFor="plan-interest-website">Website</label>
              <input id="plan-interest-website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
            </div>
            {status === "error" && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={status === "sending"} className="w-full rounded-lg bg-yai-orange px-4 py-3 text-sm font-extrabold uppercase tracking-wider text-white transition hover:brightness-95 disabled:cursor-wait disabled:opacity-60">
              {status === "sending" ? t("sending") : t("ci.request")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

