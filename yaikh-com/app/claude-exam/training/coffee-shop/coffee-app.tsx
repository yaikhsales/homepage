"use client";

/* The small apps "AI" makes in the practice, and the code of each. All of them are prepared by us.
 * "short", "toomuch" and "guess" come from bad prompts; "mistake" is Sokha's app with one wrong price in the total, on
 * purpose. "khqr" only writes down how a customer paid: no payment and no bank. */
import { useState } from "react";
import type { Pair } from "@/lib/exam-training";
import { Screens } from "../screens";
import type { Words } from "../shared";
import { COFFEE, type Kind } from "./content";
import type { Sale } from "./stages";
import { UI } from "./words";

export const DRINKS: Pair[] = [["Iced coffee", "កាហ្វេទឹកកក"], ["Iced milk coffee", "កាហ្វេទឹកដោះគោទឹកកក"], ["Green tea", "តែបៃតង"], ["Passion soda", "សូដាផាសិន"]];
const PRICES = [4000, 5000, 4000, 5000], WRONG_PRICES = [4000, 4000, 4000, 5000];
const GUESS = [["Latte", "$2.50"], ["Cappuccino", "$2.75"], ["Mocha", "$3.00"], ["Croissant", "$1.80"]];
const MUCH: Pair[] = [["Sales", "ការលក់"], ["Salaries", "ប្រាក់ខែ"], ["Delivery", "ការដឹកជញ្ជូន"], ["Loans", "កម្ចី"], ["Games", "ហ្គេម"]];

type Count = { n: number[]; setN: (v: number[]) => void };
function Short({ n, setN, wide }: Count & { wide?: boolean }) {
  return (
    <div lang="en" className="min-h-[inherit] bg-white p-5 text-[17px] leading-normal text-[#3b2a1d]">
      <p className="text-center font-serif text-[26px] font-semibold">My Coffee Shop</p>
      <p className="mb-4 text-center text-[15px]">Welcome! Choose your drink.</p>
      <ul className={wide ? "grid grid-cols-2 gap-2" : "space-y-2"}>{GUESS.map(([name, p], i) => (
        <li key={name}><button type="button" onClick={() => setN(n.map((x, j) => (j === i ? x + 1 : x)))} className="flex min-h-[48px] w-full items-center justify-between rounded-lg bg-[#F3E9DF] px-4 hover:bg-[#EADBCB]"><span>{name}{n[i] > 0 && ` × ${n[i]}`}</span><b>{p}</b></button></li>
      ))}</ul>
    </div>
  );
}

function TooMuch({ t, tab, setTab, wide }: { t: Words; tab: number; setTab: (i: number) => void; wide?: boolean }) {
  return (
    <div className="min-h-[inherit] bg-white p-3 text-[13px] leading-snug">
      <div className="flex flex-wrap gap-1">{MUCH.map((m, i) => <button key={m[0]} type="button" aria-pressed={tab === i} onClick={() => setTab(i)} className={`min-h-[30px] rounded px-2 ${tab === i ? "bg-[#6B21A8] text-white" : "bg-[#F3E8FF]"}`}>{t.of(m)}</button>)}</div>
      <p className="mt-2 rounded bg-[#FDE68A] px-2 py-1 font-bold">{t.of(MUCH[tab])}</p>
      <div className={`mt-2 grid gap-1 ${wide ? "grid-cols-6" : "grid-cols-4"}`}>{Array.from({ length: 24 }, (_, i) => <span key={i} className={`rounded border border-slate-200 px-1 py-1.5 text-center text-slate-500 ${(i + tab) % 5 === 0 ? "bg-[#DBEAFE]" : (i + tab) % 7 === 0 ? "bg-[#FCE7F3]" : ""}`}>{t.of(MUCH[(i + tab) % 5]).slice(0, t.km ? 7 : 6)}… {t.num(0)}</span>)}</div>
      <div className={`mt-2 grid gap-1 ${wide ? "grid-cols-6" : "grid-cols-3"}`}>{["#7C3AED", "#DB2777", "#EA580C", "#16A34A", "#0284C7", "#CA8A04"].map((c, i) => <span key={c} style={{ background: c }} className="rounded px-1 py-1.5 text-center text-white">{t.of(MUCH[(i + tab + 1) % 5])}</span>)}</div>
    </div>
  );
}

