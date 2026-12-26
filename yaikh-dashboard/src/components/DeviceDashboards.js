import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Wind, Droplets, Wifi } from 'lucide-react';
import { mockRecords, summary, grouped, defectGroups, percent, PAGES } from '../yqms/monitoring/model.mjs';
import { DeviceFlag, DEVICE_FLAGS, useDeviceLang } from './deviceLang';
import './DeviceDashboards.css';

/* The screens that run by themselves on the home page (Gamini 2026-12-26): a MacBook with the live AiOT board, a wall TV
   with the QA dashboard on auto play, and the real device types under the laptop, sending their readings up to it.
   • TV: every figure is the YQMS Quality Monitoring screen's own (same records, same sums), all factories then one by one.
   • Laptop and devices: readings simulated in this browser. No call to the server, so a visitor costs the M4 nothing.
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

/* ───────── AiOT readings ───────── */
const SENDERS = ['energy', 'air', 'water'];
const ID = { energy: 'SIM-EM-C-01', air: 'SIM-AQ-A-01', water: 'SIM-WM-01' };
const POINTS = 36;
const near = (v, mid, step, lo, hi) => Math.min(hi, Math.max(lo, v + (mid - v) * 0.15 + (Math.random() - 0.5) * step));
const next = r => ({ kw: near(r.kw, 1480, 90, 1300, 1660), co2: near(r.co2, 520, 46, 420, 690), pm: near(r.pm, 24, 5, 14, 33), flow: near(r.flow, 13.6, 1.6, 10, 17.5), kwh: r.kwh + r.kw * 1.8 / 3600, m3: r.m3 + r.flow * 1.8 / 360 });
const clock = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Phnom_Penh' });
const say = (k, r) => (k === 'energy' ? `${Math.round(r.kw).toLocaleString('en-US')} kW` : k === 'air' ? `${Math.round(r.co2)} ppm` : `${r.flow.toFixed(1)} m³/h`);
const start = () => {
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh', hour: '2-digit', hour12: false })) || 0;
  const part = Math.min(1, Math.max(0.15, (hour - 7) / 10)); // how much of the working day has passed
  let r = { kw: 1480, co2: 520, pm: 24, flow: 13.6, kwh: 15858 * part, m3: 138.7 * part };
  const hist = { energy: [], air: [], water: [] };
  for (let i = 0; i < POINTS; i += 1) { r = { ...next(r), kwh: r.kwh, m3: r.m3 }; hist.energy.push(r.kw); hist.air.push(r.co2); hist.water.push(r.flow); }
  return { n: 0, sender: 'energy', sending: false, dev: r, scr: r, hist, log: [] };
};
/** Two beats per message: the device reads and sends, then the number lands on the laptop. */
export function useAiotLive(on) {
  const [s, setS] = useState(start);
  useEffect(() => {
    if (!on) return undefined;
    const id = setInterval(() => setS(p => {
      if (!p.sending) return { ...p, n: p.n + 1, sender: SENDERS[p.n % 3], sending: true, dev: next(p.dev) };
      const k = p.sender, d = p.dev;
      const scr = { ...p.scr, ...(k === 'energy' ? { kw: d.kw, kwh: d.kwh } : k === 'air' ? { co2: d.co2, pm: d.pm } : { flow: d.flow, m3: d.m3 }) };
      const add = (a, v) => [...a.slice(1), v];
      return { ...p, sending: false, scr, hist: { energy: add(p.hist.energy, d.kw), air: add(p.hist.air, d.co2), water: add(p.hist.water, d.flow) },
        log: [{ n: p.n, t: clock(), k, text: say(k, d) }, ...p.log].slice(0, 3) };
    }), 900);
    return () => clearInterval(id);
  }, [on]);
  return s;
}

const CHART = { energy: ['Power now', 'kW', '#fbbf24', Zap], air: ['CO₂ in the sewing hall', 'ppm', '#38bdf8', Wind], water: ['Water flow', 'm³/h', '#34d399', Droplets] };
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

