// HR · the slim page frame shared by Organization chart, Section list and Worker directory (Gamini 2026-12-17):
// a fixed page under the top bar (clear of the open PA), ONE 44px toolbar row that starts with the HR view
// picker, and a scrolling body. No in-page back / camera / report buttons — the top bar has them.
import React from "react";
import { useNavigate } from "react-router-dom";
import { NAV_BOTTOM } from "../components/ScreenTop";
import { HR_NAV } from "./hr";

export function HrViewSelect({ current }) {
  const navigate = useNavigate();
  return (
    <select value={current} onChange={(e) => navigate(HR_NAV.find((n) => n.view === e.target.value).path)} className="shrink-0 rounded-lg border border-slate-800 bg-slate-800 px-1.5 py-1 text-xs font-bold text-white w-[11.5rem]" title="HR view">
      {HR_NAV.map((n) => <option key={n.view} value={n.view}>{n.title}</option>)}
    </select>
  );
}

/** <HrBar current="sections" tools={<…toolbar items…>} dark>{body}</HrBar> */
export default function HrBar({ current, tools, dark, children }) {
  return (
    <div className="yai-pa-popup fixed left-0 right-0 bottom-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden" style={{ top: NAV_BOTTOM }}>
      <div className="h-11 px-3 border-b border-slate-100 bg-white shrink-0 flex items-center gap-2">
        <HrViewSelect current={current} />
        {tools}
      </div>
      <div className={`flex-1 min-h-0 overflow-auto ${dark ? "bg-slate-900 text-slate-200 px-3 md:px-5 py-3" : "bg-slate-50"}`}>{children}</div>
    </div>
  );
}
