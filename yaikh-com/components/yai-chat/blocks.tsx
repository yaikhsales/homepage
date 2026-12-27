"use client";

/* The cards an answer can carry: agents and what each does, plans, partners, the demo tour, the screens, and the
 * message to the team. Facts come from lib/yai-catalog.ts, words from ./copy.ts. */
import { useState } from "react";
import {
  ArrowUpRight, BrainCircuit, Building2, Calculator, CalendarRange, Check, ChevronRight, Factory, Landmark, Laptop, Leaf, Megaphone, Package,
  Presentation, PlayCircle, Radio, ShieldCheck, Ship, Shirt, Smartphone, Tablet, Timer, TrendingUp, Tv, Users, Wrench, Bot, type LucideIcon,
} from "lucide-react";
import { AGENTS, PLANS, agentById, appHref, tr, type Block } from "@/lib/yai-catalog";
import type { Say } from "./copy";

export type ChatLine = { from: "user" | "yai"; text: string };
export type BlockProps = { say: Say; lang: string; /** inside the demo: its pages open in place */ embed?: boolean; onAgent: (id: string) => void; onAgents: () => void; lines: ChatLine[] };

const ICON: Record<string, LucideIcon> = {
  hr: Users, accounting: Calculator, sales: TrendingUp, admin: Building2, csr: Leaf, shipping: Ship, egov: Landmark, mrp: Package, qa: ShieldCheck,
  production: Factory, ce: Timer, ytm: Wrench, "4dp": CalendarRange, ypi: Shirt, social: Megaphone, bigbrain: BrainCircuit,
};
const card = "rounded-2xl border border-yai-border bg-white";
const out = { target: "_blank", rel: "noopener noreferrer" } as const;

export function BlockView({ block, ...p }: BlockProps & { block: Block }) {
  switch (block.type) {
    case "products": return <Products {...p} />;
    case "agents": return <Agents {...p} />;
    case "agent": return <AgentCard {...p} id={block.id} />;
    case "prices": return <Prices {...p} plan={block.plan} />;
    case "partners": return <Partners {...p} />;
    case "demo": return <Tour {...p} />;
    case "apps": return <Screens {...p} />;
    case "person": return <PersonCard {...p} />;
  }
}