const Guess = ({ t, wide }: { t: Words; wide?: boolean }) => (
  <div className={`min-h-[inherit] bg-[#FFF7ED] p-6 text-center text-[#14264D] ${wide ? "flex items-center justify-center gap-8 [&>svg]:mx-0" : ""}`}>
    <svg viewBox="0 0 120 100" className="mx-auto h-[130px]" aria-hidden="true"><path d="M25 40h60v22a26 26 0 0 1-26 26h-8a26 26 0 0 1-26-26z" fill="#C2703D" /><path d="M85 46h8a11 11 0 0 1 0 22h-9" fill="none" stroke="#C2703D" strokeWidth="6" /><path d="M42 30c-5-8 5-10 0-20M56 30c-5-8 5-10 0-20M70 30c-5-8 5-10 0-20" fill="none" stroke="#D6A98A" strokeWidth="4" strokeLinecap="round" /></svg>
    <div><p className="mt-3 text-[24px] font-bold leading-snug text-[#7C3F1D]">{t.of(["Hello, Sokha!", "សួស្តី សុខា!"])}</p>
    <p className="mt-1 text-[17px]">{t.of(["Have a nice day.", "សូមឱ្យមានថ្ងៃល្អ។"])}</p></div>
  </div>
);

/** On both screens; a drink that is sold on one is counted on the other too. */
export function CoffeeApp(p: { kind: Kind; t: Words; sold: Sale[]; onSold: (s: Sale[]) => void }) {
  const [n, setN] = useState([0, 0, 0, 0]), [tab, setTab] = useState(0);
  const on = (wide: boolean) => (p.kind === "short" ? <Short {...{ n, setN, wide }} /> : p.kind === "toomuch" ? <TooMuch {...{ t: p.t, tab, setTab, wide }} /> : p.kind === "guess" ? <Guess t={p.t} wide={wide} /> : <Till {...p} wide={wide} />);
  return <Screens t={p.t} computer={on(true)} phone={on(false)} />;
}