export function LaptopAiot({ live }) {
  const navigate = useNavigate();
  const [lang, setLang] = useDeviceLang();
  const { scr, hist, log, n, sender, sending } = live;
  const k = SENDERS[Math.floor(n / 6) % 3], [label, unit, color] = CHART[k];
  const tiles = [
    ['energy', 'Power now', Math.round(scr.kw).toLocaleString('en-US'), 'kW'], ['air', 'CO₂', Math.round(scr.co2), 'ppm'], ['water', 'Water flow', scr.flow.toFixed(1), 'm³/h'],
    ['energy', 'Energy today', scr.kwh.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), 'kWh'], ['air', 'PM2.5', Math.round(scr.pm), 'µg/m³'], ['water', 'Water today', scr.m3.toFixed(2), 'm³'],
  ];
  return <article className="device-example device-example-laptop">
    <h3 className="device-caption">Laptop</h3><p className="device-caption-sub">Live AiOT readings · office desk</p>
    <div className="mac"><div className="mac-lid"><span className="mac-cam" /><div className="dd-screen mac-screen" data-lang={lang} lang={lang}>
      <div className="dd-head"><img src={LOGO} alt="" /><b>Yai AiOT</b><span className="dd-live"><i />Live</span><Flags lang={lang} setLang={setLang} /><span className="dd-badge">Simulated data</span></div>
      <div className="dd-tiles">{tiles.map(([a, name, value, u], i) => { const Icon = CHART[a][3]; return <div key={name} className={`dd-tile ${!sending && n && sender === a ? 'is-new' : ''}`} style={{ '--c': CHART[a][2] }}><small><Icon />{' '}<span>{name}</span></small><strong><Flip value={value} /></strong><em>{u}</em></div>; })}</div>
      <div className="dd-low"><div className="dd-graph"><div className="dd-graph-title"><span>{label}</span><b style={{ color }}><Flip value={k === 'energy' ? Math.round(scr.kw).toLocaleString('en-US') : k === 'air' ? Math.round(scr.co2) : scr.flow.toFixed(1)} /> <span>{unit}</span></b></div><LiveChart k={k} v={hist[k]} n={Math.floor(n)} /></div>
        <div className="dd-log"><div className="dd-graph-title"><span>Incoming messages</span></div>{log.map(m => <div key={m.n} className="dd-msg" style={{ '--c': CHART[m.k][2] }}><i /><span>{m.t}</span><span>{ID[m.k]}</span><b>{m.text}</b></div>)}{!log.length && <p>Waiting for the first reading…</p>}</div></div>
      <button type="button" className="dd-open" onClick={() => navigate('/dashboard/esg?tab=aiot')}>Open the full AiOT page →</button>
    </div></div><div className="mac-base"><span /></div></div>
  </article>;
}

