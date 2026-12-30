// CE v2 · Standard Time — Operation Library, IE Master Catalog & Taxonomy and
// the GSD Code Master, laid out like the CE Dashboard V2 screens. Training demo: TEST FACTORY CO LTD,
// every op, study and code is made up; changes live only in this browser tab (nothing is stored).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { TwoHandChart } from "./TwoHand";
import { usePaPageContext } from "../../chatbot/page-context";
import { useNavigate } from "react-router-dom";
import { Search, Pencil, Trash2, PlayCircle, GalleryVertical, Table2, ListTree } from "lucide-react";
import { h, Shell, Card, Btn, Input, Select, Table, Modal, useToast, IE_TEAM, MACHINES, rnd, fmt, today } from "./kit";
import { FABRICS, TBD, lib, useLib, newOp, nextCode as nextOpCode, areaOf, resetSetup } from "./opStore";
import { DEPTS, STYLES, catsOf, deptId, firstDept, isShown, useSetup } from "./setup";
import { LibSetup } from "./LibSetup";
import { Towers, OpCard, LineNames, inOrder, forStyle, stylesOf } from "./OpTowers";

const OV = "/dashboard/ce/operation-video";
const SEAMS = ["Flatlock seam", "Overlock seam (4-thread)", "Single needle lockstitch seam", "Double needle lockstitch seam", "Bound seam", "French seam"];
// AI / studied SMV against the IE standard: + = slower than the standard
const GTONE = { violet: "bg-violet-600", emerald: "bg-emerald-600", orange: "bg-orange-500" };
// column header with its group on top: IE STANDARD (given by IE) · AI ANALYSIS (from the video) · COMPARE
const GH = (grp, tone, label) => h("div", { className: "leading-tight" }, h("div", { className: "mb-0.5 inline-block rounded px-1 text-[8.5px] font-bold tracking-wide text-white " + GTONE[tone] }, grp), h("div", null, label));
export const vsStd = (r) => (r.smv && r.std ? ((r.smv - r.std) / r.std) * 100 : null);
const VsChip = ({ d }) => {
  if (d == null) return h("span", { className: "text-gray-400" }, "-");
  const a = Math.abs(d), t = a <= 5 ? "bg-emerald-50 text-emerald-700 border-emerald-200" : d < 0 ? "bg-sky-50 text-sky-700 border-sky-200" : a <= 15 ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-red-50 text-red-700 border-red-200";
  return h("div", { className: "leading-tight" }, h("span", { className: "inline-block rounded border px-1.5 font-mono text-[11.5px] font-bold whitespace-nowrap " + t }, (d > 0 ? "+" : "") + fmt(d, 1) + "%"),
    h("div", { className: "text-[10px] text-gray-500 whitespace-nowrap" }, a <= 5 ? "on standard" : d > 0 ? "slower than standard" : "faster than standard"));
};
// the live demo data, shared with the CE PA (chatbot/CE-PA/ce-pa.js) so its answers match the screen
// The records come from opStore (the Operation Master, in Product Development): every department's operations, studied
// from video on the sewing line and timed by hand elsewhere.
let MASTER_NOW = null, GSD_NOW = null;
const pagePing = () => { try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const ceStd = () => ({ lib: lib(), master: MASTER_NOW || (MASTER_NOW = seedMaster()), gsd: GSD_NOW || (GSD_NOW = GSD.slice()), cats: CATDEF });

let LAST = { view: "towers", dept: "Sewing", cat: "", style: "", op: "TF-OP-0058" }; // where the user was, while the tab is open
// the space the page really has (the PA panel takes some of the window)
const useWidth = () => { const ref = useRef(null), [w, set] = useState(() => window.innerWidth); useEffect(() => { const el = ref.current; if (!el || !window.ResizeObserver) return undefined; const o = new ResizeObserver(() => set(el.clientWidth)); o.observe(el); return () => o.disconnect(); }, []); return [ref, w]; };
// the height left under an element, down to the end of the window
const useRoom = (dep) => { const ref = useRef(null), [room, set] = useState(560); useLayoutEffect(() => { const el = ref.current; if (!el) return undefined;
  const see = () => set(Math.round(window.innerHeight - el.getBoundingClientRect().top - window.scrollY)); see(); window.addEventListener("resize", see); const o = window.ResizeObserver ? new ResizeObserver(see) : null; if (o) o.observe(document.body);
  return () => { window.removeEventListener("resize", see); if (o) o.disconnect(); }; }, [dep]); return [ref, room]; };
export const StdTimeLibrary = () => {
  const navigate = useNavigate(), [space, width] = useWidth(), size = width < 640 ? "phone" : width < 900 ? "mid" : "full", beside = width >= 1300, roomy = width >= 1700;
  const [toast, toastNode] = useToast();
  const [rows, setRows] = useLib();
  const [q, setQ] = useState(""), [at, setAt] = useState(LAST);
  const go = (p) => setAt((x) => (LAST = { ...x, ...p }));
  // the lists come from IE Master Settings: a department or a style that is no longer there is not chosen any more
  const { view, op } = at, dept = DEPTS.includes(at.dept) ? at.dept : at.dept ? firstDept() : "", style = at.style && !stylesOf(rows).includes(at.style) ? "" : at.style;
  const [under, room] = useRoom(width), tall = Math.max(440, room - 132); // the towers go down to the end of the window
  const [lines, setLines] = useState(80); // the table draws more lines as it is scrolled
  const setDept = (d) => go({ dept: d, cat: "" }); // each department has its own kinds of work
  const [modal, setModal] = useState(null);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = useMemo(() => inOrder((words.length ? rows.filter((r) => { const t = [r.code, r.op, r.km, r.zh, r.garment, r.machine, r.part, r.cat, r.dept].join(" ").toLowerCase(); return words.every((w) => t.includes(w)); }) : rows).filter(isShown)), [rows, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const styles = useMemo(() => stylesOf(rows), [rows]);
  const cats = useMemo(() => { const used = [...new Set(found.filter((r) => !dept || r.dept === dept).map((r) => r.cat))], own = dept ? catsOf(dept).filter((c) => c !== "Other") : []; return [...own, ...used.filter((c) => !own.includes(c))]; }, [found, dept]), cat = cats.includes(at.cat) ? at.cat : "";
  const shown = found.filter((r) => (!dept || r.dept === dept) && (!cat || r.cat === cat) && forStyle(r, style));
  const one = shown.find((r) => r.id === op) || shown[0] || null;
  useEffect(() => { setLines(80); }, [q, dept, cat, style, view]);
  // a search looks in every department and style; the towers then narrow it down
  const search = (v) => { if (v.trim() && !q.trim()) go({ dept: "", cat: "", style: "" }); setQ(v); };
  const toggle = (id) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, sel: !r.sel } : r)));
  const allSel = shown.length > 0 && shown.every((r) => r.sel);
  const studied = shown.filter((r) => r.smv != null), onStd = studied.filter((r) => Math.abs(vsStd(r)) <= 5).length, picked = rows.filter((r) => r.sel && r.videos > 0).length;
  const analyse = () => { if (!picked) toast("Pick operations that have videos first."); else navigate(OV + "/analysis"); };
  usePaPageContext({ page: "Operation Library", section: one ? one.code : "", summary: `${dept || "All departments"}, ${cat || "all categories"}, ${style || "all styles"}: ${shown.length} operations.` + (one ? ` On screen: ${one.code} ${one.op}, ${one.dept}, ${one.cat}, IE standard ${one.std ? fmt(one.std * 60, 1) + " s" : "not set"}, measured ${one.smv ? fmt(one.smv * 60, 1) + " s" : "not timed yet"}.` : "") });
  const tab = (k, I, label) => h("button", { type: "button", "aria-pressed": view === k, onClick: () => go({ view: k }), className: "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold " + (view === k ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900") }, h(I, { size: 15 }), h("span", null, label));

  return h(Shell, { km: "បណ្ណាល័យប្រតិបត្តិការ", title: "Operation Library", wide: true },
    toastNode,
    h("div", { ref: space, className: "max-w-none mx-auto" },
      h("div", { className: "flex flex-wrap items-center gap-2 mb-3" },
        h("div", { className: "flex items-center rounded-xl border border-gray-300 bg-white pl-3 pr-1 w-full sm:w-80" }, h(Search, { size: 15, className: "text-gray-400" }),
          h("input", { value: q, onChange: (e) => search(e.target.value), "aria-label": "Search", placeholder: "Search code, name, machine or style…", className: "px-2 py-2 text-[13px] outline-none flex-1 min-w-0 bg-transparent" }),
          q && h("button", { type: "button", onClick: () => setQ(""), "aria-label": "Clear", className: "px-2 text-[16px] leading-none text-gray-400 hover:text-gray-700" }, "×")),
        h("div", { className: "flex rounded-xl bg-gray-200/70 p-1" }, tab("towers", GalleryVertical, "Towers"), tab("table", Table2, "Table")),
        h("span", { className: "flex flex-wrap items-baseline gap-x-5 gap-y-1 px-1 text-[12px] text-gray-500" },
          [["Operations", shown.length.toLocaleString("en-US"), "text-gray-900"], ["Timed", studied.length.toLocaleString("en-US"), "text-emerald-700"], ["Pending AI", (shown.length - studied.length).toLocaleString("en-US"), "text-orange-600"], ["On standard", studied.length ? Math.round((onStd / studied.length) * 100) + "%" : "–", "text-violet-700"]].map(([l, v, c]) => h("span", { key: l, className: "whitespace-nowrap" }, h("b", { "data-no-i18n": true, className: "mr-1 text-[18px] tabular-nums " + c }, v), h("span", null, l)))),
        h("span", { className: "ml-auto flex gap-2" },
          h("button", { onClick: analyse, className: "rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-[12.5px] font-semibold text-violet-800 hover:bg-violet-100" }, h("span", null, "Analyse Videos"), picked ? h("span", { "data-no-i18n": true, className: "ml-1.5 rounded-full bg-violet-600 px-1.5 text-[11px] text-white" }, picked) : null),
          h("button", { onClick: () => setModal({ kind: "add" }), className: "rounded-xl bg-blue-600 px-3 py-2 text-[12.5px] font-semibold text-white hover:bg-blue-700" }, "+ Add Standard Time"))),
      h("div", { ref: under }),
      view === "towers" && h("div", { className: "grid items-stretch gap-3", style: { gridTemplateColumns: beside ? "minmax(0,1fr) " + (roomy ? 480 : 320) + "px" : "minmax(0,1fr)" } },
        h(Towers, { rows: found, cats, styles, dept, cat, style, op: one ? one.id : "", size, roomy, height: beside ? tall : Math.max(360, Math.round(window.innerHeight * 0.6)), setDept, setCat: (c) => go({ cat: c }), setStyle: (g) => go({ style: g }), setOp: (id) => go({ op: id }) }),
        one ? h(OpCard, { r: one, height: beside ? tall + 38 : undefined, slim: beside && !roomy, clip: AI_CLIPS[one.code] ? PUB + "/cv/ie/" + AI_CLIPS[one.code][0] + ".jpg" : null, onAi: () => setModal({ kind: "ai", row: one }), onStudy: () => setModal({ kind: "study", row: one }), onEdit: () => setModal({ kind: "edit", row: one }), onDelete: () => setModal({ kind: "del", row: one }), onTick: () => toggle(one.id), onVideos: () => navigate(OV + "/analysis") }) : null),
      view === "table" && h("div", { className: "mb-2 flex flex-wrap gap-2" },
        h(Select, { value: dept, onChange: setDept, options: [{ value: "", label: "All Departments" }, ...DEPTS] }), h(Select, { value: cat, onChange: (c) => go({ cat: c }), options: [{ value: "", label: "All Categories" }, ...cats] }), h(Select, { value: style, onChange: (g) => go({ style: g }), options: [{ value: "", label: "All styles" }, ...styles] })),
      view === "table" && h(Card, { pad: false },
        h(Table, {
          dense: true, rows: shown.slice(0, lines), height: tall - 8, onEnd: lines < shown.length ? () => setLines((n) => n + 120) : undefined,
          cols: [
            { key: "sel", label: h("input", { type: "checkbox", checked: allSel, onChange: () => { const on = new Set(shown); setRows((rs) => rs.map((r) => (on.has(r) ? { ...r, sel: !allSel } : r))); } }), render: (r) => h("input", { type: "checkbox", checked: r.sel, onChange: () => toggle(r.id) }) },
            { key: "code", label: "Op Code", render: (r) => h("span", { className: "rounded-md bg-blue-50 px-2 py-0.5 whitespace-nowrap font-mono text-[12px] font-bold text-blue-700" }, r.code) },
            { key: "op", label: "Operation", render: (r) => h("div", { className: "w-[540px]" }, h(LineNames, { r })) },
            { key: "dept", label: "Department" }, { key: "cat", label: "Category" }, { key: "garment", label: "Style", render: (r) => h("span", { className: "whitespace-nowrap" }, r.garment || "All styles") },
            { key: "machine", label: "Machine", render: (r) => h("div", { className: "w-40 truncate", title: r.machine }, r.machine || "-") },
            { key: "freq", label: "Freq.", render: (r) => h("span", { className: "text-gray-500" }, "x" + r.freq) },
            // ── IE STANDARD (given by IE: GSD / PTS) ──
            { key: "std", label: GH("IE STANDARD", "violet", "Std SAM"), render: (r) => (r.std ? h("div", { className: "leading-tight" }, h("span", { className: "rounded bg-violet-50 px-1.5 font-mono font-bold text-violet-700 whitespace-nowrap" }, fmt(r.std, 4) + " min"), h("div", { className: "text-[10px] text-gray-400" }, fmt(r.std * 60, 1) + " s / piece")) : h("span", { className: "text-[11px] text-gray-400" }, "not set")) },
            { key: "stdph", label: GH("IE STANDARD", "violet", "Std P/H"), render: (r) => (r.std ? h("span", { className: "rounded bg-violet-50 px-1.5 font-mono font-semibold text-violet-700" }, fmt(60 / r.std, 1)) : "-") },
            // ── AI ANALYSIS (measured from the worker's video) ──
            { key: "cycles", label: GH("AI ANALYSIS", "emerald", "Obs #"), render: (r) => (r.cycles ? h("span", { className: "rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 whitespace-nowrap" }, r.cycles + " cycles") : "-") },
            { key: "obs", label: GH("AI ANALYSIS", "emerald", "Obs. Time"), render: (r) => (r.obs ? h("div", { className: "leading-tight" }, h("span", { className: "rounded bg-sky-50 px-1.5 font-mono font-semibold text-sky-800 whitespace-nowrap" }, fmt(r.obs, 4) + " min"), h("div", { className: "text-[10px] text-gray-400" }, fmt(r.obs * 60, 1) + "s")) : "-") },
            { key: "allow", label: GH("AI ANALYSIS", "emerald", "Allow%"), render: (r) => (r.allow ? r.allow + "%" : "-") },
            { key: "smv", label: GH("AI ANALYSIS", "emerald", "AI SMV"), render: (r) => (r.smv ? h("div", { className: "leading-tight" }, h("span", { className: "rounded bg-emerald-50 px-1.5 font-mono font-bold text-emerald-700 whitespace-nowrap" }, fmt(r.smv, 4) + " min"), h("div", { className: "text-[10px] text-gray-400 whitespace-nowrap" }, fmt(r.smv * 60, 1) + " s · " + (r.ai ? "⚡ AI Study" : "⏱ Manual"))) : h("span", { className: "rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500 whitespace-nowrap" }, "Pending AI")) },
            { key: "pph", label: GH("AI ANALYSIS", "emerald", "AI P/H"), render: (r) => (r.pph ? h("span", { className: "rounded bg-amber-50 px-1.5 font-mono font-semibold text-amber-700" }, fmt(r.pph, 1)) : "-") },
            // ── COMPARE (AI result against the IE standard) ──
            { key: "diff", label: GH("COMPARE", "orange", "Diff / piece"), render: (r) => (r.smv && r.std ? h("span", { className: "font-mono font-semibold whitespace-nowrap " + (r.smv > r.std ? "text-red-600" : "text-emerald-600") }, (r.smv > r.std ? "+" : "") + fmt((r.smv - r.std) * 60, 1) + " s") : "-") },
            { key: "eff", label: GH("COMPARE", "orange", "Efficiency"), render: (r) => (r.smv && r.std ? h("span", { className: "font-mono font-bold " + (r.std / r.smv >= 0.95 ? "text-emerald-600" : r.std / r.smv >= 0.85 ? "text-amber-600" : "text-red-600") }, Math.round((r.std / r.smv) * 100) + "%") : "-") },
            { key: "vs", label: GH("COMPARE", "orange", "Result"), render: (r) => h(VsChip, { d: vsStd(r) }) },
            { key: "date", label: "Date", render: (r) => (r.date ? h("span", { className: "whitespace-nowrap" }, h("span", { className: "text-emerald-500" }, "● "), r.date) : "-") },
            { key: "video", label: "Video", render: (r) => h("button", { onClick: () => navigate(OV + "/analysis"), className: "inline-flex items-center gap-0.5 text-blue-600", title: "Open in AI Motion" }, h(PlayCircle, { size: 16 }), r.videos > 1 ? h("span", { className: "text-[10px]" }, "+" + (r.videos - 1)) : null) },
            { key: "act", label: "Action", render: (r) => h("div", { className: "flex gap-1" },
              h("button", { onClick: () => setModal({ kind: r.hand ? "study" : "ai", row: r }), className: "rounded-md bg-violet-600 px-2 py-1 text-[11px] font-semibold text-white leading-tight whitespace-nowrap" }, r.hand ? "Time study" : "AI Study"),
              h("button", { onClick: () => setModal({ kind: "edit", row: r }), className: "rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white" }, "Edit"),
              h("button", { onClick: () => setModal({ kind: "del", row: r }), className: "rounded-md bg-red-500 px-2 py-1 text-[11px] font-semibold text-white" }, "Delete")) },
          ],
        })),
      h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Training demo — TEST FACTORY CO LTD; changes are kept only until you leave the page.")),
    modal && (modal.kind === "add" || modal.kind === "edit") && h(OpForm, { row: modal.row, rows, dept, cat, garment: style, onClose: () => setModal(null), onSave: (o) => {
      setRows((rs) => (modal.row ? rs.map((r) => (r.id === modal.row.id ? editOf(r, o) : r)) : [newOp({ ...o, ...forMaster(o), hand: deptId(o.dept) !== "Sewing" }), ...rs]));
      if (!modal.row) setQ(""); go({ dept: o.dept || firstDept(), cat: "", style: "", op: modal.row ? modal.row.id : o.code }); setModal(null); toast(modal.row ? "Operation updated (demo)" : "Operation " + o.code + " added (demo)"); } }),
    modal && modal.kind === "ai" && h(AiStudy, { row: modal.row, onClose: () => setModal(null), onManual: () => setModal({ kind: "study", row: modal.row }) }),
    modal && modal.kind === "study" && h(StudyForm, { row: modal.row, onClose: () => setModal(null), onSave: (s) => {
      setRows((rs) => rs.map((r) => (r.id === modal.row.id ? { ...r, ...s, date: today(), ai: false } : r))); setModal(null); toast("Measurement saved — previous study archived (demo)"); } }),
    h(Modal, { open: !!modal && modal.kind === "del", onClose: () => setModal(null), title: "Delete operation" },
      modal && modal.row && h("div", { className: "text-[13px]" }, "Delete ", h("b", null, modal.row.code + " " + modal.row.op), "? Its studies and video links go with it.",
        h("div", { className: "mt-4 flex justify-end gap-2" }, h(Btn, { onClick: () => setModal(null) }, "Cancel"), h(Btn, { tone: "red", onClick: () => { setRows((rs) => rs.filter((r) => r.id !== modal.row.id)); setModal(null); toast("Deleted from the demo list"); } }, "Delete")))));
};

const Field = ({ label, opt, children, extra }) => h("label", { className: "block text-[12px]" }, h("div", { className: "mb-0.5 flex items-center justify-between font-semibold text-gray-700" }, h("span", null, label, opt ? h("i", { className: "font-normal text-gray-400" }, " (optional)") : h("span", { className: "text-red-500" }, " *")), extra || null), children);

// what this form leaves empty must not wipe the Operation Master's own fields
const forMaster = (o) => ({ dept: o.dept || firstDept(), area: areaOf(o.dept), fabric: o.fabric || TBD, mc: (MACHINES.find((m) => m.name === o.machine) || {}).code || "" });
const editOf = (r, o) => ({ ...r, ...o, dept: o.dept || r.dept, area: o.dept && o.dept !== r.dept ? areaOf(o.dept) : r.area, fabric: o.fabric || r.fabric, method: o.method || r.method, seam: o.seam || r.seam, mc: o.machine === r.machine ? r.mc : forMaster(o).mc, garment: o.garment });
const OpForm = ({ row, rows, dept, cat, garment, onClose, onSave }) => {
  const [f, setF] = useState(row ? { code: row.code, op: row.op, km: row.km || "", zh: row.zh || "", cat: row.cat, dept: row.dept, garment: row.garment, machine: row.machine || "", fabric: "", seam: "", freq: row.freq, method: "", std: row.std || "" } : { code: nextOpCode(rows, dept || firstDept()), op: "", km: "", zh: "", cat: dept && cat ? cat : "", dept: dept || firstDept(), garment: garment || "", machine: "", fabric: "", seam: "", freq: 1, method: "", std: "" });
  // a new department brings its own kinds of work and, for a new operation, its own code
  const setDept = (d) => setF((x) => ({ ...x, dept: d, cat: catsOf(d).includes(x.cat) ? x.cat : "", code: !row && x.code === nextOpCode(rows, x.dept) ? nextOpCode(rows, d) : x.code }));
  const twin = rows.some((r) => r !== row && r.code === f.code);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v && v.target ? v.target.value : v }));
  const sel = (k, opts) => h(Select, { value: f[k], onChange: set(k), className: "w-full", options: [{ value: "", label: "Select" }, ...opts] });
  const plus = h("span", { className: "text-[10px] font-normal text-blue-600" }, "+ Settings");
  return h(Modal, { open: true, onClose, title: (row ? "✎ Edit" : "+ Add") + " Operation", width: 520 },
    h("div", { className: "space-y-3" },
      h("div", { className: "grid grid-cols-2 gap-3" }, h(Field, { label: "Op Code" }, h(Input, { value: f.code, onChange: set("code"), className: "font-mono font-bold" }), twin && h("span", { className: "text-[11.5px] text-red-600" }, "This code is already used.")), h(Field, { label: "English Name" }, h(Input, { value: f.op, onChange: set("op"), placeholder: "e.g. Attach Collar" })), h(Field, { label: "Khmer Name", opt: true }, h(Input, { value: f.km, onChange: set("km") })), h(Field, { label: "Chinese Name", opt: true }, h(Input, { value: f.zh, onChange: set("zh") }))),
      h("div", { className: "grid grid-cols-3 gap-3" }, h(Field, { label: "Department" }, h(Select, { value: f.dept, onChange: setDept, className: "w-full", options: DEPTS.includes(f.dept) ? DEPTS : [f.dept, ...DEPTS] })), h(Field, { label: "Category", opt: true }, sel("cat", catsOf(f.dept).concat(f.cat && !catsOf(f.dept).includes(f.cat) ? [f.cat] : []))), h(Field, { label: "Style", opt: true }, h(Select, { value: f.garment, onChange: set("garment"), className: "w-full", options: [{ value: "", label: "All styles" }, ...STYLES.concat(f.garment && !STYLES.includes(f.garment) ? [f.garment] : [])] }))),
      h("div", { className: "grid grid-cols-3 gap-3" }, h(Field, { label: "Machine", opt: true, extra: plus }, sel("machine", MASTER.machines.map((m) => m.name).concat(f.machine && !MASTER.machines.some((m) => m.name === f.machine) ? [f.machine] : []))), h(Field, { label: "Fabric Type", opt: true, extra: plus }, sel("fabric", FABRICS)), h(Field, { label: "Seam Type", opt: true, extra: plus }, sel("seam", SEAMS))),
      h("div", { className: "grid grid-cols-3 gap-3" }, h(Field, { label: "Frequency / Garment", opt: true }, h(Input, { type: "number", value: f.freq, onChange: set("freq") })),
        h(Field, { label: "IE Standard SAM (min)", opt: true }, h(Input, { type: "number", step: "0.0001", min: 0, value: f.std, onChange: set("std"), className: "font-mono" })),
        h("div", { className: "col-span-1" }, h(Field, { label: "Videos (select multiple)", opt: true }, h("div", { className: "rounded-md border border-gray-300 px-2 py-1.5 text-[12px] text-gray-500" }, "Videos come from AI Motion / the IE phone app in the factory — not in the training demo.")))),
      h(Field, { label: "Method Description", opt: true }, h("textarea", { value: f.method, onChange: set("method"), rows: 2, placeholder: "Describe the exact method / conditions…", className: "w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-[13px]" })),
      h("div", { className: "grid grid-cols-2 gap-2 pt-1" }, h(Btn, { onClick: onClose }, "Cancel"), h("button", { disabled: !f.code || !f.op || twin, onClick: () => onSave({ ...f, cat: f.cat || "Other", freq: Number(f.freq) || 1, std: Number(f.std) > 0 ? Number(f.std) : null }), className: "rounded-md bg-blue-600 py-2 text-[13px] font-semibold text-white disabled:opacity-40" }, "Save Operation"))));
};