function Till({ kind, t, sold, onSold, wide }: { kind: Kind; t: Words; sold: Sale[]; onSold: (s: Sale[]) => void; wide: boolean }) {
  const [asked, setAsked] = useState<number>();
  const W = COFFEE.words, khqr = kind === "khqr", counted = kind === "mistake" ? WRONG_PRICES : PRICES;
  const cups = DRINKS.map((_, i) => sold.filter((s) => s.drink === i).length), most = Math.max(...cups);
  const money = (by?: Sale["by"]) => sold.filter((s) => !by || s.by === by).reduce((n, s) => n + counted[s.drink], 0);
  const add = (s: Sale) => { if (sold.length < 60) onSold([...sold, s]); setAsked(undefined); };
  const riel = (n: number) => `${t.num(n.toLocaleString("en-US"))} ${t.km ? "រៀល" : "riel"}`;
  // The prompt asks for Khmer words. A student who learns in English sees both.
  const both = (p: Pair) => <><span lang="km" className="block leading-[1.7]">{p[1]}</span>{!t.km && p[0] !== p[1] && <span lang="en" className="block text-[14px] font-normal leading-tight">{p[0]}</span>}</>;
  const line = (name: Pair, n: number, big?: boolean, fresh?: boolean) => <div data-changed={fresh || undefined} className={`flex items-center justify-between gap-x-3 rounded-lg py-1 ${wide ? "flex-wrap" : ""}`}><dt className="text-[16px] font-semibold">{both(name)}</dt><dd role={big ? "status" : undefined} className={`ml-auto whitespace-nowrap text-right font-bold ${big ? "text-[24px]" : "text-[19px]"}`}>{riel(n)}</dd></div>;
  return (
    <div className={`relative min-h-[inherit] bg-white p-4 leading-normal text-yai-navy ${wide ? "grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start gap-4" : ""}`}>
      <div className="grid grid-cols-2 gap-2.5">{DRINKS.map((n, i) => (
        <button key={n[0]} type="button" data-drink={i} onClick={() => (khqr ? setAsked(i) : add({ drink: i }))} className="flex min-h-[112px] flex-col items-center justify-between rounded-xl bg-[#E8F5FC] p-2.5 text-center text-[16px] font-bold hover:bg-[#D3ECFA] active:bg-[#BFE3F7]">
          <span>{both(n)}</span><span className="text-[15px] font-semibold text-[#0B5C96]">{riel(PRICES[i])}</span>
          <span aria-label={t.of(W.cups)} className="mt-1 min-w-[44px] rounded-full bg-yai-navy px-3 py-0.5 text-[18px] text-white">{t.num(cups[i])}</span>
        </button>
      ))}</div>
      <dl className={`rounded-xl bg-[#FFF1E6] px-4 py-2 ${wide ? "" : "mt-3"}`}>
        {khqr && <>{line(W.cash, money("cash"), false, true)}{line(["KHQR", "KHQR"], money("khqr"), false, true)}</>}
        {line(W.total, money(), true, kind === "fixed")}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 border-t border-[#F3D3B8] py-1.5"><dt className="text-[16px] font-semibold">{both(W.best)}</dt><dd className="ml-auto text-right text-[17px] font-bold">{most ? both(DRINKS[cups.indexOf(most)]) : "–"}</dd></div>
      </dl>
      {asked !== undefined && <div role="dialog" aria-label={t.of(UI.pay)} className="absolute inset-0 grid place-items-center bg-[#0A1F47]/60 p-5"><div className="w-full max-w-[340px] rounded-2xl bg-white p-5 text-center">
        <p className="text-[17px] font-semibold">{both(DRINKS[asked])}</p><p className="mt-2 text-[21px] font-bold">{both(UI.pay)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">{(["cash", "khqr"] as const).map((by) => <button key={by} type="button" data-by={by} autoFocus={by === "cash"} onClick={() => add({ drink: asked, by })} className="min-h-[60px] rounded-xl bg-[#C24E00] px-2 text-[18px] font-bold text-white hover:bg-[#A84300]">{both(by === "cash" ? W.cash : ["KHQR", "KHQR"])}</button>)}</div>
      </div></div>}
    </div>
  );
}

/** The whole file of the app after each change: "+" is new, "-" is removed. "mistake", "fixed" and "khqr" are real: without the
 * "-" lines the file runs in a browser and does what the app above does (scratch test, 2026-12-31). */
const DRINK_LINES = ["// The drinks and their prices", "const drinks = [", '  { name: "កាហ្វេទឹកកក", price: 4000 },', '  { name: "កាហ្វេទឹកដោះគោទឹកកក", price: 5000 },', '  { name: "តែបៃតង", price: 4000 },', '  { name: "សូដាផាសិន", price: 5000 },', "];", "const cups = [0, 0, 0, 0];"];
const BEST_LINES = ["// Find the drink that sells best", "function best() {", "  const most = Math.max(...cups);", '  return most ? drinks[cups.indexOf(most)].name : "–";', "}"];
const SHOW_LINES = ["// Show everything on the screen", "function put(id, text) {", '  document.getElementById(id).innerHTML = text;', "}", "function show() {", '  put("drinks", drinks.map((d, i) =>', "    `<button onclick=\"sell(${i})\">${d.name}<br>", "      ${d.price} រៀល<br>${cups[i]}</button>`", '  ).join(""));', '  put("total", total() + " រៀល");', '  put("best", best());'];
const all = (mark: string, lines: string[]) => lines.map((l) => `${mark} ${l}`);
const file = (kind: "mistake" | "fixed" | "khqr") => {
  const k = kind === "khqr", m = kind === "mistake" ? "+" : " ", same = (l: string[]) => all(m, l), added = (l: string[]) => (k ? all("+", l) : []);
  return [
    ...same(['<div id="drinks"></div>']),
    ...added(['<p>សាច់ប្រាក់ <b id="cash"></b></p>', '<p>KHQR <b id="khqr"></b></p>']),
    ...same(['<p>សរុបថ្ងៃនេះ <b id="total"></b></p>', '<p>លក់ដាច់ជាងគេ <b id="best"></b></p>']),
    ...added(['<dialog id="pay">', "  <p>សាច់ប្រាក់ ឬ KHQR?</p>", "  <button onclick=\"paid('cash')\">សាច់ប្រាក់</button>", "  <button onclick=\"paid('khqr')\">KHQR</button>", "</dialog>"]),
    ...same(["", "<script>", ...DRINK_LINES]), ...added(["const money = { cash: 0, khqr: 0 };", "let asked = 0;"]),
    ...same(["", "// A drink is pressed", "function sell(i) {"]),
    ...(k ? [...all("-", ["  cups[i] = cups[i] + 1;", "  show();"]), ...all("+", ["  asked = i;", '  document.getElementById("pay").showModal();'])] : same(["  cups[i] = cups[i] + 1;", "  show();"])), ...same(["}"]),
    ...added(["", "// The customer paid: cash or KHQR", "function paid(by) {", "  cups[asked] = cups[asked] + 1;", "  money[by] = money[by] + drinks[asked].price;", '  document.getElementById("pay").close();', "  show();", "}"]),
    ...same(["", "// Add up the money", "function total() {", "  return cups[0] * 4000"]),
    ...(kind === "mistake" ? ["+     + cups[1] * 4000"] : kind === "fixed" ? ["-     + cups[1] * 4000", "+     + cups[1] * 5000"] : ["      + cups[1] * 5000"]),
    ...same(["    + cups[2] * 4000", "    + cups[3] * 5000;", "}", "", ...BEST_LINES, "", ...SHOW_LINES]),
    ...added(['  put("cash", money.cash + " រៀល");', '  put("khqr", money.khqr + " រៀល");']), ...same(["}", "show();", "</script>"]),
  ];
};
export const CODE: Record<Kind, string[]> = {
  short: all("+", ["<h1>My Coffee Shop</h1>", "<p>Welcome! Choose your drink.</p>", ...GUESS.map(([n, p]) => `<button onclick="add(this)">${n} ${p}</button>`), "", "<script>", "function add(button) {", '  button.append(" +1");', "}", "</script>"]),
  toomuch: all("+", ["<nav>", ...MUCH.map((m) => `  <button>${m[0]}</button>`), "</nav>", "<h1>Sales</h1>", "<table>", "  <!-- 24 numbers -->", "</table>", ...MUCH.map((m) => `<button class="big">${m[0]}</button>`), '<button class="big">Sales</button>']),
  guess: all("+", ['<img src="coffee-cup.svg">', "<h1>សួស្តី សុខា!</h1>", "<p>សូមឱ្យមានថ្ងៃល្អ។</p>"]),
  mistake: file("mistake"), fixed: file("fixed"), khqr: file("khqr"),
};
/** The three changes of step 5, in the order of the text. */
export const KHQR_CHANGES = [['+ <dialog id="pay">', "+   <p>សាច់ប្រាក់ ឬ KHQR?</p>", "+ …"], ['-   { name: "តែបៃតង", price: 4000 },', '+   { name: "តែបៃតង", price: 4500 },'], ['+ <p>សាច់ប្រាក់ <b id="cash"></b></p>', '+ <p>KHQR <b id="khqr"></b></p>']];
export const Lines = ({ of }: { of: string[] }) => (
  <pre tabIndex={0} lang="en" className="overflow-x-auto rounded-xl border border-[#D7E1EA] bg-white py-2 text-[13px] leading-[1.75]"><code>{of.map((l, i) => (
    <span key={i} data-new-line={/[+-]/.test(l[0]) || undefined} className={`block w-max min-w-full px-3 ${l[0] === "+" ? "bg-[#E3F5E8] text-[#14532D]" : l[0] === "-" ? "bg-[#FDE8E8] text-[#8B1A1A]" : "text-slate-600"}`}>{l}</span>
  ))}</code></pre>
);
