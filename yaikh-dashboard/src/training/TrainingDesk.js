// Training, three types (Gamini 2026-12-27): short videos on the phone with a question at the end, classroom training with a
// QR scan in and out and the certificate in the worker's app, and outside courses such as CGTI. Sample data; nothing is saved.
import React, { useRef, useState } from "react";
import { Check, X, Award, GraduationCap, Smartphone, Play, QrCode, RotateCcw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AgentHero, askAgent } from "../components/AgentDesk";

const VIDEO = "/assets/short-video-training/new-updated-vd/y-shop.mp4";
const time = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(11, 16);
const ANSWERS = [["The old needle", true], ["Nothing", false], ["A photo", false]];

const Phone = ({ children }) => <div className="mx-auto w-[248px] h-[430px] rounded-[34px] bg-slate-900 p-2.5 shadow-xl"><div className="relative w-full h-full rounded-[26px] bg-white overflow-hidden flex flex-col">{children}</div></div>;
const Column = ({ n, Icon, title, text, children }) => (
  <section className="bg-white rounded-2xl ring-1 ring-slate-200 shadow-sm p-5 flex flex-col">
    <div className="flex items-start gap-3 mb-4"><span className="w-11 h-11 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0"><Icon size={22} aria-hidden="true" /></span><div><h2 className="text-[17px] font-black text-slate-900 leading-snug">{title}</h2><p className="text-[14px] text-slate-600">{text}</p></div></div>
    {children}
  </section>
);
const Certificate = ({ course }) => (
  <div className="m-3 mt-4 flex-1 rounded-xl border-4 border-double border-amber-500 bg-amber-50 p-3 text-center flex flex-col items-center justify-center">
    <Award size={46} className="text-amber-600" aria-hidden="true" /><div className="mt-2 text-[17px] font-black text-slate-900">Certificate</div><div className="mt-1 text-[14px] font-bold text-slate-800">Chan Sreymom</div><div className="mt-1 text-[13px] text-slate-600">{course}</div>
    <span className="mt-3 bg-white p-1.5 rounded"><QRCodeSVG value="YAI-CERT-SAMPLE" size={58} /></span><div className="mt-2 text-[12px] text-slate-500">Sample data</div>
  </div>
);

