import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Check, X, Search, MessageCircle, FileBarChart, Download, Plus } from 'lucide-react';
import BotModules from '../chatbot/bot-modules';
import { FullList } from '../components/AgentDesk';
import { TempDesk } from '../components/AdminDesks';
import { loadRequests, saveRequests, stageOf, decide, dayOffset } from './store';

// Temporary Worker Request list — HR check → HR approval → GM. Demo rows live in the browser (see ./store).
const STEP = {
    approved: { t: 'Approved', c: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    rejected: { t: 'Rejected', c: 'bg-rose-100 text-rose-700 border-rose-200' },
    pending: { t: 'Waiting', c: 'bg-amber-100 text-amber-700 border-amber-200' },
};
const Step = ({ v }) => (v ? <span className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-semibold ${STEP[v].c}`}>{STEP[v].t}</span> : <span className="text-slate-300">—</span>);
const STAGE_LABEL = { hrCheck: 'Waiting for HR check', hrApproval: 'Waiting for HR approval', gm: 'Waiting for GM', approved: 'Approved', rejected: 'Rejected', pending: 'Pending' };

const fmt = (iso) => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };

const RequestWorkerList = ({ onBack }) => {
    const navigate = useNavigate();
    const [isBotOpen, setIsBotOpen] = useState(false);
    // HR PA greets on land, pre-scoped to Temp worker requests pill.
    useEffect(() => {
        const t = setTimeout(() => setIsBotOpen(true), 700);
        return () => clearTimeout(t);
    }, []);
    const [rows, setRows] = useState(() => loadRequests());
    const [fromDate, setFromDate] = useState(dayOffset(-30));
    const [toDate, setToDate] = useState(dayOffset(0));
    const [applied, setApplied] = useState({ from: dayOffset(-30), to: dayOffset(0) });
    const [picked, setPicked] = useState(() => new Set());
    const [view, setView] = useState(null);
    const [report, setReport] = useState(false);
    const [flash, setFlash] = useState('');

    const shown = useMemo(() => rows.filter((r) => (!applied.from || r.requestDate >= applied.from) && (!applied.to || r.requestDate <= applied.to)), [rows, applied]);
    const say = (m) => { setFlash(m); setTimeout(() => setFlash(''), 2600); };
    const update = (next) => { setRows(next); saveRequests(next); };

    const handleBack = () => (onBack ? onBack() : navigate(-1));
    const handleSearch = () => { setApplied({ from: fromDate, to: toDate }); setPicked(new Set()); };
    const handleClear = () => { setFromDate(''); setToDate(''); setApplied({ from: '', to: '' }); setPicked(new Set()); };

    const decidePicked = (ok) => {
        const targets = shown.filter((r) => picked.has(r.no) && ['hrCheck', 'hrApproval', 'gm'].includes(stageOf(r)));
        if (!targets.length) { say('Tick one or more requests that are waiting for a step first.'); return; }
        const ids = new Set(targets.map((r) => r.no));
        update(rows.map((r) => (ids.has(r.no) ? decide(r, ok) : r)));
        setPicked(new Set());
        say(`${targets.length} request${targets.length > 1 ? 's' : ''} ${ok ? 'approved at the current step' : 'rejected'}.`);
    };

    const exportCsv = () => {
        const head = ['No', 'Request date', 'Requestor', 'Department', 'Worker type', 'Shift', 'Male', 'Female', 'Total', 'Start', 'End', 'Hourly rate USD', 'HR check', 'HR approval', 'GM', 'Status', 'Reason'];
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [head.map(esc).join(',')].concat(shown.map((r) => [r.no, r.requestDate, r.requestor, r.department, r.workerType, r.shift, r.male, r.female, r.male + r.female, r.startDate, r.endDate, r.hourlyRate ?? '', r.hrCheck ?? '', r.hrApproval ?? '', r.gm ?? '', STAGE_LABEL[stageOf(r)], r.reason].map(esc).join(',')));
        const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `temp-worker-requests-${applied.from || 'all'}-${applied.to || 'all'}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
    };

    const totals = useMemo(() => {
        const by = {};
        shown.forEach((r) => {
            const k = r.department;
            by[k] = by[k] || { requests: 0, workers: 0, approved: 0 };
            by[k].requests += 1;
            by[k].workers += r.male + r.female;
            if (stageOf(r) === 'approved') by[k].approved += r.male + r.female;
        });
        return by;
    }, [shown]);

    const allPicked = shown.length > 0 && shown.every((r) => picked.has(r.no));

    return (
        <div className="fixed inset-0 bg-slate-100 flex flex-col animate-in fade-in duration-500 z-[200]">
            {/* Header */}
            <div className="bg-white p-4 border-b flex items-center gap-4 flex-shrink-0 shadow-sm relative z-[201]">
                <div className="hidden md:block w-32"></div>
                <div className="flex-1 flex flex-col items-center gap-2">
                    <div className="flex items-center gap-3">
                        <button onClick={handleBack} className="flex items-center gap-2 px-4 py-2 hover:bg-slate-700 rounded transition-colors flex-shrink-0 bg-slate-600 text-white font-semibold text-sm" aria-label="Go back">
                            <ArrowLeft size={16} /> Back
                        </button>
                        <button onClick={() => navigate('/')} className="w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 border-slate-300 hover:border-slate-400 transition-all hover:scale-110 cursor-pointer flex-shrink-0" title="Home">
                            <img src={`${process.env.PUBLIC_URL || ''}/logo.jpg`} alt="Home" className="w-full h-full object-cover" />
                        </button>
                    </div>
                    <div className="text-center leading-tight">
                        <div className="text-xs text-slate-500">សំណើកម្មករបណ្ដោះអាសន្ន</div>
                        <h1 className="text-xl md:text-2xl font-bold text-slate-800 underline">Temporary Worker Request</h1>
                    </div>
                </div>
                <div className="hidden md:block w-32"></div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-auto">
                <div className="bg-white min-h-full p-3 md:p-6">
                    <div className="mb-4 flex justify-end"><button onClick={() => navigate('/dashboard/temp-worker-request/form')} className="px-5 py-3 bg-orange-700 text-white rounded-xl font-bold hover:bg-orange-600 flex items-center gap-2"><Plus size={16} /> New request</button></div>
                    <TempDesk rows={rows} stageOf={stageOf} onOpen={setView} />
                    {flash && <div className="mb-3 rounded-lg bg-slate-800 text-white text-sm px-3 py-2">{flash}</div>}
                    <FullList count={rows.length}>
                    <div>
                    <div className="flex flex-col lg:flex-row justify-between items-start gap-3 mb-4">
                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="relative">
                                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pr-9 w-40" aria-label="From date" />
                                <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                            </div>
                            <span className="text-slate-600 font-medium">to</span>
                            <div className="relative">
                                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pr-9 w-40" aria-label="To date" />
                                <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                            </div>
                            <button onClick={handleSearch} className="px-4 py-2 border-2 border-blue-600 text-blue-600 rounded-lg font-semibold hover:bg-blue-50 flex items-center gap-2"><Search size={16} /> Search</button>
                            <button onClick={handleClear} className="px-4 py-2 border-2 border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 flex items-center gap-2"><X size={16} /> Clear</button>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <button onClick={() => navigate('/dashboard/temp-worker-request/form')} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 flex items-center gap-2"><Plus size={16} /> New request</button>
                            <button onClick={() => decidePicked(true)} className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 flex items-center gap-2"><Check size={16} /> Approve selected</button>
                            <button onClick={() => decidePicked(false)} className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 flex items-center gap-2"><X size={16} /> Reject selected</button>
                            <button onClick={() => setReport(true)} className="px-4 py-2 border-2 border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 flex items-center gap-2"><FileBarChart size={16} /> Monthly report</button>
                            <button onClick={exportCsv} className="px-4 py-2 border-2 border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 flex items-center gap-2"><Download size={16} /> Export CSV</button>
                        </div>
                    </div>

                    <div className="mb-2 text-xs text-slate-500">{shown.length} request{shown.length === 1 ? '' : 's'} · {shown.reduce((a, r) => a + r.male + r.female, 0)} workers asked · demo data, TEST FACTORY CO LTD</div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm border-collapse min-w-[880px]">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th rowSpan={2} className="px-2 py-2 border border-slate-200 text-center"><input type="checkbox" aria-label="Select all" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(shown.map((r) => r.no)))} /></th>
                                    <th rowSpan={2} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-left">NO. / DATE</th>
                                    <th rowSpan={2} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-center">HR CHECK</th>
                                    <th rowSpan={2} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-center">HR APPROVAL</th>
                                    <th rowSpan={2} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-center">GM</th>
                                    <th rowSpan={2} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-left">REQUESTOR</th>
                                    <th rowSpan={2} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-left">DEPARTMENT</th>
                                    <th rowSpan={2} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-left">WORKER TYPE</th>
                                    <th colSpan={3} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-center">WORKERS</th>
                                    <th rowSpan={2} className="px-3 py-2 border border-slate-200 text-slate-600 font-bold text-xs text-center">ACTION</th>
                                </tr>
                                <tr>
                                    <th className="px-3 py-1 border border-slate-200 text-slate-600 font-bold text-xs text-center">M</th>
                                    <th className="px-3 py-1 border border-slate-200 text-slate-600 font-bold text-xs text-center">F</th>
                                    <th className="px-3 py-1 border border-slate-200 text-slate-600 font-bold text-xs text-center">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {shown.length === 0 ? (
                                    <tr><td colSpan={12} className="text-center py-16 text-slate-500">No requests in this date range. Clear the dates to see all requests.</td></tr>
                                ) : shown.map((r) => (
                                    <tr key={r.no} className="hover:bg-blue-50 transition-colors">
                                        <td className="px-2 py-3 border border-slate-200 text-center"><input type="checkbox" aria-label={`Select ${r.no}`} checked={picked.has(r.no)} onChange={() => setPicked((p) => { const n = new Set(p); n.has(r.no) ? n.delete(r.no) : n.add(r.no); return n; })} /></td>
                                        <td className="px-3 py-3 border border-slate-200"><div className="font-semibold text-slate-800">{r.no}</div><div className="text-xs text-slate-500">{fmt(r.requestDate)}</div></td>
                                        <td className="px-3 py-3 border border-slate-200 text-center"><Step v={r.hrCheck} /></td>
                                        <td className="px-3 py-3 border border-slate-200 text-center"><Step v={r.hrApproval} /></td>
                                        <td className="px-3 py-3 border border-slate-200 text-center"><Step v={r.gm} /></td>
                                        <td className="px-3 py-3 border border-slate-200 text-slate-700">{r.requestor}</td>
                                        <td className="px-3 py-3 border border-slate-200 text-slate-700">{r.department}</td>
                                        <td className="px-3 py-3 border border-slate-200 text-slate-700">{r.workerType}</td>
                                        <td className="px-3 py-3 border border-slate-200 text-center tabular-nums">{r.male}</td>
                                        <td className="px-3 py-3 border border-slate-200 text-center tabular-nums">{r.female}</td>
                                        <td className="px-3 py-3 border border-slate-200 text-center font-semibold tabular-nums">{r.male + r.female}</td>
                                        <td className="px-3 py-3 border border-slate-200 text-center"><button onClick={() => setView(r)} className="text-blue-600 hover:text-blue-700 font-semibold text-sm">View</button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    </div>
                    </FullList>
                </div>
            </div>

            {view && (
                <div className="fixed inset-0 z-[260] bg-black/40 flex items-center justify-center p-3" onClick={() => setView(null)}>
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div><div className="text-xs text-slate-500">Temporary worker request</div><div className="text-lg font-bold text-slate-800">{view.no}</div><div className="text-xs font-semibold text-slate-600 mt-0.5">{STAGE_LABEL[stageOf(view)]}</div></div>
                            <button onClick={() => setView(null)} className="p-1 rounded hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
                        </div>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                            {[['Requestor', view.requestor], ['Department', view.department], ['Worker type', view.workerType], ['Shift', view.shift], ['Workers', `${view.male + view.female} (${view.male} M · ${view.female} F)`], ['Hourly rate', view.hourlyRate ? `$${Number(view.hourlyRate).toFixed(2)}` : '—'], ['Start', fmt(view.startDate)], ['End', fmt(view.endDate)], ['Requested', fmt(view.requestDate)]].map(([k, v]) => (
                                <React.Fragment key={k}><dt className="text-slate-500">{k}</dt><dd className="text-slate-800 font-medium">{v}</dd></React.Fragment>
                            ))}
                        </dl>
                        <div className="mt-3 text-sm"><div className="text-slate-500">Reason</div><div className="text-slate-800">{view.reason}</div></div>
                        <div className="mt-3 flex gap-2 text-xs"><span>HR check <Step v={view.hrCheck} /></span><span>HR approval <Step v={view.hrApproval} /></span><span>GM <Step v={view.gm} /></span></div>
                        {['hrCheck', 'hrApproval', 'gm'].includes(stageOf(view)) && (
                            <div className="mt-4 flex gap-2">
                                <button onClick={() => { const n = decide(view, true); update(rows.map((r) => (r.no === n.no ? n : r))); setView(n); }} className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 flex items-center gap-2"><Check size={16} /> Approve this step</button>
                                <button onClick={() => { const n = decide(view, false); update(rows.map((r) => (r.no === n.no ? n : r))); setView(n); }} className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 flex items-center gap-2"><X size={16} /> Reject</button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {report && (
                <div className="fixed inset-0 z-[260] bg-black/40 flex items-center justify-center p-3" onClick={() => setReport(false)}>
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div><div className="text-xs text-slate-500">Monthly report · {applied.from ? fmt(applied.from) : 'all'} – {applied.to ? fmt(applied.to) : 'all'}</div><div className="text-lg font-bold text-slate-800">Temporary workers by department</div></div>
                            <button onClick={() => setReport(false)} className="p-1 rounded hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
                        </div>
                        <table className="w-full text-sm">
                            <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Department</th><th className="py-1 text-right">Requests</th><th className="py-1 text-right">Workers asked</th><th className="py-1 text-right">Approved</th></tr></thead>
                            <tbody>
                                {Object.entries(totals).map(([k, v]) => <tr key={k} className="border-t"><td className="py-1.5">{k}</td><td className="py-1.5 text-right tabular-nums">{v.requests}</td><td className="py-1.5 text-right tabular-nums">{v.workers}</td><td className="py-1.5 text-right tabular-nums">{v.approved}</td></tr>)}
                                <tr className="border-t font-bold"><td className="py-1.5">Total</td><td className="py-1.5 text-right">{shown.length}</td><td className="py-1.5 text-right">{Object.values(totals).reduce((a, v) => a + v.workers, 0)}</td><td className="py-1.5 text-right">{Object.values(totals).reduce((a, v) => a + v.approved, 0)}</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* HR PA — indigo bubble (hidden while panel open) */}
            {!isBotOpen && (
                <button onClick={() => setIsBotOpen(true)} className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-full shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 flex items-center justify-center group" aria-label="Ask HR PA" title="Ask HR PA">
                    <MessageCircle className="w-8 h-8 group-hover:rotate-12 transition-transform" />
                </button>
            )}

            {isBotOpen && (
                <BotModules
                    onClose={() => setIsBotOpen(false)}
                    moduleContext="Request Worker List"
                    currentVersion="yai1"
                    botsFilter={["hr-bot"]}
                    initialTopic="Temp worker requests"
                />
            )}
        </div>
    );
};

export default RequestWorkerList;
