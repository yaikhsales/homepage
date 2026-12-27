"use client";

/* What comes with an answer. The facts are written as text (blockText), like any other answer; under the text only what
 * a visitor can use: apps to open, the price table, the demo, and the message to the team.
 * Facts come from lib/yai-catalog.ts, words from ./copy.ts. */
import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { AGENTS, PLANS, agentById, appHref, tr, type Block } from "@/lib/yai-catalog";
import type { Say } from "./copy";

export type ChatLine = { from: "user" | "yai"; text: string };
type Props = { say: Say; lang: string; /** inside the demo: its pages open in place */ embed?: boolean; lines: ChatLine[] };

const card = "rounded-2xl border border-yai-border bg-white";
const out = { target: "_blank", rel: "noopener noreferrer" } as const;
const chip = "inline-flex min-h-[34px] items-center gap-1 rounded-full border border-yai-border bg-white px-3 py-1 text-[13px] font-medium transition";
const PARTNERS: Array<[string, string]> = [["claude", "Claude Partner Network (Anthropic)"], ["esg", "ESG Sustainable Solutions"], ["gk", "GK SMART"], ["es", "ES Packing"]];

/** What the answer is about, for "Looking at …". */
export function blockName(b: Block, say: Say, lang: string): string {
  if (b.type === "agent") return tr(agentById(b.id)?.name ?? ["Yai"], lang);
  return say(b.type === "apps" ? "d4" : `m.${b.type}`);
}

/** The full answer in words, in the visitor's language. */
export function blockText(b: Block, say: Say, lang: string): string {
  const list = (rows: string[][]) => rows.map(([h, d]) => `- **${h}**: ${d}`).join("\n");
  switch (b.type) {
    case "products": return `${say("a.products")}\n${list([1, 2, 3].map((n) => [say(`l${n}`), say(`l${n}d`)]))}\n${say("end.products")}`;
    case "agents": return `${say("a.agents")}\n${list((["office", "factory", "boss"] as const).map((g) => [say(`g.${g}`), AGENTS.filter((a) => a.group === g).map((a) => tr(a.name, lang)).join(", ")]))}\n${say("end.agents")}`;
    case "agent": {
      const a = agentById(b.id);
      return a ? `${say("a.agent", `**${tr(a.name, lang)}**`)}\n${tr(a.does, lang).split("|").map((d) => `- ${d}`).join("\n")}\n${say("end.agent")}` : "";
    }
    case "prices": return `${say("a.prices")} ${b.plan ? "" : say("end.prices")}`.trim();
    case "partners": return `${say("a.partners")}\n${list(PARTNERS.map(([id, name]) => [name, say(`p.${id}`)]))}\n${say("end.partners")}`;
    case "demo": return `${say("a.demo")}\n${list(["d1", "d2", "d3", "d4"].map((k) => [say(k), say(`${k}d`)]))}\n${say("end.demo")}`;
    case "apps": return `${say("a.apps")}\n${list(["pc", "tv", "phone", "pad", "iot"].map((k) => [say(`s.${k}`), say(`s.${k}d`)]))}\n${say("end.apps")}`;
    case "person": return say("a.person");
  }
}

export function BlockView({ block, ...p }: Props & { block: Block }) {
  const { say, lang, embed } = p;
  const go = embed ? { target: "_top" } : out;
  switch (block.type) {
    case "agent": {
      const apps = (agentById(block.id)?.apps ?? []).filter(([, path]) => path);
      return apps.length ? (
        <div>
          <div className="mb-1.5 text-[13px] text-slate-500">{say("apps")}</div>
          <div className="flex flex-wrap gap-1.5">
            {apps.map(([name, path]) => <a key={name} href={appHref(path)} {...go} className={`${chip} text-yai-blue hover:border-yai-blue`}>{name}<ArrowUpRight size={13} aria-hidden="true" /></a>)}
          </div>
        </div>
      ) : null;
    }
    case "prices": return <Prices {...p} plan={block.plan} />;
    case "demo":
      return (
        <div className="flex flex-wrap gap-2">
          <a href="/experience?cover=0" {...go} className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-yai-orange px-4 text-[14px] font-semibold text-white transition hover:bg-yai-orange-dark">{say("d2")}<ArrowUpRight size={15} aria-hidden="true" /></a>
          <a href="/experience?cover=1" {...go} className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-yai-border bg-white px-4 text-[14px] font-semibold text-yai-navy transition hover:border-yai-navy">{say("d1")}<ArrowUpRight size={15} aria-hidden="true" /></a>
        </div>
      );
    case "person": return <PersonCard {...p} note={block.note} />;
    default: return null;
  }
}

function Prices({ say, plan }: Props & { plan?: string }) {
  return (
    <table className="w-full border-collapse text-left text-[14px] text-slate-800">
      <tbody>
        {PLANS.map((p) => (
          <tr key={p.id} className={`border-b border-yai-border ${p.id === plan ? "bg-yai-cream" : ""}`}>
            <th scope="row" className="py-2.5 pl-2 pr-3 font-semibold">{p.name}{p.id === plan && <span className="ml-2 whitespace-nowrap text-[12px] font-semibold text-yai-orange-dark">{say("fits")}</span>}</th>
            <td className="py-2.5 pr-3 text-slate-600">{say("users", p.users)}</td>
            <td className="whitespace-nowrap py-2.5 pr-2 text-right"><span className="font-semibold tabular-nums">${p.usd.toLocaleString("en-US")}</span> <span className="text-[12.5px] text-slate-500">{say(p.once ? "once" : "year")}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ───────── a message to the team's Telegram group ───────── */
export const TELEGRAM_URL = "https://t.me/yaikh1";
function PersonCard({ say, lang, lines, note = "" }: Props & { note?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [attach, setAttach] = useState(true);
  const [sentTo, setSentTo] = useState("");
  const [form, setForm] = useState({ name: "", contact: "", message: note, website: "" });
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