/* ───────── The devices under the laptop ───────── */
export function AiotDevices({ live }) {
  const { dev, sender, sending } = live;
  const cards = [
    ['energy', 'meter.webp', 'Energy meter', <><Flip value={Math.round(dev.kw).toLocaleString('en-US')} /> <span>kW</span></>],
    ['air', 'air-monitor.webp', 'Air monitor', <><Flip value={Math.round(dev.co2)} /> <span>ppm CO₂</span></>],
    ['water', 'water-pipe-meter.webp', 'Water meter', <><Flip value={dev.flow.toFixed(1)} /> <span>m³/h</span></>],
  ];
  const c = CHART[sender][2];
  return <div className="aiot-send" aria-label="AiOT devices sending readings to the laptop">
    <div className={`aiot-up ${sending ? 'is-on' : ''}`} style={{ '--c': c }} aria-hidden="true"><i /><i /><i /></div>
    <div className={`aiot-hub ${sending ? 'is-on' : ''}`} style={{ '--c': c }}><img src={`${PUB}/IMG/aiot/gateway.webp`} alt="" /><div><b>AiOT gateway</b><span><Wifi /> {sending ? <span key="s">Sending…</span> : <span key="r">Received</span>}</span></div></div>
    <svg className="aiot-wires" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">{[['energy', 'M50 40 C50 14 150 26 150 0'], ['air', 'M150 40 L150 0'], ['water', 'M250 40 C250 14 150 26 150 0']].map(([k, d]) => <g key={k} style={{ '--c': CHART[k][2] }}><path d={d} className="aiot-wire" /><path d={d} className={`aiot-pulse ${sending && sender === k ? 'is-on' : ''}`} /></g>)}</svg>
    <div className="aiot-cards">{cards.map(([k, pic, name, value]) => <div key={k} className={`aiot-card ${sending && sender === k ? 'is-on' : ''}`} style={{ '--c': CHART[k][2] }}>
      <span className="aiot-pic"><span className="aiot-photo"><img src={`${PUB}/IMG/aiot/${pic}`} alt="" />{k === 'air' && <><span className="aiot-lcd is-co2"><Flip value={Math.round(dev.co2)} /></span><span className="aiot-lcd is-pm"><Flip value={Math.round(dev.pm)} /></span></>}</span></span>
      <b>{name}</b><strong>{value}</strong><small>{ID[k]}</small></div>)}</div>
    <details className="aiot-credits"><summary>Photo credits</summary><span>Gateway: <a href="https://commons.wikimedia.org/wiki/File:MUC.png" target="_blank" rel="noopener noreferrer">Sebastian 93</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a> · Water meter: <a href="https://commons.wikimedia.org/wiki/File:15mm_Metal_Valve_and_15mm_A_Class,_Krishna_Water_Meter-IMG_1064.jpg" target="_blank" rel="noopener noreferrer">Bijay Chaurasia</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> (background removed) · QA portraits: <a href={`${PUB}/assets/yqms/monitoring-photos/credits.html`} target="_blank" rel="noopener noreferrer">credits</a></span></details>
  </div>;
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
export function WallTv({ on, live }) {
  const navigate = useNavigate();
  const [lang, setLang] = useDeviceLang();
  const [turn, setTurn] = useState(0);
  const all = useMemo(mockRecords, []);
  const factories = useMemo(() => [...new Set(all.map(r => r.factory))], [all]);
  useEffect(() => { if (!on) return undefined; const id = setTimeout(() => setTurn(t => t + 1), PAGE_MS); return () => clearTimeout(id); }, [on, turn]);
  const page = turn % 6, scope = page === 0 || page === 3 || page === 4 ? '' : factories[Math.floor(turn / 2) % factories.length];
  const rows = useMemo(() => (scope ? all.filter(r => r.factory === scope) : all), [all, scope]);
  const s = useMemo(() => summary(rows), [rows]);
  const kpis = [['Total reports', s.reports], ['Total pass', s.pass], ['Total fail', s.fail], ['Pass rate', percent(s.pass, s.reports)], ['Total sample', s.sample.toLocaleString('en-US')], ['Total defects', s.defects], ['Defect rate', percent(s.defects, s.sample)], ['Total orders', s.orders]];
  const { scr } = live;
  return <article className="device-example device-example-tv">
    <h3 className="device-caption">Data TV</h3><p className="device-caption-sub">Dashboard on the factory wall · plays by itself</p>
    <div className="wall-tv"><div className="dd-screen tv-screen" data-lang={lang} lang={lang}>
      <div className="dd-head"><img src={LOGO} alt="" /><b>Quality Monitoring</b><span className="dd-live"><i />Auto play</span><Flags lang={lang} setLang={setLang} /><span className="dd-badge">MOCK DATA</span></div>
      <div className="wt-kpis">{kpis.map(([name, v], i) => <div key={name} className={`wt-kpi k${i}`}><small>{name}</small><strong><Flip value={v} /></strong></div>)}</div>
      <nav className="wt-pages" aria-label="Monitoring views">{PAGES.map((p, i) => <button key={p} type="button" aria-pressed={page === i} onClick={() => setTurn(turn - page + i)}><small>0{i + 1}</small> <span>{p}</span>{page === i && <i key={turn} style={{ animationDuration: `${PAGE_MS}ms`, animationPlayState: on ? 'running' : 'paused' }} />}</button>)}</nav>
      <div className="wt-title"><b>{PAGES[page]}</b><span key={scope || 'all'}>{scope || 'All factories'}</span></div>
      <div className="wt-body" key={turn}><TvPage page={page} rows={rows} all={all} /></div>
      <div className="wt-foot"><span className="wt-air"><Zap /><Flip value={Math.round(scr.kw).toLocaleString('en-US')} /> kW</span><span className="wt-air"><Wind /><Flip value={Math.round(scr.co2)} /> ppm CO₂</span><span className="wt-air"><Droplets /><Flip value={scr.flow.toFixed(1)} /> m³/h</span><button type="button" className="dd-open" onClick={() => navigate('/dashboard/yqms/quality-monitoring')}>Open the full dashboard →</button></div>
    </div></div><div className="wall-shadow" />
  </article>;
}
