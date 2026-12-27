import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Droplets, Wifi, Thermometer, FlaskConical, Trash2, QrCode, Radio } from 'lucide-react';
import { mockRecords, summary, grouped, defectGroups, percent, PAGES } from '../yqms/monitoring/model.mjs';
import { DeviceFlag, DEVICE_FLAGS, useDeviceLang } from './deviceLang';
import './DeviceDashboards.css';
import { DASHBOARD_DATA } from '../data/module';

/* The screens that run by themselves on the home page (Gamini 2026-12-27): three towers — a computer (laptop, Mac or
   desktop) flipping through the Quality, WIP, Agent cluster and AiOT dashboards; phone and pad; and the AiOT field
   devices sending through a LoRaWAN / MQTT gateway to Yai.
   • Quality: every figure is the YQMS Quality Monitoring screen's own (same records, same sums).
   • WIP, agents, AiOT: simulated in this browser. No call to the server, so a visitor costs the M4 nothing.
   • Everything stands still while the block is off screen or the tab is hidden. */
const PUB = process.env.PUBLIC_URL || '';
const LOGO = `${PUB}/assets/modules-image/top-bot.png`;

/** true while the element is on screen and the tab is in front */
export function useOnScreen(ref) {
  const [seen, setSeen] = useState(false), [front, setFront] = useState(!document.hidden);
  useEffect(() => {
    const vis = () => setFront(!document.hidden);
    document.addEventListener('visibilitychange', vis);
    if (typeof IntersectionObserver === 'undefined' || !ref.current) { setSeen(true); return () => document.removeEventListener('visibilitychange', vis); }
    const io = new IntersectionObserver(es => setSeen(es[es.length - 1].isIntersecting), { threshold: 0.05 });
    io.observe(ref.current);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [ref]);
  return seen && front;
}

/** A number whose changed digits flip over, like an airport board. */
export function Flip({ value }) {
  const s = String(value);
  return <span className="dd-flip" role="img" aria-label={s}>{[...s].map((c, i) => <span key={s.length - i} className="dd-slot" aria-hidden="true"><span key={c} className="dd-char">{c}</span></span>)}</span>;
}

function Flags({ lang, setLang }) {
  return <div className="tv-flags" role="group" aria-label="Language">{DEVICE_FLAGS.map(f => <button key={f.code} type="button" title={f.title} aria-label={f.title} aria-pressed={lang === f.code} onClick={() => setLang(f.code)}><DeviceFlag code={f.code} /></button>)}</div>;
}

/* ───────── AiOT readings (Gamini 2026-12-27: electric, temperature & humidity, water, wastewater, waste pad, chemical QR) ───────── */
const SENDERS = ['energy', 'climate', 'water', 'wastewater', 'waste', 'chemical'];
const ID = { energy: 'SIM-EM-C-01', climate: 'SIM-TH-A-01', water: 'SIM-WM-01', wastewater: 'SIM-WW-01', waste: 'SIM-WP-01', chemical: 'SIM-CH-QR-01' };
const POINTS = 36;
const near = (v, mid, step, lo, hi) => Math.min(hi, Math.max(lo, v + (mid - v) * 0.15 + (Math.random() - 0.5) * step));
const next = r => ({ kw: near(r.kw, 1480, 90, 1300, 1660), temp: near(r.temp, 30.6, 0.5, 28.2, 33.4), rh: near(r.rh, 71, 2.4, 60, 82), flow: near(r.flow, 13.6, 1.6, 10, 17.5),
  ph: near(r.ph, 7.2, 0.14, 6.6, 7.9), cod: near(r.cod, 86, 7, 60, 118), kwh: r.kwh + r.kw * 1.8 / 3600, m3: r.m3 + r.flow * 1.8 / 360, wasteKg: r.wasteKg, chem: r.chem });
const clock = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Phnom_Penh' });
const say = (k, r) => (k === 'energy' ? `${Math.round(r.kw).toLocaleString('en-US')} kW` : k === 'climate' ? `${r.temp.toFixed(1)} °C · ${Math.round(r.rh)} %RH`
  : k === 'water' ? `${r.flow.toFixed(1)} m³/h` : k === 'wastewater' ? `pH ${r.ph.toFixed(2)} · COD ${Math.round(r.cod)} mg/L` : k === 'waste' ? `+${r.lastKg} kg · ${r.wasteKg.toFixed(1)} kg today` : `Issued ${r.chem} today`);
const start = () => {
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh', hour: '2-digit', hour12: false })) || 0;
  const part = Math.min(1, Math.max(0.15, (hour - 7) / 10)); // how much of the working day has passed
  let r = { kw: 1480, temp: 30.6, rh: 71, flow: 13.6, ph: 7.2, cod: 86, kwh: 15858 * part, m3: 138.7 * part, wasteKg: Math.round(412 * part * 10) / 10, chem: Math.round(18 * part), lastKg: 0 };
  const hist = { energy: [], climate: [], water: [] };
  for (let i = 0; i < POINTS; i += 1) { r = { ...next(r), kwh: r.kwh, m3: r.m3 }; hist.energy.push(r.kw); hist.climate.push(r.temp); hist.water.push(r.flow); }
  return { n: 0, sender: 'energy', sending: false, dev: r, scr: r, hist, log: [] };
};
const KEYS = { energy: ['kw', 'kwh'], climate: ['temp', 'rh'], water: ['flow', 'm3'], wastewater: ['ph', 'cod'], waste: ['wasteKg', 'lastKg'], chemical: ['chem'] };
/** Two beats per message: the device reads and sends, then the number lands on the computer. */
export function useAiotLive(on) {
  const [s, setS] = useState(start);
  useEffect(() => {
    if (!on) return undefined;
    const id = setInterval(() => setS(p => {
      if (!p.sending) {
        const k = SENDERS[p.n % SENDERS.length];
        let dev = next(p.dev);
        if (k === 'waste') { const kg = Math.round((3 + Math.random() * 14) * 10) / 10; dev = { ...dev, lastKg: kg, wasteKg: Math.round((p.dev.wasteKg + kg) * 10) / 10 }; }
        if (k === 'chemical') dev = { ...dev, chem: p.dev.chem + 1 };
        return { ...p, n: p.n + 1, sender: k, sending: true, dev };
      }
      const k = p.sender, d = p.dev;
      const scr = { ...p.scr, ...Object.fromEntries(KEYS[k].map(x => [x, d[x]])) };
      const add = (a, v) => [...a.slice(1), v];
      return { ...p, sending: false, scr, hist: { energy: add(p.hist.energy, d.kw), climate: add(p.hist.climate, d.temp), water: add(p.hist.water, d.flow) },
        log: [{ n: p.n, t: clock(), k, text: say(k, d) }, ...p.log].slice(0, 4) };
    }), 900);
    return () => clearInterval(id);
  }, [on]);
  return s;
}

const CHART = { energy: ['Power now', 'kW', '#fbbf24', Zap], climate: ['Temperature in the sewing hall', '°C', '#38bdf8', Thermometer], water: ['Water flow', 'm³/h', '#34d399', Droplets],
  wastewater: ['Wastewater', 'pH', '#a78bfa', FlaskConical], waste: ['Waste collected', 'kg', '#f97316', Trash2], chemical: ['Chemical issues', '', '#f43f5e', QrCode] };
function LiveChart({ k, v, n }) {
  const color = CHART[k][2], W = 400, H = 110, lo = Math.min(...v), hi = Math.max(...v), gap = W / (POINTS - 2);
  const pts = v.map((y, i) => [i * gap - gap, H - 10 - ((y - lo) / (hi - lo || 1)) * (H - 24)]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  const last = pts[pts.length - 1];
  return <svg className="dd-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={`dd-${k}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".45" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
    {[0.2, 0.5, 0.8].map(f => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#ffffff14" vectorEffect="non-scaling-stroke" />)}
    <g key={`${k}${n}`} className="dd-slide" style={{ '--gap': `${gap}px` }}>
      <path d={`${line}L${last[0]},${H}L${-gap},${H}Z`} fill={`url(#dd-${k})`} /><path d={line} fill="none" stroke={color} strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </g>
  </svg>;
}

/* ───────── Computer screens: AiOT ───────── */
function AiotBoard({ live }) {
  const { scr, hist, log, n, sender, sending } = live;
  const k = ['energy', 'climate', 'water'][Math.floor(n / 6) % 3], [label, unit, color] = CHART[k];
  const tiles = [
    ['energy', 'Power now', Math.round(scr.kw).toLocaleString('en-US'), 'kW'], ['climate', 'Temperature', scr.temp.toFixed(1), '°C'], ['climate', 'Humidity', Math.round(scr.rh), '%RH'],
    ['water', 'Water flow', scr.flow.toFixed(1), 'm³/h'], ['wastewater', 'Wastewater pH', scr.ph.toFixed(2), `COD ${Math.round(scr.cod)}`], ['waste', 'Waste today', scr.wasteKg.toFixed(1), 'kg'],
    ['energy', 'Energy today', scr.kwh.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), 'kWh'], ['water', 'Water today', scr.m3.toFixed(2), 'm³'], ['chemical', 'Chemical issues today', scr.chem, ''],
  ];
  return <>
    <div className="dd-tiles is-9">{tiles.map(([a, name, value, u]) => { const Icon = CHART[a][3]; return <div key={name} className={`dd-tile ${!sending && n && sender === a ? 'is-new' : ''}`} style={{ '--c': CHART[a][2] }}><small><Icon />{' '}<span>{name}</span></small><strong><Flip value={value} /></strong><em>{u}</em></div>; })}</div>
    <div className="dd-low"><div className="dd-graph"><div className="dd-graph-title"><span>{label}</span><b style={{ color }}><Flip value={k === 'energy' ? Math.round(scr.kw).toLocaleString('en-US') : k === 'climate' ? scr.temp.toFixed(1) : scr.flow.toFixed(1)} /> <span>{unit}</span></b></div><LiveChart k={k} v={hist[k]} n={Math.floor(n)} /></div>
      <div className="dd-log"><div className="dd-graph-title"><span>Incoming messages</span><span className="dd-via"><Radio /> LoRaWAN / MQTT</span></div>{log.map(m => <div key={m.n} className="dd-msg" style={{ '--c': CHART[m.k][2] }}><i /><span>{m.t}</span><span>{ID[m.k]}</span><b>{m.text}</b></div>)}{!log.length && <p>Waiting for the first reading…</p>}</div></div>
  </>;
}

/* ───────── Computer screens: WIP (simulated, 7 sewing lines) ───────── */
const WIP_LINES = [['Line 1', 'YAIAA6', 1200, 0.94], ['Line 2', 'YAICC5', 1050, 0.88], ['Line 3', 'YAIBB10', 980, 0.97], ['Line 4', 'YAIAA19', 1320, 0.81], ['Line 5', 'YAICC12', 900, 0.92], ['Line 6', 'YAIBB34', 1100, 0.86], ['Line 7', 'YAIAA22', 1000, 0.9]];
function WipBoard({ live }) {
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh', hour: '2-digit', hour12: false })) || 0;
  const part = Math.min(1, Math.max(0.2, (hour - 7) / 10));
  const rows = WIP_LINES.map(([line, style, target, pace], i) => {
    const out = Math.round(target * part * pace + (live.n * (i + 3)) % 17);
    return { line, style, target, out, cut: 260 + ((i * 53 + live.n * 2) % 140), sew: 180 + ((i * 37 + live.n) % 120), eff: Math.round(pace * 100 - 3 + (live.n % 5)) };
  });
  const tot = rows.reduce((t, r) => ({ out: t.out + r.out, target: t.target + Math.round(r.target * part), cut: t.cut + r.cut, sew: t.sew + r.sew }), { out: 0, target: 0, cut: 0, sew: 0 });
  return <>
    <div className="dd-tiles is-4">{[['Output so far', tot.out.toLocaleString('en-US'), 'pcs'], ['Plan so far', tot.target.toLocaleString('en-US'), 'pcs'], ['Cut, waiting to sew', tot.cut.toLocaleString('en-US'), 'pcs'], ['On the sewing lines', tot.sew.toLocaleString('en-US'), 'pcs']].map(([name, v, u], i) => <div key={name} className="dd-tile" style={{ '--c': ['#34d399', '#94a3b8', '#38bdf8', '#fbbf24'][i] }}><small><span>{name}</span></small><strong><Flip value={v} /></strong><em>{u}</em></div>)}</div>
    <div className="wip-table"><div className="wip-row is-head"><span>Line</span><span>Style</span><span>Cut WIP</span><span>Sewing WIP</span><span>Output / plan</span><span>Efficiency</span></div>
      {rows.map(r => <div key={r.line} className="wip-row"><b>{r.line}</b><span>{r.style}</span><span><Flip value={r.cut} /></span><span><Flip value={r.sew} /></span>
        <span className="wip-bar"><i><u style={{ width: `${Math.min(100, (100 * r.out) / (r.target * part || 1))}%` }} /></i><Flip value={r.out} /></span><span className={r.eff < 85 ? 'is-low' : ''}><Flip value={`${r.eff}%`} /></span></div>)}</div>
  </>;
}

/* ───────── Computer screens: Agent cluster (the agents of the demo home) ───────── */
const AGENT_FACES = (() => {
  const out = [], seen = new Set();
  try { DASHBOARD_DATA.forEach(sec => (sec.groups || []).forEach(g => (g.modules || []).forEach(m => { if (m.image && /avatars/.test(m.image) && !seen.has(m.title)) { seen.add(m.title); out.push([m.title, m.image, g.title]); } }))); } catch (e) { /* data changed: show none */ }
  return out;
})();
const AGENT_SHOWN = AGENT_FACES.slice(0, 15);
const AGENT_DOING = ['Answering a question', 'Approvals waiting', 'Checking today’s plan', 'Writing the daily report', 'Following up a task'];
function AgentBoard({ live }) {
  const busy = live.n % AGENT_SHOWN.length;
  return <>
    <div className="dd-tiles is-4">{[['Agents online', AGENT_FACES.length], ['Answered today', 1240 + live.n * 3], ['Approvals waiting', 99 - (live.n % 7)], ['Tasks done today', 386 + live.n]].map(([name, v], i) => <div key={name} className="dd-tile" style={{ '--c': ['#34d399', '#38bdf8', '#f43f5e', '#fbbf24'][i] }}><small><span>{name}</span></small><strong><Flip value={v.toLocaleString('en-US')} /></strong></div>)}</div>
    <div className="ag-grid">{AGENT_SHOWN.map(([title, img, group], i) => <div key={title} className={`ag-card ${i === busy ? 'is-busy' : ''}`}>
      <img src={`${PUB}/${img}`} alt="" loading="lazy" /><div><b>{title}</b><small>{group}</small><em>{i === busy ? 'Answering now…' : AGENT_DOING[(i + live.n) % AGENT_DOING.length]}</em></div><span className="ag-dot" /></div>)}</div>
  </>;
}

/* ───────── The computer: laptop, Mac or desktop — four dashboards that flip by themselves ───────── */
const SCREENS = [['quality', 'Quality'], ['wip', 'WIP'], ['agents', 'Agent cluster'], ['aiot', 'AiOT']];
const SCREEN_MS = 9000;
const OPEN = { quality: '/dashboard/yqms/quality-monitoring', wip: '/dashboard/ywip', agents: '/dashboard', aiot: '/dashboard/esg?tab=aiot' };
export function ComputerTower({ on, live }) {
  const navigate = useNavigate();
  const [lang, setLang] = useDeviceLang();
  const [turn, setTurn] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => { if (!on || hold) return undefined; const id = setTimeout(() => setTurn(t => t + 1), SCREEN_MS); return () => clearTimeout(id); }, [on, hold, turn]);
  const [key, name] = SCREENS[turn % SCREENS.length];
  return <article className="device-example device-example-computer">
    <h3 className="device-caption">Laptop · Mac · Desktop</h3><p className="device-caption-sub">Every dashboard on any computer · flips by itself</p>
    <div className="mac is-big" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}><div className="mac-lid"><span className="mac-cam" /><div className="dd-screen mac-screen" data-lang={lang} lang={lang}>
      <div className="dd-head"><img src={LOGO} alt="" /><b>Yai</b>
        <nav className="pc-tabs" aria-label="Dashboards">{SCREENS.map(([k, label], i) => <button key={k} type="button" aria-pressed={k === key} onClick={() => setTurn(turn - (turn % SCREENS.length) + i)}>{label}{k === key && <i key={turn} style={{ animationDuration: `${SCREEN_MS}ms`, animationPlayState: on && !hold ? 'running' : 'paused' }} />}</button>)}</nav>
        <span className="dd-live"><i />Live</span><Flags lang={lang} setLang={setLang} /><span className="dd-badge">Simulated data</span></div>
      <div className={`pc-body is-${key}`} key={key}>
        {key === 'quality' && <QualityBoard on={on && !hold} />}
        {key === 'wip' && <WipBoard live={live} />}
        {key === 'agents' && <AgentBoard live={live} />}
        {key === 'aiot' && <AiotBoard live={live} />}
      </div>
      <button type="button" className="dd-open" onClick={() => navigate(OPEN[key])}>{`Open the full ${name} page →`}</button>
    </div></div><div className="mac-base"><span /></div></div>
  </article>;
}

/* ───────── AiOT: the field devices → LoRaWAN / MQTT gateway → Yai ───────── */
const QR = (() => { // a fixed QR-looking pattern (decoration, not a real code)
  let x = 7, cells = [];
  for (let r = 0; r < 21; r += 1) for (let c = 0; c < 21; c += 1) {
    const finder = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
    if (finder) { const rr = r % 14 > 6 ? r - 14 : r, cc = c % 14 > 6 ? c - 14 : c, a = Math.min(rr, cc, 6 - rr, 6 - cc); if (a !== 1) cells.push([r, c]); continue; }
    x = (x * 1103515245 + 12345) % 2147483648; if (x % 5 < 2) cells.push([r, c]);
  }
  return cells;
})();
/* Wastewater: an online probe at the effluent channel with its transmitter (drawn — no licensed photo of a
   real online effluent sensor was found; replace with a factory photo when one is supplied). */
function WastewaterProbe({ ph }) {
  return <svg className="aiot-probe" viewBox="0 0 120 80" aria-hidden="true">
    <rect x="4" y="56" width="112" height="20" rx="3" fill="#cbd5e1" /><rect x="8" y="60" width="104" height="13" fill="#7dd3fc" /><path d="M8 63c10-3 18 3 28 0s18 3 28 0 18 3 28 0 14 3 20 0" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
    <rect x="58" y="6" width="5" height="62" rx="2" fill="#64748b" /><rect x="56" y="62" width="9" height="9" rx="2" fill="#334155" />
    <path d="M63 16 C80 16 82 22 82 26" stroke="#0f172a" strokeWidth="1.6" fill="none" />
    <rect x="70" y="24" width="40" height="26" rx="3" fill="#1e293b" /><rect x="74" y="28" width="32" height="13" rx="1.5" fill="#0b0c0e" />
    <text x="90" y="37.5" textAnchor="middle" fontSize="8" fontFamily="ui-monospace,Menlo,monospace" fontWeight="700" fill="#a7f3d0">{ph}</text>
    <circle cx="78" cy="45" r="1.6" fill="#34d399" /><circle cx="84" cy="45" r="1.6" fill="#64748b" />
    <rect x="10" y="10" width="34" height="14" rx="3" fill="#fff" stroke="#cbd5e1" /><text x="27" y="20" textAnchor="middle" fontSize="7" fontWeight="700" fill="#7c3aed">pH · COD</text>
  </svg>;
}
function ChemPhone({ count }) {
  return <span className="aiot-phone"><span className="aiot-phone-screen"><small>Chemical</small><svg viewBox="0 0 21 21" aria-hidden="true">{QR.map(([r, c]) => <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" />)}</svg><b>Issue · Receive</b><em><Flip value={count} /></em></span></span>;
}
export function AiotTower({ live }) {
  const { dev, sender, sending } = live;
  const cards = [
    ['energy', <img src={`${PUB}/IMG/aiot/meter.webp`} alt="" />, 'Electric meter', <><Flip value={Math.round(dev.kw).toLocaleString('en-US')} /> <span>kW</span></>],
    ['climate', <span className="aiot-photo"><img src={`${PUB}/IMG/aiot/air-monitor.webp`} alt="" /><span className="aiot-lcd is-temp"><Flip value={dev.temp.toFixed(1)} />°</span><span className="aiot-lcd is-rh"><Flip value={Math.round(dev.rh)} />%</span></span>, 'Temperature & humidity', <><Flip value={dev.temp.toFixed(1)} /> <span>°C ·</span> <Flip value={Math.round(dev.rh)} /> <span>%RH</span></>],
    ['water', <img src={`${PUB}/IMG/aiot/water-pipe-meter.webp`} alt="" />, 'Water meter', <><Flip value={dev.flow.toFixed(1)} /> <span>m³/h</span></>],
    ['wastewater', <WastewaterProbe ph={dev.ph.toFixed(2)} />, 'Wastewater sensor', <><span>pH</span> <Flip value={dev.ph.toFixed(2)} /> <span>· COD</span> <Flip value={Math.round(dev.cod)} /></>],
    ['waste', <img src={`${PUB}/IMG/aiot/waste-recording.webp`} alt="" className="is-photo" />, 'Waste collection pad', <><Flip value={dev.wasteKg.toFixed(1)} /> <span>kg today</span></>],
    ['chemical', <ChemPhone count={dev.chem} />, 'Chemical QR (phone)', <><Flip value={dev.chem} /> <span>issued today</span></>],
  ];
  const c = CHART[sender][2];
  return <article className="device-example device-example-aiot aiot-send" aria-label="AiOT devices sending readings through the gateway to Yai">
    <h3 className="device-caption">AiOT</h3><p className="device-caption-sub">Meters and sensors on the floor · readings every few seconds</p>
    <div className="aiot-cards is-6">{cards.map(([k, pic, name, value]) => <div key={k} className={`aiot-card ${sending && sender === k ? 'is-on' : ''}`} style={{ '--c': CHART[k][2] }}>
      <span className="aiot-pic">{pic}</span><b>{name}</b><strong>{value}</strong><small>{ID[k]}</small></div>)}</div>
    <div className={`aiot-up ${sending ? 'is-on' : ''}`} style={{ '--c': c }} aria-hidden="true"><i /><i /><i /></div>
    <div className={`aiot-hub ${sending ? 'is-on' : ''}`} style={{ '--c': c }}><img src={`${PUB}/IMG/aiot/gateway.webp`} alt="" /><div><b>LoRaWAN / MQTT gateway</b><span><Wifi /> {sending ? <span key="s">Sending…</span> : <span key="r">Received</span>}</span></div></div>
    <div className={`aiot-up ${sending ? 'is-on' : ''}`} style={{ '--c': c }} aria-hidden="true"><i /><i /><i /></div>
    <div className="aiot-yai"><img src={LOGO} alt="" /><div><b>Yai</b><span>Every reading on every screen</span></div></div>
    <details className="aiot-credits"><summary>Photo credits</summary><span>Gateway: <a href="https://commons.wikimedia.org/wiki/File:MUC.png" target="_blank" rel="noopener noreferrer">Sebastian 93</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a> · Water meter: <a href="https://commons.wikimedia.org/wiki/File:15mm_Metal_Valve_and_15mm_A_Class,_Krishna_Water_Meter-IMG_1064.jpg" target="_blank" rel="noopener noreferrer">Bijay Chaurasia</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> (background removed) · Wastewater sensor: drawing · Waste pad: factory photo supplied by the owner · QA portraits: <a href={`${PUB}/assets/yqms/monitoring-photos/credits.html`} target="_blank" rel="noopener noreferrer">credits</a></span></details>
  </article>;
}

/* ───────── The wall TV ───────── */
const PAGE_MS = 6500;
const rate = r => (r.reports ? (100 * r.pass) / r.reports : 0);
function TvPage({ page, rows, all }) {
  if (page === 0) {
    const qa = grouped(rows, 'qa').sort((a, b) => b.reports - a.reports).slice(0, 8);
    return <div className="wt-rail"><div className="wt-track">{[...qa, ...qa].map((r, i) => <div key={i} className="wt-qa" aria-hidden={i >= qa.length || undefined}><div><span className="wt-face">{r.name.replace('QA ', '')}<img src={`${PUB}/assets/yqms/monitoring-photos/qa-${r.name.replace('QA ', '')}.jpg`} alt="" onError={e => { e.currentTarget.style.display = 'none'; }} /></span><b>{r.name}</b><em>{percent(r.defects, r.sample)}</em></div><dl><dt>Reports</dt><dd>{r.reports}</dd><dt>Sample</dt><dd>{r.sample.toLocaleString('en-US')}</dd><dt>Pass rate</dt><dd>{percent(r.pass, r.reports)}</dd></dl></div>)}</div></div>;
  }
  if (page === 1) { const d = defectGroups(rows).slice(0, 6); return <div className="wt-bars">{d.map((x, i) => <div key={x.name}><span>{x.name}</span><i><u style={{ width: `${(100 * x.qty) / (d[0].qty || 1)}%`, animationDelay: `${i * 90}ms` }} /></i><b>{x.qty}</b></div>)}</div>; }
  if (page === 2) { const d = grouped(rows, 'date').sort((a, b) => a.name.localeCompare(b.name)), top = Math.max(...d.map(r => r.defects / r.sample), 0.001); return <div className="wt-cols">{d.map((r, i) => <div key={r.name}><b>{percent(r.defects, r.sample)}</b><i><u style={{ height: `${(100 * r.defects) / r.sample / top}%`, animationDelay: `${i * 80}ms` }} /></i><small>{r.name.slice(8)}/{r.name.slice(5, 7)}</small></div>)}</div>; }
  const key = page === 3 ? 'factory' : page === 4 ? 'buyer' : 'line';
  const d = grouped(page === 5 ? rows : all, key).sort((a, b) => (page === 5 ? a.name.localeCompare(b.name) : rate(b) - rate(a)));
  return <div className="wt-bars is-rate">{d.map((x, i) => <div key={x.name}><span>{x.name}</span><i><u style={{ width: `${rate(x)}%`, animationDelay: `${i * 90}ms` }} /></i><b>{percent(x.pass, x.reports)}</b></div>)}</div>;
}
export function QualityBoard({ on }) {
  const [turn, setTurn] = useState(0);
  const all = useMemo(mockRecords, []);
  const factories = useMemo(() => [...new Set(all.map(r => r.factory))], [all]);
  useEffect(() => { if (!on) return undefined; const id = setTimeout(() => setTurn(t => t + 1), PAGE_MS); return () => clearTimeout(id); }, [on, turn]);
  const page = turn % 6, scope = page === 0 || page === 3 || page === 4 ? '' : factories[Math.floor(turn / 2) % factories.length];
  const rows = useMemo(() => (scope ? all.filter(r => r.factory === scope) : all), [all, scope]);
  const s = useMemo(() => summary(rows), [rows]);
  const kpis = [['Total reports', s.reports], ['Total pass', s.pass], ['Total fail', s.fail], ['Pass rate', percent(s.pass, s.reports)], ['Total sample', s.sample.toLocaleString('en-US')], ['Total defects', s.defects], ['Defect rate', percent(s.defects, s.sample)], ['Total orders', s.orders]];
  return <>
    <div className="wt-kpis">{kpis.map(([name, v], i) => <div key={name} className={`wt-kpi k${i}`}><small>{name}</small><strong><Flip value={v} /></strong></div>)}</div>
    <nav className="wt-pages" aria-label="Monitoring views">{PAGES.map((p, i) => <button key={p} type="button" aria-pressed={page === i} onClick={() => setTurn(turn - page + i)}><small>0{i + 1}</small> <span>{p}</span>{page === i && <i key={turn} style={{ animationDuration: `${PAGE_MS}ms`, animationPlayState: on ? 'running' : 'paused' }} />}</button>)}</nav>
    <div className="wt-title"><b>{PAGES[page]}</b><span key={scope || 'all'}>{scope || 'All factories'}</span></div>
    <div className="wt-body" key={turn}><TvPage page={page} rows={rows} all={all} /></div>
  </>;
}
