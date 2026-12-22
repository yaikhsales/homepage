// YTM demo — the whole machine-tracking module (machine inventory, layouts, repair timing, maintenance,
// transfers, PC & laptop assets, reports, administration) for TEST FACTORY CO., LTD. All data is fake and lives
// in this browser (localStorage) with a "Reset demo" button. Route: /dashboard/ytm/*.
import React, { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import * as XLSX from "xlsx";
import { Cog, LayoutGrid, BarChart3, Megaphone, Wrench, ShieldCheck, ClipboardList, FileText, Laptop, Settings2, Bell, RotateCcw, UserCircle2, Plus, Printer, Upload, Download, ThumbsUp, ThumbsDown, AlertTriangle, Search } from "lucide-react";
import { useYtm, act, upsert, resetYtm, markSeen, ME, today0, ytmCounts } from "./ytmStore";
import { SUB, SUBTYPES, SUPPLIERS, FACTORY } from "./ytmSeed";
import { Page, Card, Badge, Mono, Btn, Field, Input, Sel, Modal, Kv, Stat, Empty, DataTable, useToast, KM, BASE, fmtT, exportRows, LangCtx } from "./ytmUi";
import * as M from "./YtmMain";
import * as K from "./YtmMechanic";
import * as R from "./YtmReports";
import * as A from "./YtmAdmin";
import * as MM from "./YtmMachineMgmt";
import { MachineBoard } from "./YtmBoard";
import { usePaPageContext } from "../chatbot/page-context";
import { useTranslation } from "../translate/TranslationContext";
import { useYtmI18n } from "./ytmI18n";

const NAV = [
  ["", Cog, "Machine Management", "ការគ្រប់គ្រងម៉ាស៊ីន", "设备管理"], ["/dashboard", LayoutGrid, "Dashboard", "ផ្ទាំងគ្រប់គ្រង", "仪表板"], ["/tpm-management", ShieldCheck, "TPM Management", "ការគ្រប់គ្រង TPM", "TPM 管理"], ["/dashboard-analytics", BarChart3, "Dashboard Analytics", "ផ្ទាំងវិភាគ", "仪表板分析"],
  ["/reporter", Megaphone, "Reporter", "អ្នករាយការណ៍", "报告人"], ["/mechanic", Wrench, "Mechanic", "ជាងជួសជុល", "机修工"],
  ["/requests", ClipboardList, "Requests", "សំណើ", "申请"], ["/report", FileText, "Reports", "របាយការណ៍", "报告"],
  ["/pc-transfers", Laptop, "PC Transfers", "ផ្ទេរកុំព្យូទ័រ", "电脑调拨"], ["/administration", Settings2, "Administration", "រដ្ឋបាល", "管理"],
];
const LANGS = [["en", "English"], ["km", "ខ្មែរ"], ["zh", "中文"], ["vi", "Tiếng Việt"], ["tl", "Tagalog"], ["ms", "Bahasa Melayu"]];

function TopNav({ lang, setLang }) {
  const s = useYtm(); const nav = useNavigate(); const [bell, setBell] = useState(false); const [me, setMe] = useState(false); const [reset, setReset] = useState(false); const [profile, setProfile] = useState(false);
  const unseen = s.notifications.filter((n) => !n.seen).length;
  const ref = useRef(null);
  useEffect(() => { const h = (e) => { if (ref.current && !ref.current.contains(e.target)) { setBell(false); setMe(false); } }; document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }, []);
  const label = (r) => r[2];
  return (
    <div ref={ref} className="mx-2 md:mx-4 mt-2 rounded-2xl bg-[#162337] border border-[#31425b] text-white shadow-[0_10px_30px_#0004]">
      {/* ONE line: brand · tabs · bell · user (Gamini 2026-12-21) */}
      <div className="flex items-center gap-3 px-3 md:px-5 h-12">
        <Link to={BASE} className="flex items-center gap-2 shrink-0"><span className="rounded-md bg-orange-500 px-1.5 py-0.5 text-[12px] font-black tracking-wider">YTM</span><span className="hidden md:inline text-[12.5px] text-slate-300">{FACTORY}</span></Link>
        <nav className="flex-1 min-w-0 flex self-stretch overflow-x-auto gap-0.5 [scrollbar-width:none]">
          {NAV.map((r) => { const Ico = r[1]; return <NavLink key={r[0]} to={BASE + r[0]} end={r[0] === ""} className={({ isActive }) => "flex items-center gap-1.5 whitespace-nowrap px-3 text-[13px] font-semibold border-b-[3px] " + (isActive ? "border-[#f58b40] text-white" : "border-transparent text-[#9eb4d0] hover:text-white")} style={lang === "km" ? KM : undefined}><Ico size={15} />{label(r)}</NavLink>; })}
        </nav>
        <div className="relative">
          <button onClick={() => { setBell((b) => !b); setMe(false); }} className="relative p-2 rounded-md hover:bg-[#1e2c41]" aria-label="Notifications"><Bell size={18} />{unseen > 0 && <span className="absolute -top-0.5 -right-0.5 rounded-full bg-red-500 text-[10px] font-bold px-1.5">{unseen}</span>}</button>
          {bell && <div className="absolute right-0 mt-1 w-[300px] max-w-[88vw] rounded-xl bg-white text-slate-800 shadow-2xl border border-slate-200 z-[250]">
            <div className="flex items-center justify-between px-3 py-2 border-b"><b className="text-[13px]">Notifications</b><button className="text-[12px] text-orange-600" onClick={markSeen}>Mark all read</button></div>
            <div className="max-h-80 overflow-y-auto">{s.notifications.slice(0, 8).map((n) => <button key={n.id} onClick={() => { setBell(false); markSeen(); nav(BASE + (n.link === "/" ? "/dashboard" : n.link)); }} className={"w-full text-left px-3 py-2 text-[12.5px] border-b border-slate-100 hover:bg-orange-50 " + (n.seen ? "" : "bg-orange-50/60")}><div>{n.text}</div><div className="text-[11px] text-slate-400">{fmtT(n.at)}</div></button>)}</div>
            <Link to={BASE + "/notifications"} onClick={() => setBell(false)} className="block text-center text-[12.5px] py-2 text-orange-600 font-semibold">See all</Link></div>}
        </div>
        <div className="relative">
          <button onClick={() => { setMe((b) => !b); setBell(false); }} className="flex items-center gap-1.5 p-1.5 rounded-md hover:bg-[#1e2c41]" aria-label="Account menu"><UserCircle2 size={20} /><span className="hidden sm:inline text-[12.5px]">{ME.name}</span></button>
          {me && <div className="absolute right-0 mt-1 w-56 rounded-xl bg-white text-slate-800 shadow-2xl border border-slate-200 z-[250] py-1 text-[13px]">
            <button className="w-full text-left px-3 py-2 hover:bg-slate-50" onClick={() => { setMe(false); setProfile(true); }}>Profile</button>
            <Link className="block px-3 py-2 hover:bg-slate-50" to={BASE + "/settings"} onClick={() => setMe(false)}>Settings — SOP files</Link>
            <Link className="block px-3 py-2 hover:bg-slate-50" to={BASE + "/notifications"} onClick={() => setMe(false)}>Notifications</Link>
            <button className="w-full text-left px-3 py-2 hover:bg-red-50 text-red-600 flex items-center gap-2" onClick={() => { setMe(false); setReset(true); }}><RotateCcw size={14} /> Reset demo data</button>
          </div>}
        </div>
      </div>
      <Modal open={profile} onClose={() => setProfile(false)} title="Profile" width={460}><div className="flex items-center gap-3 mb-3"><span className="inline-flex w-14 h-14 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 text-white font-bold items-center justify-center">DU</span><div><div className="font-bold">{ME.name}</div><div className="text-[12.5px] text-slate-500">{ME.role}</div></div></div><Kv rows={[["Employee ID", ME.id], ["Company", FACTORY], ["Role", "Admin (demo)"], ["Language", (LANGS.find((x) => x[0] === lang) || LANGS[0])[1]]]} /></Modal>
      <Modal open={reset} onClose={() => setReset(false)} title="Reset demo data?" width={440} foot={<><Btn onClick={() => setReset(false)}>Cancel</Btn><Btn tone="red" onClick={() => { resetYtm(); setReset(false); nav(BASE); }}>Reset</Btn></>}><div className="text-[13.5px] text-slate-700">Puts every machine, repair, maintenance record and setting back to the starting demo data. Only this browser is affected.</div></Modal>
    </div>
  );
}

// ---------- Requests ----------
function Requests({ review }) {
  const s = useYtm(); const [open, setOpen] = useState(false); const [sel, setSel] = useState(null); const [toast, toastNode] = useToast();
  const [f, setF] = useState({ type: "Rent", supplier: SUPPLIERS[0].name, from: new Date(today0()).toISOString().slice(0, 10), to: new Date(today0() + 60 * 864e5).toISOString().slice(0, 10), sub: "SGLS-1N", qty: 2, note: "" });
  const rows = review ? s.requests : s.requests.filter((r) => r.by === ME.name);
  return <Page crumbs={[["Requests", "/requests"], [review ? "Requests Review" : "My Requests"]]} title={review ? "Requests Review" : "My Requests"} km={review ? "ពិនិត្យសំណើ" : "សំណើរបស់ខ្ញុំ"}
    right={<div className="flex gap-2"><Link to={BASE + "/requests"}><Btn tone={review ? "white" : "navy"}>My Requests</Btn></Link><Link to={BASE + "/requests/review"}><Btn tone={review ? "navy" : "white"}>Requests Review {s.requests.filter((r) => r.status === "Pending").length ? <span className="rounded-full bg-red-500 text-white text-[10.5px] px-1.5">{s.requests.filter((r) => r.status === "Pending").length}</span> : null}</Btn></Link></div>}>
    <DataTable name={review ? "requests-review" : "my-requests"} rows={rows} onRow={setSel} toolbar={!review && <Btn tone="orange" onClick={() => setOpen(true)}><Plus size={14} /> New Request</Btn>}
      cols={[{ key: "id", label: "Request Code", render: (r) => <Mono v={r.id} /> }, { key: "from", label: "Needed From" }, { key: "to", label: "Needed To" }, { key: "supplier", label: "Supplier" }, { key: "type", label: "Request Type", render: (r) => <Badge v={r.type === "Buy" ? "Buy" : r.type === "Lend" ? "Lend" : r.type === "Rent" ? "Rent" : r.type} /> }, { key: "status", label: "Status", render: (r) => <Badge v={r.status} /> }, { key: "n", label: "Request Items Count", right: true, value: (r) => r.items.reduce((a, i) => a + i.qty, 0) }, { key: "note", label: "Description" }, { key: "at", label: "Request At / By", value: (r) => fmtT(r.at).slice(0, 11) + " · " + r.by }, { key: "actionBy", label: "Action By" },
        { key: "act", label: "Actions", csv: () => "", render: (r) => <span className="text-orange-600 text-[12px] font-semibold">{review && r.status === "Pending" ? "Review" : "View"}</span> }]} />
    <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? "Request " + sel.id : ""} foot={sel && review && sel.status === "Pending" ? <><Btn tone="red" onClick={() => { upsert("requests", { id: sel.id, status: "Rejected", actionBy: ME.name }); toast("Request rejected"); setSel(null); }}>Reject</Btn><Btn tone="green" onClick={() => { upsert("requests", { id: sel.id, status: "Approved", actionBy: ME.name }); toast("Request approved"); setSel(null); }}>Approve</Btn></>
      : sel && sel.status === "Approved" ? <><Btn onClick={() => setSel(null)}>Close</Btn><Btn tone="blue" onClick={() => { upsert("requests", { id: sel.id, status: "Completed" }); toast("Marked completed — machines received"); setSel(null); }}>Mark received</Btn></> : <Btn onClick={() => setSel(null)}>Close</Btn>}>
      {sel && <><Kv rows={[["Type", sel.type], ["Supplier", sel.supplier], ["Needed", sel.from + " → " + sel.to], ["Status", <Badge v={sel.status} />], ["Requested by", sel.by + " · " + fmtT(sel.at)], ["Action by", sel.actionBy || "—"], ["Description", sel.note]]} />
        <div className="mt-3 text-[12px] font-bold uppercase text-slate-600">Items</div>{sel.items.map((i, k) => <div key={k} className="flex justify-between text-[13px] py-1 border-b border-slate-100"><span>{i.sub} · {SUB[i.sub]?.en}</span><b>{i.qty} units</b></div>)}</>}
    </Modal>
    <Modal open={open} onClose={() => setOpen(false)} title="New machine request" foot={<><Btn onClick={() => setOpen(false)}>Cancel</Btn><Btn tone="orange" onClick={() => { upsert("requests", { id: String(Date.now()), from: f.from, to: f.to, supplier: f.supplier, type: f.type, status: "Pending", items: [{ sub: f.sub, qty: Number(f.qty) || 1 }], note: f.note || "Demo request", by: ME.name, actionBy: "", at: Date.now() }); act((st) => { st.notifications.unshift({ id: Date.now(), at: Date.now(), text: "Machine request waiting for your review", link: "/requests/review", seen: false }); }); setOpen(false); toast("Request sent for review"); }}>Submit</Btn></>}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><Field label="Request Type"><Sel value={f.type} onChange={(v) => setF({ ...f, type: v })} options={["Rent", "Lend", "Buy", "Return"]} /></Field><Field label="Supplier"><Sel value={f.supplier} onChange={(v) => setF({ ...f, supplier: v })} options={SUPPLIERS.map((x) => x.name)} /></Field>
        <Field label="Needed From"><Input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field><Field label="Needed To"><Input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
        <Field label="Machine"><Sel value={f.sub} onChange={(v) => setF({ ...f, sub: v })} options={SUBTYPES.filter((x) => x.powered).map((x) => ({ value: x.code, label: x.code + " · " + x.en }))} /></Field><Field label="Quantity"><Input type="number" min="1" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Description"><Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Why the machines are needed" /></Field></div></div>
    </Modal>{toastNode}
  </Page>;
}