function Products({ say }: BlockProps) {
  return (
    <ol className={`${card} divide-y divide-yai-border`}>
      {[1, 2, 3].map((n) => (
        <li key={n} className="flex gap-3 px-4 py-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-yai-navy text-[12px] font-bold text-white">{n}</span>
          <span>
            <span className="block text-[14px] font-semibold text-yai-navy">{say(`l${n}`)}</span>
            <span className="block text-[13px] leading-relaxed text-slate-600">{say(`l${n}d`)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Agents({ say, lang, onAgent }: BlockProps) {
  return (
    <div className="space-y-3">
      {(["office", "factory", "boss"] as const).map((g) => (
        <div key={g}>
          <div className="mb-1.5 text-[12px] font-semibold text-slate-500">{say(`g.${g}`)}</div>
          <div className="grid grid-cols-2 gap-2">
            {AGENTS.filter((a) => a.group === g).map((a) => {
              const I = ICON[a.id] ?? Bot;
              return (
                <button key={a.id} type="button" onClick={() => onAgent(a.id)} className={`${card} flex min-h-[46px] items-center gap-2.5 px-3 py-2 text-left transition hover:border-yai-orange hover:shadow-sm`}>
                  <I size={17} className="shrink-0 text-yai-orange" aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-[13px] font-semibold leading-snug text-yai-navy">{tr(a.name, lang)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function AgentCard({ say, lang, id, onAgents, embed }: BlockProps & { id: string }) {
  const a = agentById(id);
  if (!a) return null;
  const I = ICON[a.id] ?? Bot;
  return (
    <div className={`${card} overflow-hidden`}>
      <div className="flex items-center gap-3 border-b border-yai-border px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-yai-navy text-white"><I size={18} aria-hidden="true" /></span>
        <span className="text-[15px] font-semibold text-yai-navy">{tr(a.name, lang)}</span>
      </div>
      <ul className="space-y-1.5 px-4 py-3">
        {tr(a.does, lang).split("|").map((d) => (
          <li key={d} className="flex gap-2 text-[13.5px] leading-relaxed text-slate-700"><Check size={15} className="mt-1 shrink-0 text-emerald-600" aria-hidden="true" />{d}</li>
        ))}
      </ul>
      {a.apps.length > 0 && (
        <div className="border-t border-yai-border bg-yai-bg/70 px-4 py-3">
          <div className="mb-2 text-[12px] font-semibold text-slate-500">{say("apps")}</div>
          <div className="flex flex-wrap gap-1.5">
            {a.apps.map(([name, path]) =>
              path ? (
                <a key={name} href={appHref(path)} {...(embed ? { target: "_top" } : out)} className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-yai-border bg-white px-2.5 py-1 text-[12.5px] font-semibold text-yai-blue transition hover:border-yai-blue">
                  {name}<ArrowUpRight size={13} aria-hidden="true" />
                </a>
              ) : (
                <span key={name} className="inline-flex min-h-[32px] items-center rounded-lg border border-yai-border px-2.5 py-1 text-[12.5px] font-semibold text-slate-600">{name}</span>
              ),
            )}
          </div>
        </div>
      )}
      <button type="button" onClick={onAgents} className="flex w-full items-center justify-between border-t border-yai-border px-4 py-2.5 text-[13px] font-semibold text-yai-navy transition hover:bg-yai-bg">
        {say("allAgents")}<ChevronRight size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

function Prices({ say, plan }: BlockProps & { plan?: string }) {
  return (
    <ul className={`${card} divide-y divide-yai-border overflow-hidden`}>
      {PLANS.map((p) => (
        <li key={p.id} className={`flex items-center justify-between gap-3 px-4 py-2.5 ${p.id === plan ? "bg-yai-cream" : ""}`}>
          <span className="min-w-0">
            <span className="block text-[14px] font-semibold text-yai-navy">
              {p.name}
              {p.id === plan && <span className="ml-2 rounded-md bg-yai-orange-dark px-1.5 py-0.5 text-[11px] font-bold text-white">{say("fits")}</span>}
            </span>
            <span className="block text-[12.5px] text-slate-600">{say("users", p.users)}</span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block text-[16px] font-bold tabular-nums text-yai-navy">${p.usd.toLocaleString("en-US")}</span>
            <span className="block text-[12px] text-slate-500">{say(p.once ? "once" : "year")}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const PARTNERS = [
  { id: "claude", name: "Claude Partner Network · Anthropic", img: "logo-claude-partner-network.png" },
  { id: "esg", name: "ESG Sustainable Solutions", img: "logo-esg.png" },
  { id: "gk", name: "GK SMART", img: "logo-gksmart.png" },
  { id: "es", name: "ES Packing", img: "logo-espacking.png" },
];
function Partners({ say }: BlockProps) {
  return (
    <ul className={`${card} divide-y divide-yai-border`}>
      {PARTNERS.map((p) => (
        <li key={p.id} className="flex items-center gap-3 px-4 py-3">
          <span className="flex h-10 w-14 shrink-0 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/${p.img}`} alt="" className="max-h-full max-w-full object-contain" draggable={false} />
          </span>
          <span>
            <span className="block text-[14px] font-semibold text-yai-navy">{p.name}</span>
            <span className="block text-[13px] leading-snug text-slate-600">{say(`p.${p.id}`)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Tour({ say, onAgents, embed }: BlockProps) {
  const rows: Array<[string, LucideIcon, string | null]> = [
    ["d1", Presentation, "/experience?cover=1"], ["d2", PlayCircle, "/experience?cover=0"], ["d3", Bot, null], ["d4", Tv, "/experience?cover=0"],
  ];
  const cls = "flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-yai-bg";
  return (
    <div className={`${card} divide-y divide-yai-border overflow-hidden`}>
      {rows.map(([k, I, href]) => {
        const body = (
          <>
            <I size={19} className="shrink-0 text-yai-orange" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-yai-navy">{say(k)}</span>
              <span className="block text-[13px] leading-snug text-slate-600">{say(`${k}d`)}</span>
            </span>
            {href ? <ArrowUpRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" /> : <ChevronRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" />}
          </>
        );
        return href ? <a key={k} href={href} {...(embed ? { target: "_top" } : out)} className={cls}>{body}</a> : <button key={k} type="button" onClick={onAgents} className={cls}>{body}</button>;
      })}
    </div>
  );
}

function Screens({ say }: BlockProps) {
  const rows: Array<[string, LucideIcon]> = [["pc", Laptop], ["tv", Tv], ["phone", Smartphone], ["pad", Tablet], ["iot", Radio]];
  return (
    <ul className={`${card} divide-y divide-yai-border`}>
      {rows.map(([k, I]) => (
        <li key={k} className="flex items-center gap-3 px-4 py-2.5">
          <I size={19} className="shrink-0 text-yai-orange" aria-hidden="true" />
          <span>
            <span className="block text-[14px] font-semibold text-yai-navy">{say(`s.${k}`)}</span>
            <span className="block text-[13px] leading-snug text-slate-600">{say(`s.${k}d`)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ───────── a message to the team's Telegram group ───────── */
export const TELEGRAM_URL = "https://t.me/yaikh1";
function PersonCard({ say, lang, lines }: BlockProps) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [attach, setAttach] = useState(true);
  const [sentTo, setSentTo] = useState("");
  const [form, setForm] = useState({ name: "", contact: "", message: "", website: "" });
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const talked = lines.some((l) => l.from === "user");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    // The route keeps 2000 characters: the message first, then the newest part of the chat.
    let message = form.message;
    if (attach && talked) {
      const room = 1950 - message.length;
      const chat = lines.map((l) => `${l.from === "user" ? "Visitor" : "Yai"}: ${l.text.replace(/\s+/g, " ")}`).join("\n");
      if (room > 80) message += `\n\nCHAT WITH YAI\n${chat.length > room ? "…" + chat.slice(-room) : chat}`;
    }
    try {
      const r = await fetch("/api/contact-chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, message, lang, page: window.location.pathname }),
      });
      const body = await r.json().catch(() => null);
      if (!r.ok || !body?.ok) throw new Error("not sent");
      setSentTo(form.contact.trim());
      setForm({ name: "", contact: "", message: "", website: "" });
      setState("sent");
    } catch {
      setState("error");
    }
  }

  const field = "w-full rounded-xl border border-yai-border bg-white px-3.5 py-2.5 text-[16px] text-yai-navy outline-none transition placeholder:text-slate-500 focus:border-yai-blue focus:ring-2 focus:ring-yai-blue/15 sm:text-[14px]";
  if (state === "sent")
    return (
      <div className={`${card} px-4 py-4`} role="status">
        <div className="flex items-center gap-2 text-[15px] font-semibold text-yai-navy">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white"><Check size={14} aria-hidden="true" /></span>{say("sentTitle")}
        </div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">{sentTo ? say("sentWith", sentTo) : say("sentNo")}</p>
        <button type="button" onClick={() => setState("idle")} className="mt-2 text-[13px] font-semibold text-yai-blue underline underline-offset-2">{say("again")}</button>
      </div>
    );
  return (
    <form onSubmit={submit} className={`${card} space-y-2.5 p-4`}>
      <input value={form.name} onChange={set("name")} placeholder={say("name")} aria-label={say("name")} minLength={2} maxLength={80} required autoComplete="name" className={field} />
      <input value={form.contact} onChange={set("contact")} placeholder={`${say("reach")} (${say("optional")})`} aria-label={say("reach")} maxLength={120} className={field} />
      <textarea value={form.message} onChange={set("message")} placeholder={say("message")} aria-label={say("message")} minLength={2} maxLength={1200} rows={3} required className={`${field} resize-none`} />
      {talked && (
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
          <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} className="h-4 w-4 accent-yai-orange" />{say("attach")}
        </label>
      )}
      {/* Honeypot: off-screen, never shown to a person. */}
      <input value={form.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
      {state === "error" && <p className="text-[13px] font-semibold text-red-600" role="alert">{say("failed")}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5">
        <button type="submit" disabled={state === "sending"} className="min-h-[42px] rounded-xl bg-yai-navy px-5 text-[14px] font-semibold text-white transition hover:bg-yai-blue disabled:opacity-60">{state === "sending" ? say("sending") : say("send")}</button>
        <a href={TELEGRAM_URL} {...out} className="inline-flex min-h-[42px] items-center gap-1 text-[13.5px] font-semibold text-yai-blue hover:underline">{say("telegram")}<ArrowUpRight size={14} aria-hidden="true" /></a>
      </div>
    </form>
  );
}
