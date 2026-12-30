/* The four Claude certificates in two groups, each with its own colour: the architect path is orange, the developer path
 * is blue (Gamini, 2026-12-30). With `onChange` a student picks one; without it the student's own one is marked. */
import { Check } from "lucide-react";
import { PATHS, type Path } from "@/lib/exam-program";
import { Lines, useCopy } from "./ui";

const GROUPS = [
  { name: "Architect", box: "border-yai-orange bg-orange-50", title: "text-[#A8430A]", on: "border-yai-orange-dark bg-white ring-2 ring-yai-orange-dark", pill: "bg-[#A8430A]", radio: "accent-[#A8430A]" },
  { name: "Developer", box: "border-yai-blue bg-blue-50", title: "text-yai-blue", on: "border-yai-blue bg-white ring-2 ring-yai-blue", pill: "bg-yai-blue", radio: "accent-yai-blue" },
];

export default function PathGroups({ value, onChange }: { value?: Path | string; onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  const { say } = useCopy();
  return (
    <div className="mt-2 space-y-3 text-yai-navy">
      {GROUPS.map((g) => (
        <div key={g.name} role="group" aria-label={`${g.name} path`} className={`rounded-2xl border-2 p-3 ${g.box}`}>
          <p className={`px-1 text-[17px] font-bold ${g.title}`}><Lines of={say(`path.${g.name}`)} rest="" /></p>
          <div className="mt-2 space-y-2">
            {PATHS.filter((p) => p.startsWith(g.name)).map((p) => {
              const level = p.split(" ")[1];
              const mine = p === value;
              const Row = onChange ? "label" : "div";
              return (
                <Row key={p} aria-current={!onChange && mine ? "true" : undefined} className={`flex min-h-[52px] items-center gap-3 rounded-xl border px-3 py-2.5 ${mine ? g.on : "border-slate-300 bg-white/60"} ${onChange ? "cursor-pointer" : ""}`}>
                  {onChange
                    ? <input type="radio" name="path" value={p} checked={mine} onChange={onChange} className={`h-5 w-5 shrink-0 ${g.radio}`} />
                    : <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${mine ? `${g.pill} text-white` : "border border-slate-300"}`}>{mine && <Check size={16} aria-hidden="true" />}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[16px] font-bold leading-snug">
                      Claude Certified {g.name}
                      <span className={`rounded-full px-2.5 py-0.5 text-[14px] text-white ${g.pill}`}>{level}</span>
                    </span>
                    {level === "Professional" && <span className="mt-1 block text-[14px] font-normal"><Lines of={say("path.after")} rest="text-slate-600" /></span>}
                  </span>
                </Row>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