// ---------- PC & Laptop Transfer ----------
function PcTransfers() {
  const s = useYtm(); const [f, setF] = useState({ dept: "", cat: "", status: "", cond: "", q: "" }); const [assign, setAssign] = useState(null); const [issues, setIssues] = useState(false); const [scan, setScan] = useState(false); const [code, setCode] = useState(""); const [toast, toastNode] = useToast();
  const depts = [...new Set(s.it.map((x) => x.dept))];
  const rows = s.it.filter((x) => (!f.dept || x.dept === f.dept) && (!f.cat || x.cat === f.cat) && (!f.status || x.status === f.status) && (!f.cond || x.condition === f.cond) && (!f.q || (x.no + x.user + x.desk).toLowerCase().includes(f.q.toLowerCase()))).map((x) => ({ ...x, id: x.no }));
  const withIssues = s.it.filter((x) => x.issues && x.issues.length);
  return <Page crumbs={[["PC & Laptop Transfer"]]} title="PC & Laptop Transfer" km="ផ្ទេរ និងចាត់ចែងកុំព្យូទ័រ"
    right={<div className="flex flex-wrap gap-2"><Btn onClick={() => setIssues(true)}><AlertTriangle size={14} /> View Issues {withIssues.length}</Btn><Btn tone="orange" onClick={() => setAssign({ no: "", user: "", dept: depts[0], desk: "", accessories: "Mouse, keyboard", condition: "Good" })}>Assign / Transfer PC</Btn><Btn tone="blue" onClick={() => setScan(true)}>Scan Barcode / QR</Btn><Link to={BASE + "/pc-transfers/import"}><Btn><Upload size={14} /> Import PCs</Btn></Link><Link to={BASE + "/pc-transfers/print-sticker"}><Btn><Printer size={14} /> Print Sticker</Btn></Link></div>}>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3"><Stat label="Devices" value={s.it.length} /><Stat label="Assigned" value={s.it.filter((x) => x.status === "Assigned").length} tone="blue" /><Stat label="In stock" value={s.it.filter((x) => x.status === "In stock").length} /><Stat label="Repair / damaged" value={s.it.filter((x) => x.status === "Repair" || x.condition === "Damaged").length} tone="red" /></div>
    <Card className="mb-3"><div className="grid grid-cols-2 lg:grid-cols-6 gap-2 items-end"><Field label="Search"><Input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Code, user, desk" /></Field>
      <Field label="Department"><Sel value={f.dept} onChange={(v) => setF({ ...f, dept: v })} placeholder="All departments" options={depts} /></Field><Field label="Type"><Sel value={f.cat} onChange={(v) => setF({ ...f, cat: v })} placeholder="All types" options={["PC", "DYJ", "IPAD", "SCN", "SW"]} /></Field>
      <Field label="Status"><Sel value={f.status} onChange={(v) => setF({ ...f, status: v })} placeholder="All status" options={["Assigned", "In stock", "Repair"]} /></Field><Field label="Condition"><Sel value={f.cond} onChange={(v) => setF({ ...f, cond: v })} placeholder="All conditions" options={["Good", "Fair", "Damaged"]} /></Field>
      <Btn onClick={() => setF({ dept: "", cat: "", status: "", cond: "", q: "" })}>Reset</Btn></div></Card>
    <DataTable name="pc-transfers" rows={rows} onRow={(x) => setAssign({ ...x })} search={false} cols={[{ key: "n", label: "#", value: (x) => rows.indexOf(x) + 1 }, { key: "no", label: "Code", render: (x) => <Mono v={x.no} /> }, { key: "d", label: "PC / Device", value: (x) => x.en + " · " + x.brand + " " + x.model }, { key: "user", label: "Assigned User", value: (x) => x.user || "—" }, { key: "dd", label: "Department & Desk", value: (x) => x.dept + (x.desk ? " · " + x.desk : "") }, { key: "since", label: "Type & Dates", value: (x) => x.cat + " · since " + x.since }, { key: "accessories", label: "Accessories" }, { key: "condition", label: "Condition", render: (x) => <Badge v={x.condition} /> }, { key: "status", label: "Status", render: (x) => <Badge v={x.status} /> }, { key: "a", label: "Actions", csv: () => "", render: () => <span className="text-orange-600 text-[12px] font-semibold">Transfer</span> }]} />
    <Modal open={!!assign} onClose={() => setAssign(null)} title={assign?.no ? "Assign / transfer " + assign.no : "Assign / Transfer PC"} foot={<><Btn onClick={() => setAssign(null)}>Cancel</Btn>{assign?.no && assign.status === "Assigned" && <Btn onClick={() => { upsert("it", { no: assign.no, user: "", status: "In stock", dept: "IT", desk: "" }, "no"); toast("Returned to IT stock"); setAssign(null); }}>Return to IT</Btn>}<Btn tone="orange" disabled={!assign?.no || !assign?.user} onClick={() => { upsert("it", { no: assign.no, user: assign.user, dept: assign.dept, desk: assign.desk, accessories: assign.accessories, condition: assign.condition, status: "Assigned", since: new Date(today0()).toISOString().slice(0, 10) }, "no"); toast(assign.no + " assigned to " + assign.user); setAssign(null); }}>Save</Btn></>}>
      {assign && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><Field label="Device" req><Sel value={assign.no} onChange={(v) => setAssign({ ...assign, ...s.it.find((x) => x.no === v), user: assign.user })} placeholder="-- Choose device --" options={s.it.map((x) => ({ value: x.no, label: `${x.no} · ${x.en} · ${x.status}` }))} /></Field>
        <Field label="Assign to (user)" req><Input value={assign.user} onChange={(e) => setAssign({ ...assign, user: e.target.value })} placeholder="Staff name" /></Field><Field label="Department"><Sel value={assign.dept} onChange={(v) => setAssign({ ...assign, dept: v })} options={depts} /></Field><Field label="Desk"><Input value={assign.desk} onChange={(e) => setAssign({ ...assign, desk: e.target.value })} /></Field>
        <Field label="Accessories"><Input value={assign.accessories} onChange={(e) => setAssign({ ...assign, accessories: e.target.value })} /></Field><Field label="Condition"><Sel value={assign.condition} onChange={(v) => setAssign({ ...assign, condition: v })} options={["Good", "Fair", "Damaged"]} /></Field>
        {assign.no && <div className="sm:col-span-2 flex justify-center"><QRCodeSVG value={assign.no} size={96} /></div>}</div>}
    </Modal>
    <Modal open={issues} onClose={() => setIssues(false)} title={"Devices with issues (" + withIssues.length + ")"}>{withIssues.length ? withIssues.map((x) => <div key={x.no} className="flex flex-wrap items-center gap-2 py-2 border-b border-slate-100 text-[13px]"><Mono v={x.no} /><span>{x.en}</span><span className="text-slate-500">{x.user || "IT stock"}</span><span className="text-red-600">{x.issues.join(", ")}</span><Btn className="ml-auto !px-2 !py-0.5" tone="green" onClick={() => upsert("it", { no: x.no, issues: [] }, "no")}>Resolved</Btn></div>) : <Empty>No open issues.</Empty>}</Modal>
    <Modal open={scan} onClose={() => setScan(false)} title="Scan Barcode / QR"><div className="flex gap-2"><Input list="ytm-it-list" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Type or scan the device code" /><datalist id="ytm-it-list">{s.it.slice(0, 200).map((x) => <option key={x.no} value={x.no} />)}</datalist><Btn tone="orange" onClick={() => { const x = s.it.find((y) => y.no === code.trim()); if (x) { setScan(false); setAssign({ ...x }); setCode(""); } else toast("No device with that code"); }}><Search size={14} /> Find</Btn></div><div className="text-[12px] text-slate-500 mt-2">On a phone, the camera scanner opens from the device's own QR app — type the code shown under the sticker.</div></Modal>
    {toastNode}
  </Page>;
}
function PcImport() {
  const blank = () => ({ model: "", sub: "PC-LP", brand: "Dell", asset: "", supplier: SUPPLIERS[0].name, invoice: "", pay: new Date(today0()).toISOString().slice(0, 10), owner: "Buy", value: "", specs: "", type: "IT asset", method: "Manual entry", freq: "180", remark: "" });
  const [rows, setRows] = useState([blank()]); const [toast, toastNode] = useToast(); const nav = useNavigate();
  const set = (i, k, v) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const COLS = [["model", "Model No"], ["sub", "PC Subtype"], ["brand", "Brand"], ["asset", "Asset No"], ["supplier", "Supplier"], ["invoice", "Invoice No"], ["pay", "Payment Date"], ["owner", "Ownership"], ["value", "Asset Value"], ["specs", "Specs"], ["type", "Asset Type"], ["method", "Import Method"], ["freq", "Maint. Freq (days)"], ["remark", "Remark"]];
  const onFile = async (file) => { const wb = XLSX.read(await file.arrayBuffer()); const js = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" }); setRows(js.map((r) => { const b = blank(); COLS.forEach(([k, l]) => { if (r[l] !== undefined && r[l] !== "") b[k] = String(r[l]); }); return b; })); };
  const saveAll = () => { const ok = rows.filter((r) => r.model); act((st) => { ok.forEach((r) => { const code = r.sub; const n = st.it.filter((x) => x.code === code).length + 1; const no = `TF-${code}-${String(n).padStart(5, "0")}`; st.it.push({ no, cat: code.startsWith("PC") ? "PC" : code.split("-")[0], code, km: "", en: { "PC-LP": "Laptop", "PC-DS": "Desktop", "PC-DS-MINI": "Mini desktop", IPAD: "iPad / tablet", SCN: "Barcode scanner" }[code] || code, brand: r.brand, model: r.model, desk: "", dept: "IT", user: "", ip: "", condition: "Good", status: "In stock", since: r.pay, accessories: "—", issues: [] }); }); }); toast(ok.length + " devices saved to IT stock"); setTimeout(() => nav(BASE + "/pc-transfers"), 900); };
  return <Page crumbs={[["PC & Laptop Transfer", "/pc-transfers"], ["Import PCs"]]} title="Import PCs" km="នាំចូលកុំព្យូទ័រ" right={<div className="flex flex-wrap gap-2"><Btn onClick={() => exportRows("pc-template", [blank()], COLS.map(([k, l]) => ({ key: k, label: l })))}><Download size={14} /> PC Template</Btn><label className="inline-flex"><span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold cursor-pointer hover:bg-slate-50"><Upload size={14} /> Import Excel</span><input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} /></label><Btn onClick={() => setRows((r) => [...r, blank()])}><Plus size={14} /> Add Row</Btn><Btn tone="orange" disabled={!rows.some((r) => r.model)} onClick={saveAll}>Save All</Btn></div>}>
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="text-[12.5px] min-w-[1500px] w-full"><thead><tr className="bg-[#2469df] text-white text-left">{["#", ...COLS.map((c) => c[1]), "Serial (Auto)", "PC Machine No (Auto)", ""].map((h) => <th key={h} className="px-2 py-2 whitespace-nowrap">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-slate-100"><td className="px-2">{i + 1}</td>{COLS.map(([k]) => <td key={k} className="px-1 py-1">{k === "sub" ? <Sel value={r.sub} onChange={(v) => set(i, k, v)} options={["PC-LP", "PC-DS", "PC-DS-MINI", "IPAD", "SCN"]} /> : k === "owner" ? <Sel value={r.owner} onChange={(v) => set(i, k, v)} options={["Buy", "Rent", "Lend"]} /> : <Input value={r[k]} type={k === "pay" ? "date" : "text"} onChange={(e) => set(i, k, e.target.value)} className="!py-1 !px-2 min-w-[110px]" />}</td>)}<td className="px-2 text-slate-400">auto</td><td className="px-2 text-slate-400">auto</td><td><button onClick={() => setRows((x) => x.filter((_, j) => j !== i))} className="text-red-600 px-2">×</button></td></tr>)}</tbody></table></div>
    <div className="text-[12px] text-slate-500 mt-2">Fill at least the Model No. Codes like TF-PC-LP-00023 are given on save.</div>{toastNode}
  </Page>;
}
function PrintSticker() {
  const s = useYtm(); const [cat, setCat] = useState("PC"); const [pick, setPick] = useState({});
  const list = s.it.filter((x) => !cat || x.cat === cat); const chosen = list.filter((x) => pick[x.no]);
  return <Page crumbs={[["PC & Laptop Transfer", "/pc-transfers"], ["Print Sticker"]]} title="Print Sticker" km="បោះពុម្ពស្ទីគ័រ" right={<Btn tone="orange" disabled={!chosen.length} onClick={() => window.print()}><Printer size={14} /> Print {chosen.length || ""}</Btn>}>
    <div className="flex flex-wrap gap-2 mb-3 items-center"><Sel className="!w-40" value={cat} onChange={setCat} placeholder="All types" options={["PC", "DYJ", "IPAD", "SCN", "SW"]} /><Btn onClick={() => setPick(Object.fromEntries(list.map((x) => [x.no, true])))}>Select all</Btn><Btn onClick={() => setPick({})}>Clear</Btn></div>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">{list.map((x) => <button key={x.no} onClick={() => setPick((p) => ({ ...p, [x.no]: !p[x.no] }))} className={"rounded-lg border p-2 bg-white text-center " + (pick[x.no] ? "border-orange-500 ring-2 ring-orange-200" : "border-slate-200")}><QRCodeSVG value={x.no} size={84} /><div className="font-mono text-[11px] font-bold mt-1">{x.no}</div><div className="text-[10.5px] text-slate-500">{FACTORY}</div><div className="text-[10.5px]">{x.en}</div></button>)}</div>
  </Page>;
}

// ---------- Assisted Automation Methods (pre-production plans) ----------
function Plans() {
  const s = useYtm(); const [tab, setTab] = useState("All Ideas"); const [edit, setEdit] = useState(null); const [res, setRes] = useState(null); const [toast, toastNode] = useToast();
  const tabs = ["All Ideas", "Have Problem", "Planning", "Completed", "My Plans"];
  const rows = s.plans.filter((p) => tab === "All Ideas" || (tab === "My Plans" ? p.by === ME.name : tab === "Planning" ? ["Planning", "Draft", "In Progress"].includes(p.status) : p.status === tab));
  const done = s.plans.filter((p) => p.status === "Completed"); const gain = done.length ? Math.round(done.reduce((a, p) => a + (p.after - p.before), 0) / done.length) : 0;
  return <Page crumbs={[["Assisted Automation Methods"]]} title="Assisted Automation Methods" km="ឧបករណ៍ជំនួយ" right={<div className="flex flex-wrap gap-2"><Btn tone="orange" onClick={() => setEdit({ id: "PP-" + Date.now().toString().slice(-5), title: "", by: ME.name, before: 0, after: 0, gain: "", status: "Draft", target: new Date(today0() + 30 * 864e5).toISOString().slice(0, 10), likes: 0, type: "Template", line: "Line 1", desc: "" })}><Plus size={14} /> Prepared New Plan – Before Production Complete</Btn><Btn tone="red" onClick={() => setEdit({ id: "PP-" + Date.now().toString().slice(-5), title: "", by: ME.name, before: 0, after: 0, gain: "", status: "Have Problem", target: new Date(today0() + 14 * 864e5).toISOString().slice(0, 10), likes: 0, type: "Jig", line: "Line 1", desc: "" })}><AlertTriangle size={14} /> Report Problem (Issues)</Btn></div>}>
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-3"><Stat label="Total Topics" value={s.plans.length} /><Stat label="Have Problem" value={s.plans.filter((p) => p.status === "Have Problem").length} tone="red" /><Stat label="Draft" value={s.plans.filter((p) => p.status === "Draft").length} /><Stat label="In Progress" value={s.plans.filter((p) => ["In Progress", "Planning"].includes(p.status)).length} tone="blue" /><Stat label={"Completed (" + gain + "% Gain)"} value={done.length} tone="green" /></div>
    <div className="flex flex-wrap gap-2 mb-3">{tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={"rounded-lg px-3 py-1.5 text-[13px] font-semibold border " + (tab === t ? "bg-[#2469df] text-white border-[#2469df]" : "bg-white border-slate-300")}>{t}</button>)}</div>
    <DataTable name="pre-production-plans" rows={rows} onRow={(p) => setEdit({ ...p })} cols={[{ key: "n", label: "No", value: (p) => s.plans.indexOf(p) + 1 }, { key: "id", label: "Plan No", render: (p) => <Mono v={p.id} /> }, { key: "title", label: "Plan Title / Idea" }, { key: "by", label: "Planned By" }, { key: "before", label: "Before Use %", right: true }, { key: "after", label: "After Use %", right: true }, { key: "gain", label: "Benefit / Gain" }, { key: "m", label: "Media", value: (p) => (p.media ? "📎 " + p.media : "—") }, { key: "target", label: "Target Date" }, { key: "status", label: "Status", render: (p) => <Badge v={p.status} /> },
      { key: "o", label: "Option", csv: () => "", render: (p) => <span className="flex gap-1 items-center"><button title="Like" onClick={(e) => { e.stopPropagation(); upsert("plans", { id: p.id, likes: p.likes + 1 }); }} className="p-1 rounded hover:bg-emerald-50 text-emerald-600 flex items-center gap-0.5"><ThumbsUp size={13} />{p.likes}</button><button title="Unlike" onClick={(e) => { e.stopPropagation(); upsert("plans", { id: p.id, likes: Math.max(0, p.likes - 1) }); }} className="p-1 rounded hover:bg-red-50 text-red-500"><ThumbsDown size={13} /></button>{p.status !== "Completed" && <Btn className="!px-2 !py-0.5" tone="green" onClick={(e) => { e.stopPropagation(); setRes({ ...p }); }}>Upload Result</Btn>}</span> }]} />
    <Modal open={!!edit} onClose={() => setEdit(null)} title={edit && s.plans.some((p) => p.id === edit.id) ? "Plan " + edit.id : "New plan"} foot={<><Btn onClick={() => setEdit(null)}>Cancel</Btn><Btn tone="orange" disabled={!edit?.title} onClick={() => { upsert("plans", { ...edit, before: Number(edit.before), after: Number(edit.after) }); toast("Plan saved"); setEdit(null); }}>Save</Btn></>}>
      {edit && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><div className="sm:col-span-2"><Field label="Plan title / idea" req><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field></div><Field label="Type"><Sel value={edit.type} onChange={(v) => setEdit({ ...edit, type: v })} options={s.planTypes.map((t) => t.type)} /></Field><Field label="Line"><Input value={edit.line} onChange={(e) => setEdit({ ...edit, line: e.target.value })} /></Field>
        <Field label="Before use %"><Input type="number" value={edit.before} onChange={(e) => setEdit({ ...edit, before: e.target.value })} /></Field><Field label="After use %"><Input type="number" value={edit.after} onChange={(e) => setEdit({ ...edit, after: e.target.value })} /></Field><Field label="Benefit / gain"><Input value={edit.gain} onChange={(e) => setEdit({ ...edit, gain: e.target.value })} /></Field><Field label="Target date"><Input type="date" value={edit.target} onChange={(e) => setEdit({ ...edit, target: e.target.value })} /></Field>
        <Field label="Status"><Sel value={edit.status} onChange={(v) => setEdit({ ...edit, status: v })} options={["Draft", "Planning", "In Progress", "Have Problem", "Completed"]} /></Field><Field label="Description"><Input value={edit.desc} onChange={(e) => setEdit({ ...edit, desc: e.target.value })} /></Field></div>}
    </Modal>
    <Modal open={!!res} onClose={() => setRes(null)} title={res ? "Upload result — " + res.title : ""} foot={<><Btn onClick={() => setRes(null)}>Cancel</Btn><Btn tone="green" onClick={() => { upsert("plans", { id: res.id, after: Number(res.after), status: "Completed", media: res.media || "" }); toast("Result saved — plan completed"); setRes(null); }}>Save result</Btn></>}>
      {res && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><Field label="After use %"><Input type="number" value={res.after} onChange={(e) => setRes({ ...res, after: e.target.value })} /></Field><Field label="Photo / video"><label className="block rounded-lg border-2 border-dashed border-slate-300 p-2 text-center text-[12px] text-slate-500 cursor-pointer">{res.media || "Choose file (kept on this device)"}<input type="file" className="hidden" onChange={(e) => setRes({ ...res, media: e.target.files?.[0]?.name || "" })} /></label></Field></div>}
    </Modal>{toastNode}
  </Page>;
}

// ---------- notifications, settings ----------
function Notifications() {
  const s = useYtm(); const nav = useNavigate(); useEffect(() => { markSeen(); }, []);
  return <Page crumbs={[["Notifications"]]} title="Notifications" km="ការជូនដំណឹង"><Card pad={false}>{s.notifications.map((n) => <button key={n.id} onClick={() => nav(BASE + (n.link === "/" ? "/dashboard" : n.link))} className="w-full text-left px-4 py-3 border-b border-slate-100 hover:bg-orange-50 text-[13.5px]"><div>{n.text}</div><div className="text-[11.5px] text-slate-400">{fmtT(n.at)}</div></button>)}{!s.notifications.length && <Empty />}</Card></Page>;
}
function SettingsPage() {
  const s = useYtm(); const [view, setView] = useState(null); const [toast, toastNode] = useToast();
  return <Page crumbs={[["Settings"]]} title="Settings — SOP files" km="ការកំណត់ — ឯកសារ SOP" right={<label><span className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500 bg-orange-500 text-white px-3 py-1.5 text-[13px] font-semibold cursor-pointer"><Upload size={14} /> Upload SOP</span><input type="file" accept=".pdf,.png,.jpg,.docx" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { upsert("sops", { id: Date.now(), title: f.name, type: f.name.split(".").pop().toUpperCase(), uploaded: new Date(today0()).toISOString().slice(0, 10) }); toast("SOP added (name only — the file stays on this device)"); } }} /></label>}>
    <DataTable name="sop-files" rows={s.sops} onRow={setView} cols={[{ key: "title", label: "Title" }, { key: "type", label: "Type" }, { key: "uploaded", label: "Uploaded" }, { key: "x", label: "", csv: () => "", render: (r) => <button onClick={(e) => { e.stopPropagation(); upsert("sops", { id: r.id, gone: true }); act((st) => { st.sops = st.sops.filter((x) => x.id !== r.id); }); }} className="text-red-600 text-[12px]">Delete</button> }]} />
    <Modal open={!!view} onClose={() => setView(null)} title={view?.title}>{view && <div className="text-[13.5px] text-slate-700 space-y-2"><p><b>{view.title}</b></p><ol className="list-decimal pl-5 space-y-1"><li>Line leader scans the machine QR and picks the problem — the dashboard shows Waiting Repair with a timer.</li><li>A mechanic accepts the job — status turns Repairing and the repair timer starts.</li><li>On finish the mechanic fills solution and conditions — downtime minutes are saved.</li><li>Routine maintenance: scan the QR, tick every checklist step, Complete.</li></ol></div>}</Modal>{toastNode}
  </Page>;
}
function NotFound() { return <Page crumbs={[["Not found"]]} title="Page not found"><Card><div className="py-8 text-center text-slate-600">This YTM page does not exist. <Link className="text-orange-600 font-semibold" to={BASE}>Back to Machine Management</Link></div></Card></Page>; }

// ---------- page context for the YTM PA ----------
function PaContext() {
  const { pathname } = useLocation(); useYtm();
  const sub = pathname.replace(/^.*\/dashboard\/ytm\/?/, "");
  const c = ytmCounts();
  usePaPageContext({ page: "YTM — " + (sub ? sub.split("/").map((x) => x.replace(/-/g, " ")).join(" › ") : "Machine Management"), summary: Object.entries(c).map(([k, v]) => `${k}: ${v}`).join(" · ") + ` (${FACTORY}, demo data in this browser)` });
  return null;
}

const OLD = { "system-setup": "/administration", transfers: "/mechanic/scan-transfer", "setup-repair": "/mechanic/repair", "routine-maintenance": "/mechanic/maintenance", analysis: "/dashboard-analytics" };

export default function YtmApp() {
  const { language: lang } = useTranslation(); const setLang = () => {};
  const { pathname } = useLocation();
  const i18nRef = useYtmI18n(lang);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const r = (path, el) => <Route key={path} path={path} element={el} />;
  return (
    <LangCtx.Provider value={lang}>
      {/* YTM draws its own navy frame — hide the shared light module-frame around it (no white rim on top). */}
      <style>{`.module-frame:has(> .module-body > [data-ytm-i18n]){background:transparent!important;box-shadow:none!important;padding-top:0!important;}`}</style>
      <div ref={i18nRef} data-ytm-i18n className={"bg-[#0f172a] rounded-2xl " + (/\/machine-board\/?$/.test(pathname) ? "pb-0" : "min-h-[calc(100vh-56px)] pb-6")}>
        {/* keyed by language: a language switch draws fresh text, so no word is left from the last language */}
        <React.Fragment key={lang}>
        <TopNav lang={lang} setLang={setLang} />
        <PaContext />
        <Routes>
          {r("", <MM.MachineMgmtHub />)}
          {r("dashboard", <M.Dashboard />)}
          {r("machine-request", <MM.MachineRequest />)}
          {r("machine-board", <MachineBoard />)}
          {r("needle-control", <MM.NeedleControl />)}
          {r("spare-parts", <MM.SpareParts />)}
          {r("purchase", <MM.Purchase />)}
          {r("dashboard-analytics", <R.DashboardAnalytics />)}
          {r("tpm-management", <M.TpmManagement />)}
          {r("line-layout", <M.LineLayout />)}
          {r("building-layout", <M.BuildingLayout />)}
          {r("building-layout-machine", <M.BuildingLayoutMachine />)}
          {r("machine-layout", <M.MachineLayout />)}
          {r("building-floor-plan", <M.BuildingFloorPlan />)}
          {r("machine-temporary-in-line", <M.TempLine />)}
          {r("machine-stock-take", <M.StockTake />)}
          {r("pre-production-plans", <Plans />)}
          {r("reporter", <M.ReporterHub />)}
          {r("reporter/scan-machine-oil-leak-problem", <M.OilLeak />)}
          {r("reporter/report-problem", <M.ReportProblem />)}
          {r("mechanic", <K.MechanicHub />)}
          {r("mechanic/machine-to-building", <M.MachineToBuilding />)}
          {r("mechanic/scan-maintenance", <M.ScanMaintenance />)}
          {r("mechanic/machine-transfer-factory", <K.TransferOut />)}
          {r("mechanic/machine-receive-factory", <K.ReceiveIn />)}
          {r("mechanic/scan-transfer", <K.ScanTransfer />)}
          {r("mechanic/machines", <K.MachinesList />)}
          {r("mechanic/machines/info", <K.MachineInfo />)}
          {r("mechanic/machine-invoices", <K.Invoices />)}
          {r("mechanic/maintenance", <K.MaintenanceSchedule />)}
          {r("mechanic/maintenance-histories", <K.MaintenanceHistories />)}
          {r("mechanic/scan-repair", <K.ScanRepair />)}
          {r("mechanic/repair", <K.RepairHistories />)}
          {r("mechanic/machine-report", <K.MachineReport />)}
          {r("mechanic/analytics", <K.Analytics />)}
          {r("mechanic/broken-sewing-needle-histories", <K.BrokenNeedles />)}
          {r("mechanic/machine-check-stock-in", <K.CheckStockIn />)}
          {r("mechanic/move-machines", <K.MoveMachines />)}
          {r("mechanic/mechanic-evaluation", <K.Evaluation />)}
          {r("mechanic/machine-sale", <K.MachineSale />)}
          {r("requests", <Requests />)}
          {r("requests/review", <Requests review />)}
          {r("report", <R.ReportHub />)}
          {r("report/mechanic-performance", <R.MechanicPerformance />)}
          {r("report/sewing-machine-payment-report", <R.RentalReport />)}
          {r("report/machine-problem-report", <R.ProblemReport />)}
          {r("report/machine-usage-report", <R.UsageReport />)}
          {r("report/machine-usage-report-v2", <R.UsageReportV2 />)}
          {r("report/machine-repair-quantity", <R.RepairQuantity />)}
          {r("report/machine-daily-status", <R.DailyStatus />)}
          {r("report/working-hour-by-line-report", <R.WorkingHourByLine />)}
          {r("report/repair-ticket-list", <R.RepairTicketList />)}
          {r("report/maintenance-ticket-list", <R.MaintenanceTicketList />)}
          {r("report/mechanic-master-list", <R.MechanicMasterList />)}
          {r("report/machine-stock-take", <R.StockTakeReport />)}
          {r("report/machine-oil-leak-problem-report", <R.OilLeakReport />)}
          {r("report/maintenance-call-report", <R.MaintenanceCallReport />)}
          {r("report/it-asset-report", <R.ItAssetReport />)}
          {r("pc-transfers", <PcTransfers />)}
          {r("pc-transfers/import", <PcImport />)}
          {r("pc-transfers/print-sticker", <PrintSticker />)}
          {r("administration", <A.AdminHub />)}
          {r("administration/machine-name", <A.MachineNames />)}
          {r("administration/repair-type", <A.RepairTypes />)}
          {r("administration/maintenance-checklist", <A.Checklists />)}
          {r("administration/brands", <A.Brands />)}
          {r("administration/supplier", <A.Suppliers />)}
          {r("administration/motor-type", <A.MotorTypes />)}
          {r("administration/building", <A.Buildings />)}
          {r("administration/sewing-line", <A.SewingLines />)}
          {r("administration/location", <A.Locations />)}
          {r("administration/blocks-bins", <A.BlocksBins />)}
          {r("administration/role-permission", <A.Roles />)}
          {r("administration/users", <A.Users />)}
          {r("administration/building-permission", <A.BuildingPermissions />)}
          {r("administration/line-permission", <A.LinePermissions />)}
          {r("administration/mechanical-team-leader-structure", <A.TeamStructure />)}
          {r("administration/machine-data-import", <A.DataImport />)}
          {r("administration/alert-alarm-repair", <A.Alarms />)}
          {r("administration/language", <A.Language />)}
          {r("administration/tool-editor-database", <A.ToolEditor />)}
          {r("administration/machine-import-method", <A.ImportMethods />)}
          {r("administration/asset-type", <A.AssetTypes />)}
          {r("administration/user-activity", <A.UserActivity />)}
          {r("administration/departments", <A.Departments />)}
          {r("administration/pre-production-plan-types", <A.PlanTypes />)}
          {r("notifications", <Notifications />)}
          {r("settings", <SettingsPage />)}
          {Object.entries(OLD).map(([k, v]) => <Route key={k} path={k} element={<Navigate to={BASE + v} replace />} />)}
          {r("*", <NotFound />)}
        </Routes>
        </React.Fragment>
      </div>
    </LangCtx.Provider>
  );
}
