// YQMS → Pre Production → QC File → "Tech-pack" tab: the factory-floor (pad) view of the YPI tech-pack.
// Same data as YPI → Tech-pack (M1 /sim/view {module:"ypi", view:"techpack", pick, lang}) and the same
// sheet renderers (ypi/TechPack.js → TP). Each sheet renders at real A4 size (794 × 1123 css px, the
// computer layout) and is scaled down to fit the whole page in the pad. Pinch (touch / trackpad),
// double-tap and − / Fit / + zoom; pan while zoomed; text stays real text (select + copy).
// Comments: tap a spot in Comment mode, long-press, or select text → a note pinned to that sheet
// (/api/qc-notes, stored under the order); "Notify" also puts it in the QA PA (Tech-pack comments).
// EN / 中文 / ខ្មែរ — the pad has its own switch, so the site translator leaves it alone (data-no-i18n).
// Simulated factory, invented names only.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { TP } from "../../ypi/TechPack";
import { useTranslation } from "../../translate/TranslationContext";

const BOOK = ["spec", "qty", "chart", "measure"]; // the first 4 sheets on the pad; the rest stay on YPI
const A4W = 794; // A4 at 96 dpi
const A4H = 1123;
const WIDEN = 1.25; // the pad sheet may be laid out up to 25% wider than A4 so it fills the pad
const ZMAX = 4;
const L3 = [["en", "EN"], ["cn", "中文"], ["kh", "ខ្មែរ"]];
const UIX = {
  en: { orders: "orders", search: "Search YA… order no", sort: "Order no", view: "View tech-pack", pick: "Pick an order to view its tech-pack.", back: "Orders", more: "More sheets on YPI", moreNote: "These sheets are available on the computer in YPI → Tech-pack.", loading: "Loading…", qty: "Qty", buyer: "Buyer", po: "PO", style: "Style", exf: "Ex-factory", unavailable: "Tech-pack data is unavailable right now. Please try again in a moment.", tip: "Pinch or double-tap to zoom · select text to copy · long-press to comment", fit: "Fit", comment: "Comment", commenting: "Tap the page where the comment goes", notes: "Notes", add: "Add comment", text: "Comment…", by: "Your name", notify: "Notify QC leader & merchandiser (QA PA task)", save: "Save", cancel: "Cancel", none: "No comments on this order yet.", sent: "notified", del: "Delete", quote: "On" },
  cn: { orders: "个订单", search: "搜索 YA… 订单号", sort: "订单号", view: "查看制单", pick: "请选择订单查看制单。", back: "订单", more: "其他表格在 YPI", moreNote: "这些表格可在电脑 YPI → 制单 中查看。", loading: "加载中…", qty: "数量", buyer: "客户", po: "PO", style: "款式", exf: "出厂", unavailable: "制单数据暂时无法读取，请稍后再试。", tip: "双指或双击缩放 · 选中文字可复制 · 长按添加批注", fit: "适合", comment: "批注", commenting: "点击页面上要批注的位置", notes: "批注", add: "添加批注", text: "批注内容…", by: "姓名", notify: "通知 QC 组长和跟单（QA PA 任务）", save: "保存", cancel: "取消", none: "此订单还没有批注。", sent: "已通知", del: "删除", quote: "原文" },
  kh: { orders: "បញ្ជាទិញ", search: "ស្វែងរកលេខ YA…", sort: "លេខបញ្ជាទិញ", view: "មើលឯកសារបច្ចេកទេស", pick: "ជ្រើសបញ្ជាទិញ ដើម្បីមើលឯកសារបច្ចេកទេស។", back: "បញ្ជាទិញ", more: "សន្លឹកផ្សេងទៀតនៅ YPI", moreNote: "សន្លឹកទាំងនេះមាននៅលើកុំព្យូទ័រ YPI → Tech-pack។", loading: "កំពុងផ្ទុក…", qty: "បរិមាណ", buyer: "អ្នកទិញ", po: "PO", style: "ម៉ូដ", exf: "ចេញពីរោងចក្រ", unavailable: "មិនអាចទាញទិន្នន័យបានទេ។ សូមព្យាយាមម្ដងទៀត។", tip: "ចាប់ពីរម្រាមដៃ ឬចុចពីរដង ដើម្បីពង្រីក · ជ្រើសអក្សរ ដើម្បីចម្លង · ចុចឱ្យយូរ ដើម្បីដាក់មតិ", fit: "ពេញ", comment: "មតិ", commenting: "ចុចលើទំព័រ ត្រង់កន្លែងដាក់មតិ", notes: "មតិ", add: "បន្ថែមមតិ", text: "សរសេរមតិ…", by: "ឈ្មោះ", notify: "ជូនដំណឹង ប្រធាន QC និងអ្នកតាមដានបញ្ជាទិញ (កិច្ចការ QA PA)", save: "រក្សាទុក", cancel: "បោះបង់", none: "មិនទាន់មានមតិលើបញ្ជាទិញនេះទេ។", sent: "បានជូនដំណឹង", del: "លុប", quote: "លើ" },
};
const siteLang = (l) => (l === "km" ? "kh" : l === "zh" ? "cn" : "en");
const when = (d) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Phnom_Penh" });

