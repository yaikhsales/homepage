// Friendly "page not found" for a mistyped or old /experience link (audit 2026-12-21: such links showed a blank
// white page or an empty "No data available" table). Khmer above English.
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-white shadow-xl border border-slate-200 p-6 text-center">
        <img src={`${process.env.PUBLIC_URL || ""}/logo.jpg`} alt="Yai" className="w-14 h-14 rounded-full mx-auto mb-3 object-cover" />
        <div className="text-sm text-slate-500">រកមិនឃើញទំព័រនេះទេ</div>
        <h1 className="text-xl font-black text-slate-800">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">There is no page at <code className="px-1 rounded bg-slate-100 text-slate-700 break-all">/experience{pathname}</code>. The link may be mistyped or out of date.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button onClick={() => navigate("/")} className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 flex items-center gap-2"><Home size={16} /> ទំព័រដើម · Module home</button>
          <button onClick={() => navigate(-1)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 flex items-center gap-2"><ArrowLeft size={16} /> Back</button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
