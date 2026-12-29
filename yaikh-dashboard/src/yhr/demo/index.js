/* HR demo home and its card screens (Gamini 2026-12-28).
 *   /dashboard/yhr         the main page: every function on one screen, no tabs
 *   /dashboard/yhr/<card>  the short screen of one card
 * A card opens the older full page of its function, or that short screen when "Quick demo" is chosen (full.js). */
import React, { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { COLUMNS, CARDS } from "./cards";
import { useHr, pending, resetDemo } from "./store";
import { Modal, Toaster, toast } from "./kit";
import { readMode, keepMode, waitingHere, useFullCounts } from "./full";
import { EMPLOYEE } from "./employee";
import { FLOW } from "./hr-flows";
import { PAY } from "./hr-pay";
import { SETUP } from "./hr-setup";

const SCREENS = { ...EMPLOYEE, ...FLOW, ...PAY, ...SETUP };

function Home() {
  const navigate = useNavigate();
  const s = useHr();
  const [mode, setMode] = useState(readMode);
  const full = mode === "full";
  const here = waitingHere(s), counts = useFullCounts(full), store = pending(s);
  const isFull = (c) => full && c.full && !here[c.id];
  const waiting = (c) => (isFull(c) ? counts[c.id] : store[c.id]);
  const [ask, setAsk] = useState(false);
  return (
    <div className="hrd-home">
      <div className="hrd-top">
        <h1>YHR</h1><small>{s.settings.company} · sample data</small>
        <div className="hrd-sp" />
        <div className="hrd-mode" role="group">
          {[["full", "Full pages"], ["quick", "Quick demo"]].map(([k, t]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => { keepMode(k); setMode(k); }}>{t}</button>)}
        </div>
        <button type="button" className="hrd-btn sm" onClick={() => setAsk(true)}><RotateCcw size={18} /> Reset demo</button>
      </div>
      <div className="hrd-grid">
        <div className="hrd-side" style={{ gridColumn: 1, gridRow: 1 }}>User (Employee)</div>
        <div className="hrd-rule" aria-hidden="true" style={{ gridColumn: 1, gridRow: "1 / -1" }} />
        {COLUMNS.map((col, x) => (
          <React.Fragment key={col.id}>
            {x === 1 && <div className="hrd-side" style={{ gridColumn: "2 / -1", gridRow: 1 }}>Admin (HR)</div>}
            <div className="hrd-head" style={{ gridColumn: x + 1, gridRow: 2, "--c": col.color }}>{col.title}</div>
            {col.cards.map((c, y) => {
              const Icon = c.icon;
              const n = waiting(c);
              return (
                <button key={c.id} type="button" className="hrd-card" onClick={() => navigate(isFull(c) ? c.full : c.to)} style={{ gridColumn: x + 1, gridRow: y + 3, "--c": c.color }}>
                  <Icon strokeWidth={1.7} aria-hidden="true" /><span className="t">{c.title}</span>
                  {n > 0 && <span className="hrd-n" title="Waiting for HR">{n}</span>}
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      {ask && (
        <Modal title="Reset the demo?" onClose={() => setAsk(false)}>
          <p style={{ marginTop: 0 }}>All requests, approvals and new employees made in this browser go away, and the sample data comes back.</p>
          <p>This is for the Quick demo screens. The full pages keep their records.</p>
          <div className="hrd-row end">
            <button type="button" className="hrd-btn" onClick={() => setAsk(false)}>Cancel</button>
            <button type="button" className="hrd-btn main" onClick={() => { resetDemo(); setAsk(false); toast("The demo is back to the start."); }}>Reset demo</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function YhrDemo() {
  const { card } = useParams();
  const c = card && CARDS[card];
  if (card && (!c || !SCREENS[card])) return <Navigate to={c ? c.to : "/dashboard/yhr"} replace />;
  const View = c ? SCREENS[card] : Home;
  return <div className="hrd" style={c ? { "--c": c.color } : undefined}><View key={card || "home"} /><Toaster /></div>;
}
