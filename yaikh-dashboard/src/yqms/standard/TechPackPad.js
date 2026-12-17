// YQMS → Pre Production → QC File → "Tech-pack" tab: the factory-floor (pad) view of the YPI tech-pack.
// Same data as YPI → Tech-pack (M1 /sim/view {module:"ypi", view:"techpack", pick, lang}) and the same
// sheet renderers (ypi/TechPack.js → TP), shown like a book: one A4 sheet at a time scaled to the pad,
// swipe / prev / next, page indicator, tap or +/− to zoom. EN / 中文 / ខ្មែរ. Simulated factory, invented names.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { TP } from "../../ypi/TechPack";

const BOOK = ["spec", "qty", "chart", "measure"]; // the first 4 sheets on the pad; the rest stay on YPI
const A4W = 794; // A4 at 96 dpi
const A4H = 1123;
const L3 = [["en", "EN"], ["cn", "中文"], ["kh", "ខ្មែរ"]];
const UIX = {
  en: { orders: "Orders", search: "Search YA… order no", sort: "Order no", view: "View tech-pack", pick: "Pick an order to view its tech-pack.", back: "Orders", more: "More sheets on YPI", moreNote: "These sheets are available on the computer in YPI → Tech-pack.", loading: "Loading…", qty: "Qty", buyer: "Buyer", po: "PO", style: "Style", exf: "Ex-factory", unavailable: "Tech-pack data is unavailable right now. Please try again in a moment.", tap: "Tap the page to zoom · swipe for next page" },
  cn: { orders: "订单", search: "搜索 YA… 订单号", sort: "订单号", view: "查看制单", pick: "请选择订单查看制单。", back: "订单", more: "其他表格在 YPI", moreNote: "这些表格可在电脑 YPI → 制单 中查看。", loading: "加载中…", qty: "数量", buyer: "客户", po: "PO", style: "款式", exf: "出厂", unavailable: "制单数据暂时无法读取，请稍后再试。", tap: "点击页面放大 · 左右滑动翻页" },
  kh: { orders: "បញ្ជាទិញ", search: "ស្វែងរកលេខ YA…", sort: "លេខបញ្ជាទិញ", view: "មើលឯកសារបច្ចេកទេស", pick: "ជ្រើសបញ្ជាទិញ ដើម្បីមើលឯកសារបច្ចេកទេស។", back: "បញ្ជាទិញ", more: "សន្លឹកផ្សេងទៀតនៅ YPI", moreNote: "សន្លឹកទាំងនេះមាននៅលើកុំព្យូទ័រ YPI → Tech-pack។", loading: "កំពុងផ្ទុក…", qty: "បរិមាណ", buyer: "អ្នកទិញ", po: "PO", style: "ម៉ូដ", exf: "ចេញពីរោងចក្រ", unavailable: "មិនអាចទាញទិន្នន័យបានទេ។ សូមព្យាយាមម្ដងទៀត។", tap: "ចុចលើទំព័រ ដើម្បីពង្រីក · អូសទៅទំព័របន្ទាប់" },
};

