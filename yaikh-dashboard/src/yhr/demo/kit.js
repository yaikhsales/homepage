/* HR demo: the pieces every card screen uses. */
import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MoveLeft, X, ArrowRight, ChevronDown, Search } from "lucide-react";
import { CARDS } from "./cards";
import { useHr, person, change, active, fmt } from "./store";
import "./hrDemo.css";

/* one toast for the whole demo: what happened, and the card where the story goes on */
let say = () => {};
export const toast = (text, next) => say({ text, next, k: Date.now() });
export function Toaster() {
  const [m, setM] = useState(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { setM(null); }, [pathname]); // a message belongs to the screen it was said on
  useEffect(() => { say = setM; return () => { say = () => {}; }; }, []);
  useEffect(() => { if (!m) return undefined; const t = setTimeout(() => setM(null), 9000); return () => clearTimeout(t); }, [m]);
  if (!m) return null;
  const c = CARDS[m.next];
  return (
    <div className="hrd-toast" role="status" style={{ "--c": "#35c97a" }}>
      <span>{m.text}</span>
      {c && <button type="button" className="hrd-btn sm main" onClick={() => { setM(null); navigate(c.to); }}>{c.title} <ArrowRight size={18} /></button>}
      <button type="button" aria-label="Close message" className="hrd-btn sm" onClick={() => setM(null)}><X size={18} /></button>
    </div>
  );
}

/* data-keep-back: the site hides in-page back buttons in favour of the top-bar arrow; Gamini asked for one on each card screen */
export function Screen({ id, sub, right, children }) {
  const navigate = useNavigate();
  const c = CARDS[id];
  const Icon = c.icon;
  return (
    <div className="hrd-screen">
      <div className="hrd-bar">
        <span data-keep-back="1"><button type="button" className="hrd-btn" onClick={() => navigate("/dashboard/yhr")}><MoveLeft size={20} /> Back</button></span>
        <div className="hrd-ico"><Icon size={27} strokeWidth={1.8} /></div>
        <div><h1>{c.title}</h1>{sub && <p>{sub}</p>}</div>
        <div className="hrd-sp" />
        {right}
      </div>
      {children}
    </div>
  );
}