/* 12-17 Gamini: the pad lists about 5 orders, all fully complete (11/11) — first 5 by order no */
const PAD_ORDERS = 5;
const padOrders = (o) => o.filter((x) => x.count && x.count === x.of).sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })).slice(0, PAD_ORDERS);

export async function loadTechPack(pick, lang) {
  const r = await fetch(`${TP.API}/sim/view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module: "ypi", view: "techpack", pick: pick || undefined, lang: lang && lang !== "en" ? lang : undefined }) });
  const j = await r.json();
  if (!r.ok || !j.ok) throw new Error(j.error || "unavailable");
  return j;
}
const api = async (url, opts) => (await fetch(url, opts)).json().catch(() => ({ ok: false }));

/* One sheet at real A4 width, scaled by `scale`. Markers sit in sheet pixels, so they stay on their spot. */
function Sheet({ sec, d, t, lang, index, total, scale, sheetRef, notes, onMarker, width = A4W }) {
  const R = TP.RENDER[sec.key];
  const o = d.order || {};
  return (
    <div ref={sheetRef} className="tpp-sheet" style={{ width, minHeight: A4H, transform: `scale(${scale})` }}>
      <div className="flex items-center gap-2 px-3 pt-2 text-[10px] text-slate-500">
        <span className="font-black tracking-wider text-slate-700">{index + 1}. {sec[lang] || sec.en}</span>
        {lang !== "en" && <span>· {sec.en}</span>}
        <span className="ml-auto">{t.page} {index + 1} / {total} · {o.ref || ""} · {t.L("simulated factory — invented names")}</span>
      </div>
      <div className="px-3 pb-3 pt-1"><div className="border border-slate-400"><R d={d} t={t} /></div></div>
      {notes.map((n, i) => (
        <button type="button" key={n.id || i} className="tpp-pin" style={{ left: n.x, top: n.y }} title={`${n.by}: ${n.text}`} onClick={(e) => { e.stopPropagation(); onMarker(n); }}>{n.no}</button>
      ))}
    </div>
  );
}

export default function TechPackPad({ lang: langProp, setLang: setLangProp, onPicked }) {
  const { language } = useTranslation();
  const [ownLang, setOwnLang] = useState(() => siteLang(language));
  const lang = langProp || ownLang;
  const setLang = setLangProp || setOwnLang;
  useEffect(() => { if (setLangProp) setLangProp(siteLang(language)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [list, setList] = useState(null);
  const [pick, setPick] = useState("");
  const [data, setData] = useState(null);
  const [mode, setMode] = useState("list"); // list | book
  const [q, setQ] = useState("");
  const [asc, setAsc] = useState(true);
  const [page, setPage] = useState(0);
  const [zoom, setZoom] = useState(1); // 1 = whole page fits
  const [size, setSize] = useState({ fit: 0.5, w: A4W, h: A4H, sw: A4W });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState([]);
  const [pinMode, setPinMode] = useState(false);
  const [draft, setDraft] = useState(null); // {x, y, quote, text, notify}
  const [showNotes, setShowNotes] = useState(false);
  const [openNote, setOpenNote] = useState(null);
  const [who, setWho] = useState(() => localStorage.getItem("qcpad-name") || "");
  const box = useRef(null);
  const sheet = useRef(null);
  const anchor = useRef(null); // keeps a point steady while zooming
  const gesture = useRef(null);
  const pressTimer = useRef(0);
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const u = UIX[lang] || UIX.en;
  const t = useMemo(() => ({ ...(TP.T[lang] || TP.T.en), L: TP.tr(lang), F: TP.FMT[lang] || TP.FMT.en }), [lang]);
  const sections = useMemo(() => BOOK.map((k) => TP.SECTIONS.find((s) => s.key === k)), []);
  const rest = useMemo(() => TP.SECTIONS.filter((s) => !BOOK.includes(s.key)), []);
  const total = sections.length;

  useEffect(() => { loadTechPack("", "en").then((j) => setList(padOrders((j.picker && j.picker.options) || []))).catch(() => setError(u.unavailable)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    if (!pick) return;
    setBusy(true); setError("");
    try {
      const j = await loadTechPack(pick, lang);
      setData(j);
      onPicked && onPicked(j);
    } catch { setError(u.unavailable); }
    finally { setBusy(false); }
  }, [pick, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const loadNotes = useCallback(() => { if (pick) api(`/api/qc-notes?order=${encodeURIComponent(pick)}`).then((r) => r.ok && setNotes(r.items)); }, [pick]);
  useEffect(() => { loadNotes(); }, [loadNotes]);

  /* fit the whole A4 page (width and height) — measured in layout px so page CSS zoom doesn't matter */
  const measure = useCallback(() => {
    const b = box.current, s = sheet.current;
    if (!b || !s) return;
    const phone = window.innerWidth < 768;
    /* 12-17 Gamini: no grey bands left/right on the pad — lay the sheet out a bit wider (up to 1.25× A4); phones keep A4 */
    const sw = phone ? A4W : Math.round(Math.min(A4W * WIDEN, Math.max(A4W, ((b.clientWidth - 8) / (b.clientHeight - 8)) * A4H)));
    const w = Math.max(sw, s.scrollWidth), h = Math.max(A4H, s.scrollHeight);
    // phones: fit the page WIDTH (readable at once, scroll down the sheet); pinch / + to zoom in
    const fitW = (b.clientWidth - 8) / w;
    const fit = Math.max(0.15, phone ? fitW : Math.min(fitW, (b.clientHeight - 8) / h));
    setSize((p) => (Math.abs(p.fit - fit) < 0.002 && p.w === w && p.h === h && p.sw === sw ? p : { fit, w, h, sw }));
  }, []);
  useLayoutEffect(() => { measure(); });
  useEffect(() => {
    if (mode !== "book") return undefined;
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    if (sheet.current) ro.observe(sheet.current);
    return () => ro.disconnect();
  }, [mode, page, data, measure]);
  const scale = size.fit * zoom;

  // client px → the box's own px (the page may sit inside a CSS-zoomed frame)
  const zoomTo = (z, cx, cy) => {
    const b = box.current;
    const nz = Math.min(ZMAX, Math.max(1, z));
    if (!b) { setZoom(nz); return; }
    const r = b.getBoundingClientRect();
    const kk = b.clientWidth / (r.width || 1);
    const px = cx === undefined ? b.clientWidth / 2 : (cx - r.left) * kk;
    const py = cy === undefined ? b.clientHeight / 2 : (cy - r.top) * kk;
    const old = zoomRef.current;
    const w = b.querySelector(".tpp-sheet-wrap");
    const ox = w ? w.offsetLeft : 0, oy = w ? w.offsetTop : 0;
    anchor.current = { px, py, sx: (b.scrollLeft + px - ox) / (size.fit * old), sy: (b.scrollTop + py - oy) / (size.fit * old) };
    zoomRef.current = nz;
    setZoom(nz);
  };
  useLayoutEffect(() => {
    const a = anchor.current, b = box.current;
    if (!a || !b) return;
    anchor.current = null;
    const w = b.querySelector(".tpp-sheet-wrap");
    const ox = w ? w.offsetLeft : 0, oy = w ? w.offsetTop : 0;
    b.scrollLeft = a.sx * scale + ox - a.px;
    b.scrollTop = a.sy * scale + oy - a.py;
  }, [scale]);

  const go = (n) => { setPage((p) => Math.min(total, Math.max(0, p + n))); setZoom(1); setDraft(null); setOpenNote(null); if (box.current) box.current.scrollTo({ top: 0, left: 0 }); };

  // client point → sheet px
  const toSheet = (cx, cy) => {
    const s = sheet.current;
    if (!s) return { x: 40, y: 40 };
    const r = s.getBoundingClientRect();
    return { x: Math.round(((cx - r.left) / (r.width || 1)) * s.offsetWidth), y: Math.round(((cy - r.top) / (r.height || 1)) * s.offsetHeight) };
  };
  function startDraft(cx, cy, quote) {
    if (page >= total) return;
    const p = toSheet(cx, cy);
    setDraft({ ...p, quote: quote || null, text: "", notify: true });
    setOpenNote(null);
    setPinMode(false);
  }
  const selectedQuote = () => {
    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sheet.current || !sheet.current.contains(sel.anchorNode)) return null;
    const txt = String(sel).trim().slice(0, 300);
    if (!txt) return null;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    return { quote: txt, cx: r.right, cy: r.top };
  };

  // trackpad pinch (ctrl + wheel), two-finger pinch, double-tap, long-press, swipe; one finger pans (native scroll)
  useEffect(() => {
    const b = box.current;
    if (!b || mode !== "book") return undefined;
    const wheel = (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomTo(zoomRef.current * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
    };
    const dist = (ts) => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
    const start = (e) => {
      clearTimeout(pressTimer.current);
      if (e.touches.length === 2) { gesture.current = { d: dist(e.touches), z: zoomRef.current }; return; }
      if (e.touches.length !== 1) return;
      const p = e.touches[0];
      const last = gesture.current && gesture.current.tap;
      const g = { x: p.clientX, y: p.clientY, at: Date.now(), moved: false, tap: last };
      gesture.current = g;
      pressTimer.current = setTimeout(() => { if (gesture.current === g && !g.moved) { g.long = true; const s = selectedQuote(); startDraft(p.clientX, p.clientY, s && s.quote); } }, 650);
    };
    const move = (e) => {
      const g = gesture.current;
      if (!g) return;
      if (e.touches.length === 2 && g.d) {
        e.preventDefault();
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        zoomTo(g.z * (dist(e.touches) / g.d), cx, cy);
      } else if (e.touches.length === 1 && Math.hypot(e.touches[0].clientX - g.x, e.touches[0].clientY - g.y) > 10) {
        g.moved = true;
        clearTimeout(pressTimer.current);
      }
    };
    const end = (e) => {
      clearTimeout(pressTimer.current);
      const g = gesture.current;
      if (!g || g.d || g.long) { if (!e.touches.length) gesture.current = null; return; }
      const p = e.changedTouches[0];
      const dx = p.clientX - g.x, dy = p.clientY - g.y;
      if (!g.moved) {
        if (g.tap && g.at - g.tap.at < 320 && Math.hypot(p.clientX - g.tap.x, p.clientY - g.tap.y) < 30) {
          e.preventDefault();
          zoomTo(zoomRef.current > 1 ? 1 : 2.2, p.clientX, p.clientY);
          gesture.current = null;
          return;
        }
        gesture.current = { tap: { at: g.at, x: p.clientX, y: p.clientY } };
        return;
      }
      if (zoomRef.current <= 1 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
      gesture.current = null;
    };
    b.addEventListener("wheel", wheel, { passive: false });
    b.addEventListener("touchstart", start, { passive: true });
    b.addEventListener("touchmove", move, { passive: false });
    b.addEventListener("touchend", end, { passive: false });
    return () => { b.removeEventListener("wheel", wheel); b.removeEventListener("touchstart", start); b.removeEventListener("touchmove", move); b.removeEventListener("touchend", end); };
  });

  useEffect(() => {
    if (mode !== "book") return undefined;
    const key = (e) => { const a = document.activeElement; if (a && ["INPUT", "TEXTAREA"].includes(a.tagName)) return; if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const commentButton = () => {
    const s = selectedQuote();
    if (s) { startDraft(s.cx, s.cy, s.quote); return; }
    setPinMode((m) => !m);
  };
  const onSheetClick = (e) => { if (pinMode) startDraft(e.clientX, e.clientY); };
  const onDouble = (e) => { if (pinMode) return; if (window.getSelection) window.getSelection().removeAllRanges(); zoomTo(zoom > 1 ? 1 : 2.2, e.clientX, e.clientY); };
  const saveDraft = async () => {
    if (!draft || !draft.text.trim()) return;
    if (who) localStorage.setItem("qcpad-name", who);
    const r = await api("/api/qc-notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: pick, sheet: sections[page].key, x: draft.x, y: draft.y, quote: draft.quote, text: draft.text, by: who || "QC inspector", role: "QC", notify: draft.notify }) });
    if (r.ok) { setDraft(null); loadNotes(); }
  };
  const delNote = async (n) => { await api(`/api/qc-notes?id=${n.id}`, { method: "DELETE" }); setOpenNote(null); loadNotes(); };

  const options = useMemo(() => {
    const s = q.trim().toLowerCase();
    const all = (list || []).filter((x) => !s || `${x.name} ${x.sub}`.toLowerCase().includes(s));
    return all.slice().sort((a, b) => (asc ? 1 : -1) * String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
  }, [list, q, asc]);
  const o = (data && data.order) || {};
  const picked = data && o.ref === pick;
  const numbered = useMemo(() => notes.slice().reverse().map((n, i) => ({ ...n, no: i + 1 })), [notes]);
  const onPage = page < total ? numbered.filter((n) => n.sheet === sections[page].key) : [];
  const secName = (key) => { const s = TP.SECTIONS.find((x) => x.key === key); return s ? s[lang] || s.en : key; };

  const langBar = (
    <div className="tpp-lang">{L3.map(([kk, l]) => <button type="button" key={kk} onClick={() => setLang(kk)} className={lang === kk ? "on" : ""}>{l}</button>)}</div>
  );
  const font = lang !== "en" ? TP.FONT_I18N : undefined;

  if (mode === "book" && picked) {
    return (
      <div className="tpp-book" data-no-i18n="" lang={lang === "cn" ? "zh-Hans" : lang === "kh" ? "km" : "en"} style={font}>
        <div className="tpp-bar">
          <button type="button" className="tpp-btn" onClick={() => setMode("list")}>‹ {u.back}</button>
          <div className="tpp-title"><b>{o.ref}</b> · {o.style} · {TP.num(o.qty)} {t.L("pcs")}</div>
          <button type="button" className={`tpp-btn${showNotes ? " on" : ""}`} onClick={() => setShowNotes((v) => !v)}>💬 {u.notes} {notes.length}</button>
          {langBar}
        </div>
        <div className="tpp-stage">
          <div className={`tpp-pages${pinMode ? " pinning" : ""}${zoom > 1 ? " zoomed" : ""}`} ref={box}>
            {busy && <div className="tpp-note">{u.loading}</div>}
            {page < total ? (
              <div className="tpp-sheet-wrap" style={{ width: size.w * scale, height: size.h * scale }} onClick={onSheetClick} onDoubleClick={onDouble}>
                <Sheet sec={sections[page]} d={data} t={t} lang={lang} index={TP.SECTIONS.indexOf(sections[page])} total={TP.SECTIONS.length} scale={scale} width={size.sw} sheetRef={sheet} notes={onPage} onMarker={(n) => { setDraft(null); setOpenNote(n); }} />
              </div>
            ) : (
              <div className="tpp-more">
                <h3>{u.more}</h3>
                <p>{u.moreNote}</p>
                <ol start={BOOK.length + 1}>{rest.map((s) => <li key={s.key}>{s[lang] || s.en}{lang !== "en" ? <span> · {s.en}</span> : null}</li>)}</ol>
              </div>
            )}
          </div>
          {pinMode && <div className="tpp-banner">{u.commenting}</div>}
          {draft && (
            <div className="tpp-card">
              <b>{u.add} · {secName(sections[page].key)}</b>
              {draft.quote && <div className="tpp-quote">{u.quote}: “{draft.quote}”</div>}
              <textarea autoFocus rows={3} value={draft.text} placeholder={u.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
              <div className="tpp-row">
                <input value={who} placeholder={u.by} onChange={(e) => setWho(e.target.value)} />
                <label><input type="checkbox" checked={draft.notify} onChange={(e) => setDraft({ ...draft, notify: e.target.checked })} /> {u.notify}</label>
              </div>
              <div className="tpp-row end"><button type="button" className="tpp-btn" onClick={() => setDraft(null)}>{u.cancel}</button><button type="button" className="qs-primary" disabled={!draft.text.trim()} onClick={saveDraft}>{u.save}</button></div>
            </div>
          )}
          {openNote && !draft && (
            <div className="tpp-card">
              <b>#{openNote.no} · {openNote.by} <span className="muted">· {openNote.role} · {when(openNote.at)}</span></b>
              {openNote.quote && <div className="tpp-quote">{u.quote}: “{openNote.quote}”</div>}
              <p>{openNote.text}</p>
              <div className="tpp-row end">{openNote.notify && <span className="tpp-sent">✓ {u.sent}</span>}<button type="button" className="tpp-btn" onClick={() => delNote(openNote)}>{u.del}</button><button type="button" className="tpp-btn" onClick={() => setOpenNote(null)}>✕</button></div>
            </div>
          )}
          {showNotes && (
            <div className="tpp-list-panel">
              <div className="tpp-row"><b>{u.notes} · {o.ref}</b><button type="button" className="tpp-btn" onClick={() => setShowNotes(false)}>✕</button></div>
              {!numbered.length && <p className="muted">{u.none}</p>}
              {numbered.slice().reverse().map((n) => (
                <button type="button" key={n.id} className="tpp-note-row" onClick={() => { const i = sections.findIndex((s) => s.key === n.sheet); if (i >= 0) { setPage(i); setZoom(1); } setShowNotes(false); setOpenNote(n); }}>
                  <span className="tpp-pin static">{n.no}</span>
                  <span className="body"><b>{n.by}</b> <span className="muted">· {secName(n.sheet)} · {when(n.at)}{n.notify ? ` · ✓ ${u.sent}` : ""}</span><br />{n.text}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="tpp-nav">
          <button type="button" className="tpp-btn" disabled={page <= 0} onClick={() => go(-1)}>‹ {t.L("prev")}</button>
          <div className="tpp-dots">
            {[...sections, null].map((s, i) => <button type="button" key={i} aria-label={`page ${i + 1}`} className={i === page ? "on" : ""} onClick={() => { setPage(i); setZoom(1); setDraft(null); setOpenNote(null); }} />)}
            <span className="tpp-count">{Math.min(page + 1, total)} / {total}{page >= total ? " +" : ""}</span>
          </div>
          <button type="button" className={`tpp-btn${pinMode ? " on" : ""}`} disabled={page >= total} onClick={commentButton}>💬 {u.comment}</button>
          <div className="tpp-zoom">
            <button type="button" className="tpp-btn" onClick={() => zoomTo(zoom / 1.4)} disabled={zoom <= 1}>−</button>
            <button type="button" className="tpp-btn" onClick={() => { setZoom(1); if (box.current) box.current.scrollTo({ top: 0, left: 0 }); }}>{u.fit} {Math.round(zoom * 100)}%</button>
            <button type="button" className="tpp-btn" onClick={() => zoomTo(zoom * 1.4)} disabled={zoom >= ZMAX}>+</button>
          </div>
          <button type="button" className="tpp-btn" disabled={page >= total} onClick={() => go(1)}>{t.L("next")} ›</button>
        </div>
        <div className="tpp-hint">{u.tip}</div>
      </div>
    );
  }

  return (
    <div className="tpp-list" data-no-i18n="" style={font}>
      <div className="tpp-bar">
        <input className="tpp-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={u.search} />
        <button type="button" className="tpp-btn" onClick={() => setAsc((a) => !a)}>{u.sort} {asc ? "↑" : "↓"}</button>
        {langBar}
      </div>
      {error && <p className="qs-error">{error}</p>}
      {picked && (
        <div className="tpp-picked">
          <div>
            <div className="tpp-ref">{o.ref}</div>
            <div className="tpp-kv"><span>{u.style}</span>{o.style}{o.customer_style ? ` · ${o.customer_style}` : ""}</div>
            <div className="tpp-kv"><span>{u.qty}</span>{TP.num(o.qty)} {t.L("pcs")} · <span>{u.buyer}</span>{o.customer} · <span>{u.po}</span>{o.buyer_po || "—"} · <span>{u.exf}</span>{o.ex_factory || "—"}</div>
          </div>
          <button type="button" className="qs-primary" onClick={() => { setPage(0); setZoom(1); setMode("book"); }}>{u.view} ›</button>
        </div>
      )}
      {!picked && <p className="tpp-note">{busy ? u.loading : u.pick}</p>}
      <div className="tpp-orders">
        {list === null && <div className="tpp-note">{u.loading}</div>}
        {options.map((x) => (
          <button type="button" key={x.id} onClick={() => setPick(x.id)} className={`tpp-order${pick === x.id ? " on" : ""}`}>
            <i className={x.tone} />
            <b>{x.name}</b>
            <span className="sub">{x.sub}</span>
            <span className="cnt">{x.count}/{x.of}</span>
          </button>
        ))}
      </div>
      <div className="tpp-hint">{options.length} {u.orders}</div>
    </div>
  );
}