export async function loadTechPack(pick, lang) {
  const r = await fetch(`${TP.API}/sim/view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module: "ypi", view: "techpack", pick: pick || undefined, lang: lang && lang !== "en" ? lang : undefined }) });
  const j = await r.json();
  if (!r.ok || !j.ok) throw new Error(j.error || "unavailable");
  return j;
}

function Sheet({ sec, d, t, lang, index, total, boxRef, zoom, onTap }) {
  const R = TP.RENDER[sec.key];
  const o = d.order || {};
  const ref = useRef(null);
  const [dim, setDim] = useState({ fit: 0.6, w: A4W, h: A4H });
  // Fit the sheet's real size (layout px, so CSS zoom / transforms on the page don't matter) to the pad width.
  const measure = useCallback(() => {
    const box = boxRef.current, el = ref.current;
    if (!box || !el) return;
    const w = Math.max(A4W, el.scrollWidth), h = Math.max(A4H, el.scrollHeight);
    const fit = Math.max(0.25, (box.clientWidth - 6) / w);
    setDim((p) => (Math.abs(p.fit - fit) < 0.002 && p.w === w && p.h === h ? p : { fit, w, h }));
  }, [boxRef]);
  useLayoutEffect(() => { measure(); });
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [measure, boxRef]);
  const scale = dim.fit * zoom;
  return (
    <div className="tpp-sheet-wrap" style={{ width: dim.w * scale, height: dim.h * scale }} onClick={onTap}>
      <div ref={ref} className="tpp-sheet" style={{ width: dim.w, minHeight: A4H, transform: `scale(${scale})` }}>
        <div className="flex items-center gap-2 px-3 pt-2 text-[10px] text-slate-500">
          <span className="font-black tracking-wider text-slate-700">{index + 1}. {sec[lang] || sec.en}</span>
          {lang !== "en" && <span>· {sec.en}</span>}
          <span className="ml-auto">{t.page} {index + 1} / {total} · {o.ref || ""} · {t.L("simulated factory — invented names")}</span>
        </div>
        <div className="px-3 pb-3 pt-1"><div className="border border-slate-400"><R d={d} t={t} /></div></div>
      </div>
    </div>
  );
}

export default function TechPackPad({ lang, setLang, onPicked }) {
  const [list, setList] = useState(null);
  const [pick, setPick] = useState("");
  const [data, setData] = useState(null);
  const [mode, setMode] = useState("list"); // list | book
  const [q, setQ] = useState("");
  const [asc, setAsc] = useState(true);
  const [page, setPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const box = useRef(null);
  const touch = useRef(null);
  const u = UIX[lang] || UIX.en;
  const t = useMemo(() => ({ ...(TP.T[lang] || TP.T.en), L: TP.tr(lang), F: TP.FMT[lang] || TP.FMT.en }), [lang]);
  const sections = useMemo(() => BOOK.map((k) => TP.SECTIONS.find((s) => s.key === k)), []);
  const rest = useMemo(() => TP.SECTIONS.filter((s) => !BOOK.includes(s.key)), []);
  const total = sections.length;

  // the order list (first call, no pick)
  useEffect(() => { loadTechPack("", "en").then((j) => setList((j.picker && j.picker.options) || [])).catch(() => setError(u.unavailable)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the picked order in the chosen language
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

  const go = (n) => { setPage((p) => Math.min(total, Math.max(0, p + n))); setZoom(1); if (box.current) box.current.scrollTo({ top: 0, left: 0 }); };
  const onTouchStart = (e) => { if (e.touches.length === 1) touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e) => {
    const s = touch.current; touch.current = null;
    if (!s || zoom > 1) return;
    const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };
  useEffect(() => {
    if (mode !== "book") return undefined;
    const k = (e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const options = useMemo(() => {
    const s = q.trim().toLowerCase();
    const all = (list || []).filter((x) => !s || `${x.name} ${x.sub}`.toLowerCase().includes(s));
    return all.slice().sort((a, b) => (asc ? 1 : -1) * String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
  }, [list, q, asc]);
  const o = (data && data.order) || {};
  const picked = data && o.ref === pick;

  const langBar = (
    <div className="tpp-lang">{L3.map(([k, l]) => <button type="button" key={k} onClick={() => setLang(k)} className={lang === k ? "on" : ""}>{l}</button>)}</div>
  );

  if (mode === "book" && picked) {
    return (
      <div className="tpp-book" lang={lang === "cn" ? "zh-Hans" : lang === "kh" ? "km" : "en"} style={lang !== "en" ? TP.FONT_I18N : undefined}>
        <div className="tpp-bar">
          <button type="button" className="tpp-btn" onClick={() => setMode("list")}>‹ {u.back}</button>
          <div className="tpp-title"><b>{o.ref}</b> · {o.style} · {TP.num(o.qty)} {t.L("pcs")}</div>
          {langBar}
        </div>
        <div className="tpp-pages" ref={box} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {busy && <div className="tpp-note">{u.loading}</div>}
          {page < total ? (
            <Sheet sec={sections[page]} d={data} t={t} lang={lang} index={TP.SECTIONS.indexOf(sections[page])} total={TP.SECTIONS.length} boxRef={box} zoom={zoom} onTap={() => setZoom((z) => (z > 1 ? 1 : 1.8))} />
          ) : (
            <div className="tpp-more">
              <h3>{u.more}</h3>
              <p>{u.moreNote}</p>
              <ol start={BOOK.length + 1}>{rest.map((s) => <li key={s.key}>{s[lang] || s.en}{lang !== "en" ? <span> · {s.en}</span> : null}</li>)}</ol>
            </div>
          )}
        </div>
        <div className="tpp-nav">
          <button type="button" className="tpp-btn" disabled={page <= 0} onClick={() => go(-1)}>‹ {t.L("prev")}</button>
          <div className="tpp-dots">
            {[...sections, null].map((s, i) => <button type="button" key={i} aria-label={`page ${i + 1}`} className={i === page ? "on" : ""} onClick={() => { setPage(i); setZoom(1); }} />)}
            <span className="tpp-count">{Math.min(page + 1, total)} / {total}{page >= total ? " +" : ""}</span>
          </div>
          <div className="tpp-zoom">
            <button type="button" className="tpp-btn" onClick={() => setZoom((z) => Math.max(1, +(z - 0.4).toFixed(1)))} disabled={zoom <= 1}>−</button>
            <span>{Math.round(zoom * 100)}%</span>
            <button type="button" className="tpp-btn" onClick={() => setZoom((z) => Math.min(3, +(z + 0.4).toFixed(1)))}>+</button>
          </div>
          <button type="button" className="tpp-btn" disabled={page >= total} onClick={() => go(1)}>{t.L("next")} ›</button>
        </div>
        <div className="tpp-hint">{u.tap}</div>
      </div>
    );
  }

  return (
    <div className="tpp-list" style={lang !== "en" ? TP.FONT_I18N : undefined}>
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
