import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, FileText } from 'lucide-react';
import ShippingFormModal from './ShippingFormModal';
import VideoViewer from '../components/VideoViewer';
import DocumentViewer from '../components/DocumentViewer';
import { FullList } from '../components/AgentDesk';
import ShippingDesk from './ShippingDesk';

// The demo request list — exported so the Shipping PA answers from the same rows as this page.
export const SHIPPING_REQUESTS = [
  {
    code: '255',
    gmStatus: 'Approved',
    gmUser: 'TAN WEI MING',
    gmDate: '2026-04-08 07:34:16',
    accStatus: 'Pending',
    requestedBy: 'CHEA SOPHEAP',
    payFor: '1. Forwarder Handling Charge',
    amount: '4,018.14 USD',
    total: '4,018.14 USD',
    date: '04-07-2026',
  },
  {
    code: '255-b', // Duplicate code from image
    gmStatus: 'Approved',
    gmUser: 'TAN WEI MING',
    gmDate: '2026-04-08 07:34:17',
    accStatus: 'Pending',
    requestedBy: 'CHEA SOPHEAP',
    payFor: '1. Forwarder Handling Charge',
    amount: '678.06 USD',
    total: '678.06 USD',
    date: '04-07-2026',
  },
  {
    code: '254',
    gmStatus: 'Approved',
    gmUser: 'TAN WEI MING',
    gmDate: '2026-04-07 08:22:47',
    accStatus: 'Approved',
    accUser: 'Keo Malis',
    accDate: '2026-04-08 10:24:16',
    requestedBy: 'CHEA SOPHEAP',
    payFor: '1. Forwarder Handling Charge',
    amount: '1,929.45 USD',
    total: '1,929.45 USD',
    date: '04-06-2026',
  },
  {
    code: '253',
    gmStatus: 'Approved',
    gmUser: 'TAN WEI MING',
    gmDate: '2026-04-06 09:12:00',
    accStatus: 'Pending',
    requestedBy: 'CHEA SOPHEAP',
    payFor: '1. Port Authority Fees',
    amount: '350.00 USD',
    total: '350.00 USD',
    date: '04-05-2026',
  },
  {
    code: '252',
    gmStatus: 'Pending',
    accStatus: 'Pending',
    requestedBy: 'CHEA SOPHEAP',
    payFor: '1. Trucking and Local Transport',
    amount: '890.50 USD',
    total: '890.50 USD',
    date: '04-05-2026',
  },
  {
    code: '251',
    gmStatus: 'Approved',
    gmUser: 'TAN WEI MING',
    gmDate: '2026-04-04 14:05:33',
    accStatus: 'Approved',
    accUser: 'Keo Malis',
    accDate: '2026-04-04 15:30:10',
    requestedBy: 'CHEA SOPHEAP',
    payFor: '1. Customs Clearance Fee',
    amount: '1,450.00 USD',
    total: '1,450.00 USD',
    date: '04-03-2026',
  },
  {
    code: '250',
    gmStatus: 'Approved',
    gmUser: 'TAN WEI MING',
    gmDate: '2026-04-02 11:22:15',
    accStatus: 'Pending',
    requestedBy: 'CHEA SOPHEAP',
    payFor: '1. Cargo Insurance',
    amount: '225.00 USD',
    total: '225.00 USD',
    date: '04-01-2026',
  },
  {
    code: '249',
    gmStatus: 'Approved',
    gmUser: 'TAN WEI MING',
    gmDate: '2026-03-31 08:45:00',
    accStatus: 'Approved',
    accUser: 'Keo Malis',
    accDate: '2026-03-31 09:12:44',
    requestedBy: 'CHEA SOPHEAP',
    payFor: '1. Ocean Freight Charges',
    amount: '6,780.00 USD',
    total: '6,780.00 USD',
    date: '03-30-2026',
  }
];

// The rows were typed in for April 2026: move every date so the newest request is from yesterday.
{
  const DAY = 864e5, off = Math.round((Date.now() - DAY - new Date(2026, 3, 7).getTime()) / DAY), p2 = (n) => String(n).padStart(2, '0');
  const move = (y, m, d) => new Date(new Date(y, m - 1, d, 12).getTime() + off * DAY);
  SHIPPING_REQUESTS.forEach((r) => {
    const [m, d, y] = r.date.split('-').map(Number); const x = move(y, m, d);
    r.date = `${p2(x.getMonth() + 1)}-${p2(x.getDate())}-${x.getFullYear()}`;
    ['gmDate', 'accDate'].forEach((k) => { if (r[k]) { const [a, t] = r[k].split(' '); const z = move(...a.split('-').map(Number)); r[k] = `${z.getFullYear()}-${p2(z.getMonth() + 1)}-${p2(z.getDate())} ${t}`; } });
  });
}