export default function TrainingDesk() {
  const v = useRef(null);
  const [ask, setAsk] = useState(false), [picked, setPicked] = useState(null);
  const [inAt, setIn] = useState(""), [outAt, setOut] = useState("");
  const right = picked !== null && ANSWERS[picked][1];
  const replay = () => { setAsk(false); setPicked(null); if (v.current) { v.current.currentTime = 0; v.current.play().catch(() => {}); } };
  const scan = () => { if (!inAt) setIn(time()); else setOut(time()); };
  return (
    <div className="space-y-5">
      <AgentHero agent="HR agent" checked={24} checkedLabel="workers checked." need={3} needLabel="need training." stats={[{ value: 21, label: "Passed" }, { value: 2, label: "Certificates that end soon" }]}
        action={<button onClick={() => askAgent("hr-bot", "Which workers need training this month, and which certificates end soon?")} className="rounded-xl bg-orange-700 hover:bg-orange-600 px-4 py-3 text-[14px] font-bold">Who needs training?</button>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Column Icon={Smartphone} title="Short video on the phone" text="One question at the end.">
          <Phone>
            <div className="relative bg-black h-[172px] shrink-0"><video ref={v} src={VIDEO} className="w-full h-full object-cover" muted playsInline autoPlay preload="metadata" onEnded={() => setAsk(true)} />{!ask && <button onClick={() => { if (v.current) v.current.pause(); setAsk(true); }} className="absolute bottom-2 right-2 rounded-lg bg-white/95 text-slate-900 text-[12.5px] font-bold px-2.5 py-1.5">Go to the question</button>}</div>
            <div className="p-3 flex-1 flex flex-col">
              <div className="text-[14px] font-black text-slate-900">How to take a new needle</div>
              {!ask ? <div className="mt-6 text-center text-slate-500"><Play size={30} className="mx-auto" aria-hidden="true" /><div className="mt-1 text-[13px]">Watch first</div></div> : <>
                <div className="mt-2 text-[13.5px] text-slate-700">What must you bring back first?</div>
                <div className="mt-2 space-y-1.5">{ANSWERS.map(([a, ok], i) => <button key={a} onClick={() => setPicked(i)} className={`w-full rounded-lg px-3 py-2 text-left text-[13.5px] font-bold ring-1 flex items-center gap-2 ${picked === i ? (ok ? "bg-emerald-600 text-white ring-emerald-600" : "bg-rose-600 text-white ring-rose-600") : "ring-slate-300 text-slate-800 hover:ring-orange-500"}`}><span className="flex-1">{a}</span>{picked === i && (ok ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />)}</button>)}</div>
                <div className="mt-auto flex items-center justify-between" aria-live="polite"><span className={`text-[13.5px] font-black ${right ? "text-emerald-700" : "text-rose-700"}`}>{picked === null ? "" : right ? "Correct, passed" : "Not correct, try again"}</span><button onClick={replay} aria-label="Watch again" className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"><RotateCcw size={16} /></button></div>
              </>}
            </div>
          </Phone>
        </Column>
        <Column Icon={QrCode} title="Training in the classroom" text="Scan in, scan out, and the certificate is in the app.">
          <Phone>
            {outAt ? <Certificate course="Fire safety training" /> : <div className="p-4 flex-1 flex flex-col items-center text-center">
              <div className="text-[15px] font-black text-slate-900">Fire safety training</div>
              <span className="mt-4 bg-white ring-2 ring-slate-200 rounded-xl p-3"><QRCodeSVG value={inAt ? "YAI-CLASS-OUT" : "YAI-CLASS-IN"} size={132} level="M" /></span>
              <div className="mt-3 text-[13.5px] text-slate-600">{inAt ? "The class is running" : "The code is on the classroom door"}</div>
              <button onClick={scan} className="mt-auto w-full rounded-xl bg-orange-700 hover:bg-orange-600 text-white text-[15px] font-bold py-3">{inAt ? "Scan out" : "Scan in"}</button>
            </div>}
          </Phone>
          <div className="mt-4 flex justify-center gap-6 text-[14px] text-slate-600">{[["In", inAt], ["Out", outAt]].map(([l, x]) => <span key={l}><span>{l}</span> <b className="tabular-nums text-slate-900">{x || "--:--"}</b></span>)}{outAt && <button onClick={() => { setIn(""); setOut(""); }} className="text-orange-700 font-bold">Start again</button>}</div>
        </Column>
        <Column Icon={GraduationCap} title="Outside courses" text="Training centres such as CGTI.">
          <div className="space-y-2.5 flex-1">{[["Sewing supervisor course", "CGTI", 4, "Supervisors"], ["Sewing machine repair", "CGTI", 2, "Mechanics"], ["First aid", "Training centre", 6, "Workers"]].map(([c, by, n, who]) => (
            <div key={c} className="rounded-xl bg-slate-50 ring-1 ring-slate-200 p-4"><div className="flex items-start gap-3"><div className="flex-1"><div className="text-[15px] font-black text-slate-900">{c}</div><div className="text-[13px] text-slate-500">{by}</div></div><div className="text-right"><div className="text-[22px] leading-none font-black text-orange-700 tabular-nums">{n}</div><div className="text-[12.5px] text-slate-500">{who}</div></div></div></div>))}
          </div>
          <button onClick={() => askAgent("hr-bot", "Who should go to an outside course next, and why?")} className="mt-4 rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-[14px] font-bold px-4 py-2.5 self-start">Suggest who should go</button>
          <p className="mt-3 text-[13px] text-slate-500">Sample data. The training centre decides the dates and seats.</p>
        </Column>
      </div>
    </div>
  );
}