const SKIN = ["#e8b48e", "#d99e76", "#f0c3a0", "#c98d67"];
const TOP = ["#5c9dff", "#2ed8b6", "#ff7fb2", "#ffbf3f", "#9b8cff", "#74dd5c"];
const hash = (s) => { let h = 5; for (let i = 0; i < String(s).length; i += 1) h = (h * 33 + String(s).charCodeAt(i)) % 9973; return h; };
/** A drawn face: always the same for the same name, never a photo of a real person. */
export function FaceArt({ name, sex }) {
  const h = hash(name);
  const skin = SKIN[h % 4], hair = h % 5 === 0 ? "#3a2a20" : "#17140f";
  return (
    <g>
      <path d={`M18 100 C18 74 34 68 50 68 S82 74 82 100Z`} fill={TOP[h % 6]} />
      {sex === "F" && <path d="M24 42 C22 14 78 14 76 42 L78 74 L22 74Z" fill={hair} />}
      <rect x="42" y="56" width="16" height="17" rx="7" fill={skin} />
      <ellipse cx="50" cy="43" rx="20" ry="24" fill={skin} />
      <path d={sex === "F" ? "M29 40 C30 16 70 16 71 40 C62 32 44 34 29 40Z" : "M29 38 C27 14 73 14 71 38 C66 26 36 26 29 38Z"} fill={hair} />
      <circle cx="42" cy="44" r="2.3" fill="#1b1b1b" /><circle cx="58" cy="44" r="2.3" fill="#1b1b1b" />
      <path d="M43 55 Q50 60 57 55" stroke="#8d4a3a" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
}
export const Face = ({ name, sex, size = 44 }) => <svg className="hrd-face" width={size} height={size} viewBox="0 0 100 100" style={{ background: "#26365f" }} aria-hidden="true"><FaceArt name={name} sex={sex} /></svg>;
export const Who = ({ p, sub, size }) => <div className="hrd-who"><Face name={p.name} sex={p.sex} size={size} /><div><b>{p.name}</b><small>{sub || `${p.pos}${p.line ? ` · ${p.line}` : ""}`}</small></div></div>;

const TONE = { Pending: "wait", "In review": "wait", Approved: "good", Rejected: "bad", Present: "good", Late: "wait", Absent: "bad", "Missing scan": "bad", "On leave": "info", "Not yet": "wait", "Day off": "info", Signed: "good", "To sign": "wait", Active: "good", Leaving: "wait", Left: "bad", Issued: "good", "To print": "wait", Draft: "info", Calculated: "wait", Applied: "info", "Profile ready": "wait", Passed: "good", Hired: "good", "Not passed": "bad", "Talent pool": "info", Done: "good", "Not started": "info", "Mark who came": "wait", "Sent back": "wait", "Ends soon": "wait", Ended: "bad" };
export const Chip = ({ children, tone }) => <span className={`hrd-chip ${tone || TONE[children] || "info"}`}>{children}</span>;
export const Kpi = ({ n, label }) => <div className="hrd-kpi"><b>{n}</b><span>{label}</span></div>;
export const Field = ({ label, wide, children }) => <label className={`f${wide ? " wide" : ""}`}><span>{label}</span>{children}</label>;
export const Empty = ({ children }) => <p className="hrd-dim" style={{ margin: "10px 0" }}>{children}</p>;

export function Modal({ title, onClose, children, wide }) {
  const box = useRef(null);
  useEffect(() => { const f = (e) => { const all = document.querySelectorAll(".hrd-modal"); if (e.key === "Escape" && all[all.length - 1] === box.current) onClose(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onClose]);
  return (
    <div className="hrd-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} className="hrd-modal" role="dialog" aria-label={title} style={wide ? { width: "min(980px,100%)" } : undefined}><h2>{title}</h2>{children}</div>
    </div>
  );
}

const hit = (text, q) => q.toLowerCase().split(/\s+/).every((w) => text.toLowerCase().includes(w));
const textOf = (p) => `${p.name} ${p.kh || ""} ${p.id} ${p.dept || ""} ${p.line || ""} ${p.pos || ""}`;
/** What the search box of a list looks through: the person of the row, wherever the row keeps the id. */
export const byPerson = (s) => (r) => { const p = person(s, r.emp || r.id); return textOf(p.pos ? p : r); };
/** Rows: [head, cell(row), number?]. A long list shows its first rows, "Show more" adds; `find(row)` gives it a search box. */
export function Table({ cols, rows: list, onPick, picked, empty = "Nothing here.", find, limit = 40 }) {
  const [q, setQ] = useState("");
  const [n, setN] = useState(limit);
  if (!list.length) return <Empty>{empty}</Empty>;
  const found = find && q.trim() ? list.filter((r) => hit(find(r), q.trim())) : list;
  const rows = found.slice(0, n);
  return (
    <>
    {find && list.length > 12 && <div className="hrd-find"><Search size={18} aria-hidden="true" /><input placeholder="Search a name" aria-label="Search a name" value={q} onChange={(e) => { setQ(e.target.value); setN(limit); }} /><span className="hrd-dim">{found.length}</span></div>}
    {!rows.length && <Empty>No one with this name.</Empty>}
    {rows.length > 0 && <div className="hrd-scroll"><table>
      <thead><tr>{cols.map((c, i) => <th key={i} className={c[2] ? "hrd-num" : ""}>{c[0]}</th>)}</tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.id} className={`${onPick ? "pick" : ""}${picked === r.id ? " on" : ""}`} onClick={onPick ? () => onPick(r.id) : undefined}>
          {cols.map((c, i) => <td key={i} className={c[2] ? "hrd-num" : ""}>{c[1](r)}</td>)}
        </tr>
      ))}</tbody>
    </table></div>}
    {found.length > n && <div className="hrd-row" style={{ justifyContent: "center", marginTop: 12 }}><button type="button" className="hrd-btn sm" onClick={() => setN(n + 100)}>Show more <span className="hrd-dim">{n} / {found.length}</span></button></div>}
    </>
  );
}

/** One person out of 370: a button with the person on it, and a list to search in. */
export function PickPerson({ title, list, value, onPick, label, wide }) {
  const s = useHr();
  const [q, setQ] = useState(null);
  const p = value && person(s, value);
  const found = q === null ? [] : list.filter((x) => !q.trim() || hit(textOf(x), q.trim()));
  return (
    <>
      <button type="button" className={`hrd-btn hrd-pick${wide ? " wide" : ""}`} aria-label={title} aria-haspopup="dialog" onClick={() => setQ("")}>{p ? <span>{p.name} <small>{p.pos}</small></span> : <span>{label}</span>}<ChevronDown size={18} /></button>
      {q !== null && (
        <Modal title={title} onClose={() => setQ(null)}>
          <div className="hrd-find"><Search size={18} aria-hidden="true" /><input autoFocus placeholder="Name, ID, department or position" aria-label="Search a name" value={q} onChange={(e) => setQ(e.target.value)} /><span className="hrd-dim">{found.length}</span></div>
          {!found.length && <Empty>No one with this name.</Empty>}
          <div className="hrd-people">{found.slice(0, 40).map((x) => <button key={x.id} type="button" aria-pressed={x.id === value} onClick={() => { setQ(null); onPick(x.id); }}><Who p={x} /><span className="hrd-dim">{x.id}<br />{x.dept}</span></button>)}</div>
          <div className="hrd-row end" style={{ marginTop: 14 }}><button type="button" className="hrd-btn" onClick={() => setQ(null)}>Cancel</button></div>
        </Modal>
      )}
    </>
  );
}