// AI Study (Gamini 2026-12-24): the operation's station video beside the Two-Handed Process Chart that the hand tracker
// measured on it (the engine's saved study, /cv/ie/IE*.study.json, as in AI Motion Analysis). A row plays its moment.
const PUB = process.env.PUBLIC_URL || "";
export const AI_CLIPS = { "TF-OP-0058": ["IE19", "IE20"], "TF-OP-0061": ["IE17"], "TF-OP-0064": ["IE21"] };
export const AiStudy = ({ row, onClose, onManual }) => {
  const clips = AI_CLIPS[row.code] || [];
  const [clip, setClip] = useState(clips[0] || null);
  const [study, setStudy] = useState(null);
  const [err, setErr] = useState("");
  const [t, setT] = useState(0);
  const vid = useRef(null);
  useEffect(() => {
    if (!clip) return undefined;
    let dead = false; setStudy(null); setErr(""); setT(0);
    fetch(PUB + "/cv/ie/" + clip + ".study.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("saved analysis " + r.status))))
      .then((d) => { if (!dead) setStudy(d); }).catch((e) => { if (!dead) setErr(String(e.message || e)); });
    return () => { dead = true; };
  }, [clip]);
  const seek = (s) => { const v = vid.current; if (v) { v.currentTime = Math.max(0, s); v.play().catch(() => {}); } };
  return h(Modal, { open: true, onClose, title: "⚡ AI Study · " + row.code, width: clips.length ? 1180 : 560 },
    h("div", { className: "text-[12.5px] text-gray-700 mb-3" }, h("b", null, row.op), row.machine ? " · " + row.machine : "", row.garment ? " · " + row.garment : ""),
    !clips.length
      ? h("div", { className: "text-[13px]" },
          h("p", { className: "text-gray-700" }, "This operation has no station video analysed by the hand tracker yet, so there is no Two-Handed Process Chart to show."),
          h("p", { className: "mt-1 text-gray-500 text-[12px]" }, "Analyse its video in AI Motion Analysis, or take a manual time study."),
          h("div", { className: "mt-4 flex justify-end gap-2" }, h(Btn, { onClick: onClose }, "Close"), h(Btn, { tone: "dark", onClick: onManual }, "Manual time study")))
      : h("div", null,
          clips.length > 1 && h("div", { className: "mb-2 flex gap-1.5" }, clips.map((c) => h("button", { key: c, type: "button", onClick: () => setClip(c), className: "rounded-md border px-2 py-1 text-[11.5px] font-semibold " + (c === clip ? "border-violet-600 bg-violet-600 text-white" : "border-gray-300 bg-white text-gray-700") }, "Video " + c))),
          h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start" },
            h("div", null,
              h("video", { key: clip, ref: vid, src: PUB + "/cv/ie/" + clip + ".mp4", poster: PUB + "/cv/ie/" + clip + ".jpg", controls: true, muted: true, playsInline: true, onTimeUpdate: (e) => setT(e.currentTarget.currentTime), className: "w-full rounded-lg bg-black" }),
              study && h("div", { className: "mt-2 grid grid-cols-3 gap-2 text-center" },
                [["Video", fmt(study.len, 1) + " s"], ["Cycles found", String((study.cycles || []).length)], ["Avg cycle", study.period ? fmt(study.period, 1) + " s" : "—"]].map(([k, v]) => h("div", { key: k, className: "rounded-lg border border-gray-200 bg-gray-50 py-1.5" }, h("div", { className: "text-[10.5px] text-gray-500" }, k), h("div", { className: "text-[14px] font-bold text-gray-900" }, v)))),
              h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Measured by MediaPipe hand tracking on this station video (saved analysis). Click a chart row to play that moment.")),
            err ? h("div", { className: "text-[12.5px] text-red-600" }, err)
              : !study ? h("div", { className: "text-[12.5px] text-gray-500 py-10 text-center" }, "Loading the saved analysis…")
              : h(TwoHandChart, { lEl: study.lEl, rEl: study.rEl, t, onSeek: seek, live: true, len: study.len, side: true, maxH: "min(52vh, 520px)" }))));
};

export const StudyForm = ({ row, onClose, onSave }) => {
  const base = row.obs || 0.4;
  const [reads, setReads] = useState(() => Array.from({ length: Math.max(3, row.cycles || 3) }, (_, i) => ({ v: i < 2 ? "VID_" + row.code + "_" + (i + 1) + ".mp4" : "", t: fmt(base * rnd(row.code + "r" + i, 0.9, 1.12), 4) })));
  const [allow, setAllow] = useState(row.allow || 15);
  const [by, setBy] = useState(IE_TEAM[0]);
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const nums = reads.map((r) => Number(r.t)).filter((x) => x > 0);
  const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
  const smv = avg ? avg * (1 + Number(allow) / 100) : null;
  return h(Modal, { open: true, onClose, title: h("span", null, "🕒 Time Study Session ", h("span", { className: "text-[12px] font-normal text-gray-500" }, "— " + row.code)), width: 580 },
    h("div", { className: "space-y-3 text-[12.5px]" },
      h("div", { className: "rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800" }, h("b", null, "Warning! "), "Saving will create a new measurement record and archive the previous one (if any)."),
      h("div", { className: "rounded-lg border border-gray-200 bg-gray-50 p-3" },
        h("div", { className: "flex justify-between mb-2" }, h("b", null, "Cycle Readings (min each)"), h("span", { className: "text-gray-500" }, nums.length + " readings · avg: " + (avg ? fmt(avg, 4) : "-") + " min")),
        reads.map((r, i) => h("div", { key: i, className: "flex items-center gap-2 mb-1.5" }, h("span", { className: "w-4 text-gray-400" }, i + 1),
          h("select", { value: r.v, onChange: (e) => setReads((rs) => rs.map((x, j) => (j === i ? { ...x, v: e.target.value } : x))), className: "flex-1 min-w-0 rounded-md border border-gray-300 bg-white px-2 py-1.5" }, h("option", { value: "" }, "-- No specific video --"), Array.from({ length: Math.max(2, row.videos) }, (_, k) => "VID_" + row.code + "_" + (k + 1) + ".mp4").map((v) => h("option", { key: v, value: v }, v))),
          h("input", { value: r.t, onChange: (e) => setReads((rs) => rs.map((x, j) => (j === i ? { ...x, t: e.target.value } : x))), className: "w-24 rounded-md border border-gray-300 px-2 py-1.5 font-mono text-right" }),
          h("button", { onClick: () => setReads((rs) => rs.filter((_, j) => j !== i)), className: "rounded-md border border-red-200 px-2 py-1 text-red-500" }, "✕"))),
        h(Btn, { small: true, onClick: () => setReads((rs) => [...rs, { v: "", t: "" }]) }, "+ Add Reading")),
      h("div", { className: "grid grid-cols-3 gap-3" },
        h(Field, { label: "Obs. Time (min)", opt: true }, h(Input, { readOnly: true, value: avg ? fmt(avg, 4) : "" })),
        h(Field, { label: "Allowance %", opt: true }, h(Input, { type: "number", value: allow, onChange: (e) => setAllow(e.target.value) })),
        h(Field, { label: "SMV (result)", opt: true }, h(Input, { readOnly: true, value: smv ? fmt(smv, 4) : "", className: "bg-emerald-50 border-emerald-200 font-bold text-emerald-700" })),
        h(Field, { label: "Pieces / Hour", opt: true }, h(Input, { readOnly: true, value: smv ? fmt(60 / smv, 1) : "", className: "bg-amber-50 border-amber-200 font-bold text-amber-700" })),
        h(Field, { label: "Observed By", opt: true }, h(Select, { value: by, onChange: setBy, className: "w-full", options: IE_TEAM })),
        h(Field, { label: "Study Date", opt: true }, h(Input, { type: "date", value: date, onChange: (e) => setDate(e.target.value) }))),
      h(Field, { label: "Notes / Special Conditions", opt: true }, h("textarea", { value: note, onChange: (e) => setNote(e.target.value), rows: 2, className: "w-full rounded-md border border-gray-300 px-2.5 py-1.5" })),
      h("div", { className: "grid grid-cols-2 gap-2" }, h(Btn, { onClick: onClose }, "Cancel"), h("button", { disabled: !smv, onClick: () => onSave({ cycles: nums.length, obs: avg, allow: Number(allow), smv, pph: 60 / smv }), className: "rounded-md bg-blue-600 py-2 text-[13px] font-semibold text-white disabled:opacity-40" }, "Save Measurement"))));
};

// ===================================================================================================
// IE MASTER CATALOG & TAXONOMY
const M = (code, name, notes, dept = "Sewing") => ({ code, name, notes, dept, active: true });
const MASTER = {
  parts: [M("FP", "Front Piece", "Main front panel"), M("BP", "Back Piece", "Main back panel"), M("COL", "Collar", "Collar component"), M("NK", "Neckband / Rib", "Neck rib or binding"), M("SLV-L", "Sleeve Left", "Left sleeve panel"), M("SLV-R", "Sleeve Right", "Right sleeve panel"), M("CUF", "Cuff", "Sleeve end cuff / rib"), M("PLK", "Placket", "Button or zip placket"), M("WB", "Waistband", "Elastic or tailored waistband"), M("LEG", "Leg / Inseam", "Pants or shorts leg"), M("HEM", "Bottom Hem", "Lower edge hem"), M("PKT", "Pocket", "Patch, kangaroo or welt pocket"), M("HOOD", "Hood", "Hood panels"), M("LBL", "Label / Loop", "Care label, size label, hanger loop")],
  ops: [M("OP-JOIN", "Joint / Joining", "Join two panels (shoulder, side seam)"), M("OP-ATT-COL", "Attach Collar / Neck", "Collar or neck rib to neckline"), M("OP-ATT-SLV", "Attach Sleeve", "Sleeve to armhole"), M("OP-HEM-BOT", "Hem Bottom", "Fold and hem the bottom"), M("OP-HEM-SLV", "Hem Sleeve", "Fold and hem sleeve ends"), M("OP-TOPSTITCH", "Topstitch", "Decorative or reinforcing topstitch"), M("OP-SERGING", "Serging / Overlock", "Overcast raw edges"), M("OP-BARTACK", "Bartack Stress Points", "Pocket ends, belt loops"), M("OP-BTN-HOLE", "Button Hole", "Cut and stitch buttonholes"), M("OP-BTN-ATT", "Button Attach", "Sew buttons on"), M("OP-IRON", "Iron / Pressing", "Steam press panels or garment", "Finishing"), M("OP-QC", "Quality Check", "Inline inspection & measurement", "Finishing")],
  machines: [M("SNLS", "Single Needle Lockstitch (SNLS)", "Lockstitch, ISO 301"), M("DNLS", "Double Needle Lockstitch (DNLS)", "Two parallel lockstitch rows, ISO 301"), M("3T-OL", "3-Thread Overlock", "Edge overcasting, ISO 504"), M("4T-OL", "4-Thread Overlock", "Knit seaming, ISO 514"), M("5T-OL", "5-Thread Safety Stitch", "Chainstitch + overlock, ISO 516"), M("FL", "Flatlock / Interlock (3-Needle)", "Coverstitch hems, ISO 605"), M("CS", "Chain Stitch Machine", "Waistbands & denim, ISO 401"), M("FOA", "Feed-off-the-arm (FOA)", "Tubular lap seams"), M("BT", "Bartack Machine", "Automatic reinforcement"), M("BH", "Button Hole Machine", "Cut and stitch holes"), M("BA", "Button Attach Machine", "Automatic button sewing"), M("BLIND", "Blind Stitch / Hemmer", "Invisible hems")],
  specs: [M("SPI-10-12", "SPI: 10 - 12 Stitches/Inch", "Basic knitwear & tees"), M("SPI-12-14", "SPI: 12 - 14 Stitches/Inch", "Woven shirts and dresses"), M("SA-1/4", "Seam Allowance: 1/4\" (6mm)", "Overlock knit seam"), M("SA-3/8", "Seam Allowance: 3/8\" (10mm)", "Lockstitch join"), M("SA-1/2", "Seam Allowance: 1/2\" (12mm)", "Woven and trousers"), M("TOL-0.5", "Tolerance: ± 0.5mm", "High precision"), M("TOL-1.0", "Tolerance: ± 1.0mm", "Standard apparel"), M("TOL-1/8", "Tolerance: ± 1/8\" (3mm)", "Export tolerance")],
  fabrics: FABRICS.map((g, i) => M(["KNIT-SJ", "KNIT-RIB", "KNIT-INT", "KNIT-FLC", "WOV-TWILL", "WOV-DENIM", "WOV-POP"][i], g, ["Light cotton / CVC knit", "Stretch rib for collars & cuffs", "Double knit, smooth both sides", "Brushed heavy fleece", "Diagonal weave for chinos", "Indigo twill denim", "Plain weave shirting"][i])),
  seams: SEAMS.map((g, i) => M(["SEAM-FLAT", "SEAM-OVER", "SEAM-SNLS", "SEAM-DNLS", "SEAM-BOUND", "SEAM-FRENCH"][i], g, ["Flat coverstitch join", "Elastic 4-thread overlock join", "Plain straight-stitch seam", "Two parallel rows", "Edge bound with tape", "Enclosed seam for fine fabric"][i])),
  allow: [M("ALW-STD", "Standard Total Allowance: 15%", "Added to Basic Time (BT) to get SMV"), M("ALW-PER", "Personal Allowance: 5%", "Personal needs"), M("ALW-FAT", "Fatigue Allowance: 4%", "Physical and mental recovery"), M("ALW-MCH", "Machine Delay Allowance: 3%", "Thread break, bobbin, needle change"), M("RAT-100", "Standard Rating: 100%", "Standard pace benchmark")],
  opfmt: [{ ...M("OP", "TEST FACTORY Op Code Standard", "Auto-generated operation code (e.g. OP-0033)"), def: true }],
};
const CATDEF = [
  ["all", "🌐", "All Items", "Manage the complete manufacturing taxonomy."], ["parts", "🏷️", "Garment Parts", "Garment anatomy & components (Front Piece, Back Piece, Collar, Sleeve, etc.)"],
  ["ops", "✂️", "Operations", "Standard operation types used by Standard Time and Operation Breakdown"], ["machines", "🧵", "Machines", "Machine types with their ISO stitch class"],
  ["specs", "📏", "Specs & Tolerances", "Stitch density, seam allowance and tolerance"], ["fabrics", "🧶", "Fabrics", "Knit and woven base fabrics"],
  ["seams", "🪡", "Seam Types", "Seam constructions"], ["allow", "⏱️", "Allowances", "Allowance and rating used for SMV"], ["opfmt", "🔢", "Op Code Format", "How new operation codes are numbered"],
];
const seedMaster = () => Object.fromEntries(Object.entries(MASTER).map(([k, v]) => [k, v.map((x, i) => ({ ...x, id: k + i }))]));

export const IeMasterV2 = () => {
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const [data, setData] = useState(() => ceStd().master);
  useEffect(() => { if (MASTER_NOW !== data) { MASTER_NOW = data; pagePing(); } }, [data]);
  const { depts, styles } = useSetup(), [reset, setReset] = useState(false);
  usePaPageContext({ page: "IE Master Settings", summary: "Departments: " + depts.map((d) => d.name + " (" + d.cats.map((c) => c.name).join(", ") + ")").join("; ") + ". Styles: " + styles.map((s) => s.name).join(", ") + "." });
  const [cat, setCat] = useState("setup"), own = cat === "setup"; // the three lists everything else hangs on come first
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(null);
  const all = CATDEF.slice(1).flatMap(([k]) => data[k].map((x) => ({ ...x, cat: k })));
  const rows = (cat === "all" || own ? all : data[cat].map((x) => ({ ...x, cat }))).filter((x) => !q || (x.code + x.name + x.notes + x.dept).toLowerCase().includes(q.toLowerCase()));
  const def = CATDEF.find((c) => c[0] === cat);
  const catChip = (k) => { const d = CATDEF.find((c) => c[0] === k); return h("span", { className: "inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700 whitespace-nowrap" }, d[1], " ", d[2]); };
  const save = (k, item) => { setData((d) => { const list = d[k].slice(); const i = list.findIndex((x) => x.id === item.id); if (i >= 0) list[i] = item; else list.push({ ...item, id: k + Date.now() }); return { ...d, [k]: list }; }); setEdit(null); toast("Saved in the training demo"); };

  return h(Shell, { km: "កាតាឡុកមេ IE និងចំណាត់ថ្នាក់", title: "IE Master Settings" },
    toastNode,
    h("div", { className: "text-[11.5px] text-gray-500 mb-1" }, h("a", { onClick: () => navigate("/dashboard/ce"), className: "cursor-pointer hover:underline" }, "Dashboard V2"), " / Standard Time / ", h("span", { className: "text-orange-600 font-semibold" }, "IE Master Catalog")),
    h("div", { className: "flex flex-wrap items-start justify-between gap-3 mb-4" },
      h("div", { className: "min-w-0 max-w-xl" }, h("h1", { className: "text-[22px] font-extrabold text-gray-900" }, "⚙️ IE Master Catalog & Taxonomy"),
        h("p", { className: "text-[12.5px] text-gray-600" }, "Configure master Garment Parts, Operations, Machines, Measurements and Specs that sync across all CE AI Video, SMV and Production modules.")),
      h("div", { className: "flex flex-wrap gap-2" },
        h(Btn, { onClick: () => navigate(OV + "/analysis") }, "⚡ AI Motion Analysis"), h(Btn, { onClick: () => navigate("/dashboard/ce/settings/gsd-codes") }, "🧩 GSD Code Master"),
        h(Btn, { onClick: () => { if (own) { setReset(true); return; } setData(seedMaster()); toast("Defaults restored"); } }, "↺ Restore Defaults"), !own && h(Btn, { tone: "orange", onClick: () => setEdit({ cat: cat === "all" ? "parts" : cat, item: { code: "", name: "", notes: "", dept: "Sewing", active: true } }) }, "+ Add Item"))),
    h("div", { className: "rounded-xl border border-gray-200 bg-white p-2 mb-3 flex gap-1 overflow-x-auto" },
      h("button", { onClick: () => setCat("setup"), "aria-pressed": own, className: "shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold " + (own ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100") }, h(ListTree, { size: 14 }), h("span", null, "Departments, Categories & Styles")),
      CATDEF.map(([k, ic, label]) => h("button", { key: k, onClick: () => setCat(k), className: "shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold " + (cat === k ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100") },
        ic, label, h("span", { className: "rounded px-1 text-[10px] " + (cat === k ? "bg-white/20" : "bg-gray-100") }, k === "all" ? all.length : data[k].length))),
      h("button", { onClick: () => navigate("/dashboard/ce/settings/gsd-codes"), className: "shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold text-gray-600 hover:bg-gray-100" }, "🧩 GSD Code Master", h("span", { className: "rounded bg-gray-100 px-1 text-[10px]" }, GSD.length))),
    own && h(LibSetup, { toast }),
    h(Modal, { open: reset, onClose: () => setReset(false), title: "Restore Defaults", width: 460 }, h("p", { className: "text-[13px] text-gray-700" }, "The first departments, categories and styles come back, with the demo's own operations. What you added or changed is removed."),
      h("div", { className: "mt-4 flex justify-end gap-2" }, h(Btn, { onClick: () => setReset(false) }, "Cancel"), h(Btn, { tone: "red", onClick: () => { resetSetup(); setReset(false); toast("Defaults restored"); } }, "Restore Defaults"))),
    !own && h("div", { className: "flex flex-wrap items-center gap-2 mb-2 text-[12px]" }, h("span", { className: "text-gray-500" }, "Category:"), cat === "all" ? h("b", null, "🌐 All Taxonomy Items") : catChip(cat), h("span", { className: "text-gray-500" }, "— " + (def || [])[3]),
      h("div", { className: "ml-auto w-full sm:w-56" }, h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Filter code, name, department…" }))),
    !own && h(Card, { pad: false },
      h(Table, { rows, cols: [
        { key: "i", label: "#", render: (r) => h("span", { className: "text-gray-400" }, rows.indexOf(r) + 1) },
        { key: "code", label: "Code", render: (r) => h("span", { className: "rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] font-bold" }, r.code) },
        { key: "name", label: "Setting Name", render: (r) => h("b", { className: "text-gray-900" }, r.name) }, { key: "cat", label: "Category", render: (r) => catChip(r.cat) },
        { key: "dept", label: "Department", render: (r) => h("span", { className: "rounded border border-gray-200 px-1.5 py-0.5 text-[11px]" }, r.dept) }, { key: "notes", label: "Specifications / Notes", render: (r) => h("span", { className: "text-gray-600" }, r.notes) },
        { key: "st", label: "Status", render: (r) => h("span", { className: "rounded px-1.5 py-0.5 text-[11px] font-semibold " + (r.active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500") }, r.def ? "● Active Default" : r.active ? "Active" : "Inactive") },
        { key: "a", label: "Actions", render: (r) => h("div", { className: "flex gap-1" }, h("button", { onClick: () => setEdit({ cat: r.cat, item: r }), className: "p-1 text-gray-500 hover:text-gray-900" }, h(Pencil, { size: 13 })),
          h("button", { onClick: () => { setData((d) => ({ ...d, [r.cat]: d[r.cat].filter((x) => x.id !== r.id) })); toast("Removed from the demo list"); }, className: "p-1 text-gray-400 hover:text-red-600" }, h(Trash2, { size: 13 }))) },
      ] }),
      h("div", { className: "flex flex-wrap justify-between gap-2 border-t border-gray-100 px-3 py-2 text-[11px] text-gray-500" }, h("span", null, "Showing " + rows.length + " configured items"), h("span", null, "TEST FACTORY CO LTD · CE Standard Time V2 · training demo"))),
    edit && h(MasterForm, { edit, onClose: () => setEdit(null), onSave: save }));
};

const MasterForm = ({ edit, onClose, onSave }) => {
  const [k, setK] = useState(edit.cat);
  const [f, setF] = useState(edit.item);
  const set = (key) => (e) => setF((x) => ({ ...x, [key]: e && e.target ? e.target.value : e }));
  return h(Modal, { open: true, onClose, title: (edit.item.id ? "✎ Edit" : "+ Add") + " master item", width: 480 },
    h("div", { className: "space-y-3" },
      h(Field, { label: "Category" }, h(Select, { value: k, onChange: setK, className: "w-full", options: CATDEF.slice(1).map(([v, ic, l]) => ({ value: v, label: ic + " " + l })) })),
      h("div", { className: "grid grid-cols-2 gap-3" }, h(Field, { label: "Code" }, h(Input, { value: f.code, onChange: (e) => setF((x) => ({ ...x, code: e.target.value.toUpperCase() })), placeholder: "e.g. PKT-2" })), h(Field, { label: "Department", opt: true }, h(Select, { value: f.dept, onChange: set("dept"), className: "w-full", options: DEPTS.includes(f.dept) ? DEPTS : [f.dept, ...DEPTS] }))),
      h(Field, { label: "Setting Name" }, h(Input, { value: f.name, onChange: set("name"), placeholder: "e.g. Welt Pocket" })),
      h(Field, { label: "Specifications / Notes", opt: true }, h(Input, { value: f.notes, onChange: set("notes") })),
      h("label", { className: "flex items-center gap-2 text-[12.5px]" }, h("input", { type: "checkbox", checked: f.active, onChange: () => setF((x) => ({ ...x, active: !x.active })) }), "Active"),
      h("div", { className: "flex justify-end gap-2" }, h(Btn, { onClick: onClose }, "Cancel"), h(Btn, { tone: "orange", disabled: !f.code || !f.name, onClick: () => onSave(k, f) }, "Save Item"))));
};

// ===================================================================================================
// GSD CODE MASTER
const GSD_CATS = ["Get / Pick", "Place / Align", "Sewing / Machine", "Machine control", "Trim / Cut", "Dispose / Aside", "Body / Move", "Other"];
const G = (code, desc, cat, tmu, verified, machine) => ({ id: code, code, desc, cat, tmu, verified, machine, active: true });
const GSD = [
  G("BF1S", "Pick panel with one hand", "Get / Pick", 23, true), G("BF2S", "Pick panel with both hands", "Get / Pick", 42, true), G("BF1B", "Pick bundle tie / ticket", "Get / Pick", 18, false),
  G("DZ1W", "Align parts to a position", "Place / Align", 27, true), G("DZ2W", "Align parts in two positions", "Place / Align", 48, true), G("TZFP", "Adjust panel / smooth", "Place / Align", 22, false),
  G("F5LA", "Sewing machine operation (seam)", "Sewing / Machine", 54, true, true), G("YZYJ", "Move panel under presser foot", "Sewing / Machine", 38, false), G("F3SH", "Short seam, under 10 cm", "Sewing / Machine", 31, false, true),
  G("KZAN", "Press control button", "Machine control", 20, true), G("KZSJ", "Adjust needle by hand wheel", "Machine control", 47, false),
  G("JX1C", "Trim / cut with scissors", "Trim / Cut", 50, false), G("JX2T", "Trim thread with snips", "Trim / Cut", 16, true),
  G("TZYW", "Move to hanger / another place", "Dispose / Aside", 10, false), G("FZ1A", "Put part aside in stack", "Dispose / Aside", 14, true),
  G("SW1B", "Turn body / step to the side", "Body / Move", 25, false),
];

export const GsdCodes = () => {
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const [codes, setCodes] = useState(() => ceStd().gsd);
  useEffect(() => { if (GSD_NOW !== codes) { GSD_NOW = codes; pagePing(); } }, [codes]);
  usePaPageContext({ page: "GSD Code Master" });
  const [flt, setFlt] = useState("all");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(null);
  const [imp, setImp] = useState(false);
  const counts = { all: codes.length, ver: codes.filter((c) => c.verified && c.active).length, unv: codes.filter((c) => !c.verified && c.active).length, ina: codes.filter((c) => !c.active).length };
  const rows = codes.filter((c) => (flt === "all" || (flt === "ver" && c.verified && c.active) || (flt === "unv" && !c.verified && c.active) || (flt === "ina" && !c.active)) && (!cat || c.cat === cat) && (!q || (c.code + c.desc).toLowerCase().includes(q.toLowerCase())));
  const upd = (id, ch) => setCodes((cs) => cs.map((c) => (c.id === id ? { ...c, ...ch } : c)));
  const csv = useMemo(() => "code,description,category,tmu,seconds,minutes,status\n" + codes.map((c) => [c.code, '"' + c.desc + '"', c.cat, c.tmu, fmt(c.tmu * 0.036, 2), fmt(c.tmu * 0.0006, 4), c.verified ? "verified" : "unverified"].join(",")).join("\n"), [codes]);
  const pill = (k, label, n, tone) => h("button", { key: k, onClick: () => setFlt(k), className: "rounded-full border px-3 py-1 text-[12px] font-semibold " + (flt === k ? "border-orange-400 bg-orange-50 text-orange-700" : "border-gray-200 bg-white " + tone) }, label + " ", h("b", null, n));

  return h(Shell, { km: "មេកូដ GSD", title: "GSD Code Master", wide: true },
    toastNode,
    h("div", { className: "max-w-none mx-auto" },
      h("div", { className: "text-[11.5px] text-gray-500 mb-1" }, h("a", { onClick: () => navigate("/dashboard/ce/settings"), className: "cursor-pointer hover:underline" }, "IE Master Catalog"), " / ", h("span", { className: "text-orange-600 font-semibold" }, "GSD Code Master")),
      h("div", { className: "flex flex-wrap items-start justify-between gap-3 mb-3" },
        h("div", { className: "max-w-2xl" }, h("h1", { className: "text-[22px] font-extrabold" }, "🧩 GSD Code Master"), h("p", { className: "text-[12.5px] text-gray-600" }, "Your company's GSD codes and TMU values. AI Motion \"Build with Yai Ai\" takes TMU from this table, so GSD SMV and efficiency are only correct when these values are verified.")),
        h("div", { className: "flex flex-wrap gap-2" }, h(Btn, { onClick: () => navigate(OV + "/analysis") }, "⚡ AI Motion Analysis"),
          h("a", { href: "data:text/csv;charset=utf-8," + encodeURIComponent(csv), download: "gsd-codes-demo.csv", className: "inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-gray-700 hover:bg-gray-50" }, "⬇ Export CSV"),
          h(Btn, { onClick: () => setImp(true) }, "⬆ Import from table"), h(Btn, { tone: "orange", onClick: () => setEdit({ code: "", desc: "", cat: GSD_CATS[0], tmu: 20, verified: false, active: true }) }, "+ Add Code"))),
      h("div", { className: "grid gap-2 md:grid-cols-3 rounded-xl border border-sky-100 bg-sky-50/60 p-3 mb-3 text-[12px]" },
        [["1 · Enter official values", "Add or import each GSD code with the TMU from your company GSD code table (1 TMU = 0.036 s)."], ["2 · Verify", "Tick Verified once an IE has checked the TMU. Built-in AI defaults start as unverified."], ["3 · Analyse", "\"Build with Yai Ai\" uses these TMU values. GSD SMV & efficiency show Provisional until every code used is verified."]].map(([t, d]) => h("div", { key: t }, h("b", { className: "text-sky-800" }, t), h("div", { className: "text-gray-600" }, d)))),
      h("div", { className: "flex flex-wrap items-center gap-2 mb-2" }, pill("all", "All codes", counts.all, "text-gray-700"), pill("ver", "✓ Verified", counts.ver, "text-emerald-700"), pill("unv", "● Unverified", counts.unv, "text-orange-600"), pill("ina", "Inactive", counts.ina, "text-gray-500"),
        h("span", { className: "ml-auto flex gap-2 w-full sm:w-auto" }, h(Select, { value: cat, onChange: setCat, options: [{ value: "", label: "All categories" }, ...GSD_CATS] }), h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search code or description…", className: "sm:w-56" }))),
      h(Card, { pad: false },
        h(Table, { rows, cols: [
          { key: "code", label: "Code", render: (r) => h("b", { className: "font-mono text-blue-700" }, r.code) },
          { key: "desc", label: "Description", render: (r) => h("div", null, h("span", { className: "font-semibold text-gray-800" }, r.desc), r.machine && h("span", { className: "ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-700" }, "machine time"), h("div", { className: "text-[10.5px] text-gray-400" }, r.verified ? h("span", null, h("span", null, "Checked by"), " " + IE_TEAM[r.code.charCodeAt(1) % IE_TEAM.length] + " ", h("span", null, "against the factory GSD table.")) : "Built-in AI default — verify against the official GSD code table.")) },
          { key: "cat", label: "Category", render: (r) => h("span", { className: "rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 whitespace-nowrap" }, r.cat) },
          { key: "tmu", label: "TMU", right: true, render: (r) => h("b", null, r.tmu) }, { key: "s", label: "Seconds", right: true, render: (r) => fmt(r.tmu * 0.036, 2) }, { key: "m", label: "Minutes", right: true, render: (r) => fmt(r.tmu * 0.0006, 4) },
          { key: "st", label: "Status", render: (r) => (!r.active ? h("span", { className: "text-gray-400 text-[11.5px]" }, "Inactive") : h("button", { onClick: () => upd(r.id, { verified: !r.verified }), className: "rounded-full px-2 py-0.5 text-[11px] font-semibold " + (r.verified ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-600") }, r.verified ? "✓ Verified" : "● Unverified")) },
          { key: "a", label: "Actions", render: (r) => h("div", { className: "flex gap-2 text-[12px] font-semibold" }, h("button", { onClick: () => setEdit(r) }, "Edit"), h("button", { onClick: () => upd(r.id, { active: !r.active }) }, r.active ? "Disable" : "Enable"), h("button", { onClick: () => setCodes((cs) => cs.filter((c) => c.id !== r.id)), className: "text-red-600" }, "Delete")) },
        ] })),
      h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Training demo — TEST FACTORY CO LTD. TMU values are sample figures for practice, not an official GSD table.")),
    edit && h(Modal, { open: true, onClose: () => setEdit(null), title: (edit.id ? "Edit" : "Add") + " GSD code", width: 460 }, h(GsdForm, { g: edit, onSave: (g) => { setCodes((cs) => (g.id ? cs.map((c) => (c.id === g.id ? g : c)) : [...cs, { ...g, id: g.code + Date.now() }])); setEdit(null); toast("Saved in the training demo"); } })),
    h(Modal, { open: imp, onClose: () => setImp(false), title: "⬆ Import from table" }, h(ImportForm, { onImport: (list) => { setCodes((cs) => [...cs, ...list]); setImp(false); toast(list.length + " codes imported (demo)"); } })));
};

const GsdForm = ({ g, onSave }) => {
  const [f, setF] = useState(g);
  return h("div", { className: "space-y-3" },
    h("div", { className: "grid grid-cols-2 gap-3" }, h(Field, { label: "Code" }, h(Input, { value: f.code, onChange: (e) => setF({ ...f, code: e.target.value.toUpperCase() }) })), h(Field, { label: "TMU" }, h(Input, { type: "number", value: f.tmu, onChange: (e) => setF({ ...f, tmu: Number(e.target.value) }) }))),
    h(Field, { label: "Description" }, h(Input, { value: f.desc, onChange: (e) => setF({ ...f, desc: e.target.value }) })),
    h(Field, { label: "Category" }, h(Select, { value: f.cat, onChange: (v) => setF({ ...f, cat: v }), className: "w-full", options: GSD_CATS })),
    h("div", { className: "text-[12px] text-gray-500" }, "= " + fmt(f.tmu * 0.036, 2) + " s · " + fmt(f.tmu * 0.0006, 4) + " min"),
    h("label", { className: "flex items-center gap-2 text-[12.5px]" }, h("input", { type: "checkbox", checked: !!f.verified, onChange: () => setF({ ...f, verified: !f.verified }) }), "Verified by an IE"),
    h("label", { className: "flex items-center gap-2 text-[12.5px]" }, h("input", { type: "checkbox", checked: !!f.machine, onChange: () => setF({ ...f, machine: !f.machine }) }), "Machine time"),
    h("div", { className: "flex justify-end" }, h(Btn, { tone: "orange", disabled: !f.code || !f.desc, onClick: () => onSave(f) }, "Save Code")));
};

const ImportForm = ({ onImport }) => {
  const [txt, setTxt] = useState("GD1H\tGet small part (label)\tGet / Pick\t19\nPL3A\tPlace part to marks\tPlace / Align\t33");
  const list = txt.split("\n").map((l) => l.split(/\t|,/).map((x) => x.trim())).filter((p) => p[0] && p[1] && Number(p[3])).map(([code, desc, cat, tmu]) => ({ id: code + Math.random(), code: code.toUpperCase(), desc, cat: GSD_CATS.includes(cat) ? cat : "Other", tmu: Number(tmu), verified: false, active: true }));
  return h("div", { className: "space-y-2 text-[12.5px]" }, h("div", { className: "text-gray-600" }, "Paste rows copied from Excel: code · description · category · TMU (tab or comma separated)."),
    h("textarea", { value: txt, onChange: (e) => setTxt(e.target.value), rows: 6, className: "w-full rounded-md border border-gray-300 p-2 font-mono text-[12px]" }),
    h("div", { className: "flex justify-between items-center" }, h("span", { className: "text-gray-500" }, list.length + " rows ready"), h(Btn, { tone: "orange", disabled: !list.length, onClick: () => onImport(list) }, "Import " + list.length + " codes")));
};