const ShippingRequest = ({ onBack }) => {
  const navigate = useNavigate();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [detail, setDetail] = useState(null);
  const [rejected, setRejected] = useState({});

  const CE_VIDEO_PATH = "/assets/short-video-training/ce.mp4";
  const CE_REPORT_PATH = "/assets/report-training/ce-shipping-request-audit.html";

  const requests = SHIPPING_REQUESTS;


  // Demo only: the request sheet opens in a print window (Save as PDF from there).
  const printRequest = (row) => {
    const w = window.open('', '_blank');
    if (!w) return;
    const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    w.document.write(`<!doctype html><html><head><title>Shipping Request ${esc(row.code)}</title><style>body{font:14px Arial;margin:40px;color:#111}h1{font-size:20px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin-top:16px}td{border:1px solid #ccc;padding:8px}td:first-child{width:35%;font-weight:bold;background:#f5f5f5}</style></head><body><h1>TEST FACTORY CO., LTD.</h1><div>Shipping Request No. ${esc(row.code)} · demo data</div><table><tr><td>Requested by</td><td>${esc(row.requestedBy)}</td></tr><tr><td>Pay for</td><td>${esc(row.payFor)}</td></tr><tr><td>Amount</td><td>${esc(row.amount)}</td></tr><tr><td>Total</td><td>${esc(row.total)}</td></tr><tr><td>Date</td><td>${esc(row.date)}</td></tr><tr><td>GM</td><td>${esc(row.gmStatus)} ${esc(row.gmUser)} ${esc(row.gmDate)}</td></tr><tr><td>Accounting</td><td>${esc(rejected[row.code] ? 'Rejected' : row.accStatus)} ${esc(row.accUser)} ${esc(row.accDate)}</td></tr></table><script>setTimeout(()=>print(),300)<\/script></body></html>`);
    w.document.close();
  };

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(-1);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#f1f3f4] w-full">
      
      {/* Top Header - White */}
      <div className="bg-white px-8 py-3 w-full shrink-0 flex items-center justify-between border-b shadow-sm z-30">
        <h1 className="text-2xl font-black text-[#1e3a8a] ">Shipping Request</h1>
        <div className="flex items-center gap-2">
            <button
                onClick={() => setSelectedVideo(CE_VIDEO_PATH)}
                className="p-2 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center shrink-0 border border-slate-300"
                title="Video Training"
            >
                <Video size={20} className="text-blue-600" />
            </button>
            <button
                onClick={() => setSelectedDocument(CE_REPORT_PATH)}
                className="p-2 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center shrink-0 border border-slate-300 mr-4"
                title="Report Training"
            >
                <FileText size={20} className="text-blue-600" />
            </button>
        </div>
      </div>

      <div className="hidden">
        <button
          onClick={handleBack}
          className="bg-white border border-slate-200 text-slate-700 px-5 py-2 rounded shadow-sm text-xs font-black uppercase hover:bg-slate-50 transition-colors"
        >
          BACK
        </button>
      </div>

      <div className="flex-1 w-full overflow-auto px-6 pb-8">
        <div className="pt-6 flex flex-col">
          
          <div className="flex justify-end mb-6 shrink-0">
            <button 
                onClick={() => setShowAddModal(true)}
                className="bg-[#2563eb] text-white px-8 py-2.5 rounded-md font-bold text-sm tracking-wide shadow-sm hover:bg-blue-700 transition"
            >
                Add Request
            </button>
          </div>

          <ShippingDesk requests={requests} rejected={rejected} onOpen={setDetail} />
          <FullList count={requests.length}>
          <div className="w-full overflow-x-auto flex-1">
            <table className="w-full text-center border-collapse text-xs whitespace-nowrap">
                <thead className="bg-[#e5e7eb] border-b-2 border-white">
                    <tr>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">CODE</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">REJECT</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">GM</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">ACC</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">REQUESTOR</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">NOT</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">AMOUNT</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">TOTAL</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">DATE</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">FILE</th>
                    <th className="py-4 px-2 uppercase font-black text-slate-800">ACTIONS</th>
                    </tr>
                </thead>
                <tbody>
                    {requests.map((row, index) => (
                    <tr key={row.code} className={`border-b-4 border-white ${index % 2 === 0 ? 'bg-[#f3f4f6]' : 'bg-white'}`}>
                        <td className="py-6 px-4 font-bold text-slate-700">{row.code}</td>
                        <td className="py-6 px-4">
                            {rejected[row.code] ? (
                                <span className="bg-slate-200 text-slate-600 px-4 py-1.5 rounded-full font-bold text-[11px]">Rejected</span>
                            ) : (
                                <button onClick={() => { if (window.confirm(`Reject request ${row.code}? (demo only, not saved)`)) setRejected((r) => ({ ...r, [row.code]: true })); }} className="bg-[#64748b] text-white px-5 py-2 rounded-md font-semibold text-[11px]">Reject</button>
                            )}
                        </td>
                        <td className="py-6 px-4">
                            <div className="flex flex-col items-center gap-1">
                                {row.gmStatus === 'Approved' ? (
                                    <>
                                        <span className="bg-[#dcfce7] text-[#22c55e] px-4 py-1.5 rounded-full font-bold text-[11px]">
                                            Approved
                                        </span>
                                        <span className="text-[9px] text-slate-400 font-medium uppercase mt-1 leading-tight text-center whitespace-nowrap">{row.gmUser}<br/>{row.gmDate}</span>
                                    </>
                                ) : (
                                    <span className="bg-[#fee2e2] text-[#ef4444] px-5 py-2 rounded-full font-bold text-[11px]">
                                        Pending
                                    </span>
                                )}
                            </div>
                        </td>
                        <td className="py-6 px-4">
                            <div className="flex flex-col items-center gap-1">
                                {row.accStatus === 'Approved' ? (
                                    <>
                                        <span className="bg-[#dcfce7] text-[#22c55e] px-4 py-1.5 rounded-full font-bold text-[11px]">
                                            Approved
                                        </span>
                                        <span className="text-[9px] text-slate-400 font-medium mt-1 leading-tight text-center whitespace-nowrap">{row.accUser}<br/>{row.accDate}</span>
                                    </>
                                ) : (
                                    <span className="bg-[#fee2e2] text-[#ef4444] px-5 py-2 rounded-full font-bold text-[11px]">
                                        Pending
                                    </span>
                                )}
                            </div>
                        </td>
                        <td className="py-6 px-4">
                            <div className="flex flex-col items-center gap-1.5">
                                <span className="w-12 h-12 rounded bg-blue-100 text-blue-700 font-black text-sm flex items-center justify-center">{row.requestedBy.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                                <span className="font-bold text-[11px] text-slate-900">{row.requestedBy}</span>
                            </div>
                        </td>
                        <td className="py-6 px-4 font-bold text-slate-600 text-left min-w-[200px]">
                            {row.payFor}
                        </td>
                        <td className="py-6 px-4 font-bold text-slate-800">
                            {row.amount}
                        </td>
                        <td className="py-6 px-4 font-bold text-slate-800">
                            {row.total}
                        </td>
                        <td className="py-6 px-4 font-bold text-slate-800">
                            {row.date}
                        </td>
                        <td className="py-6 px-4">
                            <button onClick={() => printRequest(row)} className="bg-[#dc2626] text-white px-4 py-2 rounded-md font-bold text-[11px]">PDF</button>
                        </td>
                        <td className="py-6 px-4">
                            <div className="flex flex-col gap-1.5 items-center justify-center">
                                <button onClick={() => setDetail(row)} className="bg-[#22c55e] text-white px-5 py-1.5 rounded text-[11px] font-bold w-20 shadow-sm transition hover:scale-105">Detail</button>
                                <button onClick={() => setDetail(row)} className="bg-[#3b82f6] text-white px-5 py-1.5 rounded text-[11px] font-bold w-20 shadow-sm transition hover:scale-105">View</button>
                                <button onClick={() => printRequest(row)} className="bg-[#ef4444] text-white px-5 py-1.5 rounded text-[11px] font-bold w-20 shadow-sm transition hover:scale-105">PDF</button>
                            </div>
                        </td>
                    </tr>
                    ))}
                </tbody>
            </table>
          </div>
          </FullList>

          <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6 px-4 shrink-0 text-xs font-bold text-slate-500">
            <div>
              Showing 1 to {requests.length} of {requests.length} results
            </div>
          </div>
        </div>
      </div>


      {detail && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 text-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-[#1e3a8a]">Shipping Request {detail.code}</h3>
              <button onClick={() => setDetail(null)} className="text-slate-400 hover:text-slate-700 text-xl leading-none">×</button>
            </div>
            {[
              ['Requested by', detail.requestedBy],
              ['Pay for', detail.payFor],
              ['Amount', detail.amount],
              ['Total', detail.total],
              ['Date', detail.date],
              ['GM', `${detail.gmStatus}${detail.gmUser ? ` · ${detail.gmUser}` : ''}${detail.gmDate ? ` · ${detail.gmDate}` : ''}`],
              ['Accounting', `${rejected[detail.code] ? 'Rejected' : detail.accStatus}${detail.accUser ? ` · ${detail.accUser}` : ''}${detail.accDate ? ` · ${detail.accDate}` : ''}`],
            ].map(([k, v]) => (
              <div key={k} className="flex border-b border-slate-100 py-2"><span className="w-32 font-bold text-slate-500">{k}</span><span className="flex-1 text-slate-800">{v}</span></div>
            ))}
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => printRequest(detail)} className="bg-[#ef4444] text-white px-4 py-2 rounded font-bold text-xs">PDF</button>
              <button onClick={() => setDetail(null)} className="bg-slate-100 text-slate-700 px-4 py-2 rounded font-bold text-xs">Close</button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && <ShippingFormModal onClose={() => setShowAddModal(false)} />}

      {selectedVideo && (
        <VideoViewer
          videoPath={selectedVideo}
          onClose={() => setSelectedVideo(null)}
        />
      )}

      {selectedDocument && (
        <DocumentViewer
          documentPath={selectedDocument}
          onClose={() => setSelectedDocument(null)}
        />
      )}
    </div>
  );
};

export default ShippingRequest;