/** How sure the camera is, always the same for one person. */
export const matchOf = (id) => 94 + (id.charCodeAt(id.length - 1) % 5);

/** The employee whose screens we show: one choice for all of "Employee services". */
export function MePicker() {
  const s = useHr();
  return (
    <div className="hrd-row"><span className="hrd-dim">Signed in as</span>
      <PickPerson title="Signed in as" list={active(s)} value={s.me} onPick={(id) => change((d) => { d.me = id; })} />
    </div>
  );
}
export const useMe = () => { const s = useHr(); return [s, person(s, s.me)]; };
export const AsHr = ({ who }) => <div className="hrd-row"><span className="hrd-dim">HR:</span><b>{who || "Phan Vanna"}</b></div>;

/** Approve / Reject; reject asks for the reason the employee will read. */
export function Decide({ onYes, onNo, disabled, why }) {
  const [no, setNo] = useState(false);
  const [note, setNote] = useState("");
  return (
    <>
      <div className="hrd-row end" style={{ flexWrap: "nowrap" }}>
        <button type="button" className="hrd-btn sm ok" disabled={disabled} title={disabled ? why : undefined} onClick={onYes}>Approve</button>
        <button type="button" className="hrd-btn sm no" onClick={() => setNo(true)}>Reject</button>
      </div>
      {no && (
        <Modal title="Reject this request" onClose={() => setNo(false)}>
          <Field label="Reason (the employee reads this)"><textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <div className="hrd-row end" style={{ marginTop: 14 }}>
            <button type="button" className="hrd-btn" onClick={() => setNo(false)}>Cancel</button>
            <button type="button" className="hrd-btn no" disabled={!note.trim()} onClick={() => { setNo(false); onNo(note.trim()); }}>Reject request</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export const Bars = ({ rows, unit = "" }) => {
  const top = Math.max(1, ...rows.map((r) => r[1]));
  return <div className="hrd-bars">{rows.map(([k, n, label]) => <div key={k}><span>{k}</span><i style={{ width: `${(n / top) * 100}%` }} /><b>{label || `${n}${unit}`}</b></div>)}</div>;
};

/** A drawn CCTV picture: people walking through a gate, with the AI box around the one it recognised. */
export function CamArt({ title, time, date, who, match }) {
  return (
    <svg viewBox="0 0 480 270" role="img" aria-label={`${title} ${date} ${time}`}>
      <rect width="480" height="270" fill="#1a2545" /><path d="M0 190 L480 172 V270 H0Z" fill="#2a375e" />
      <rect x="28" y="36" width="116" height="150" fill="#223058" /><rect x="336" y="28" width="120" height="150" fill="#223058" />
      <path d="M150 188 V44 H330 V180" fill="none" stroke="#4b5c92" strokeWidth="9" />
      {who && (
        <g>
          <svg x="176" y="66" width="128" height="128" viewBox="0 0 100 100"><FaceArt name={who.name} sex={who.sex} /></svg>
          <rect x="172" y="62" width="136" height="136" fill="none" stroke="#2ed8b6" strokeWidth="4" rx="6" />
          <rect x="172" y="200" width="250" height="46" rx="6" fill="#2ed8b6" /><text x="182" y="220" fontSize="17" fontWeight="700" fill="#07231d">{who.name}</text><text x="182" y="239" fontSize="15" fill="#07231d">{who.id} · match {match}%</text>
        </g>
      )}
      {!who && [70, 230, 380].map((x, i) => <g key={x} opacity=".75"><circle cx={x} cy={118 + i * 9} r="15" fill="#6b7cae" /><rect x={x - 20} y={136 + i * 9} width="40" height="62" rx="15" fill="#54659a" /></g>)}
      <rect x="10" y="9" width={title.length * 9 + 20} height="27" rx="5" fill="#000a" /><text x="19" y="28" fontSize="16" fill="#fff">{title}</text>
      <text x="470" y="28" fontSize="16" fill="#fff" textAnchor="end">{date} {time}</text><circle cx="466" cy="252" r="6" fill="#ff4d5a" />
    </svg>
  );
}
export { fmt };
