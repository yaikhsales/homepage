// Phones (<768px) only: the department grid of the home page as a readable list.
// The desktop grid (SectionContainer × 3, zoomed to the screen width) shrinks to
// ~30% on a phone, so its names fall under 8px and the right columns are cut.
// Here each section is a header, each department a label, and its agents sit
// 3 per row with their face and full name. Same data, same click handler.
import React from "react";
import { useTranslation } from "../translate/TranslationContext";

const SECTION_BG = {
  "admin-section": "linear-gradient(135deg, rgba(10,31,71,0.95) 0%, rgba(30,77,170,0.85) 100%)",
};

export default function PhoneHome({ sections, onModuleClick }) {
  const { translateModuleTitle } = useTranslation();
  return (
    <div className="w-full px-3 pb-24 flex flex-col gap-5">
      {sections.map((section) => (
        <section key={section.id} className="flex flex-col gap-3">
          <h2
            className="rounded-lg h-10 flex items-center justify-center text-white font-bold text-[15px] shadow-md border border-white/10"
            style={{
              backgroundImage:
                SECTION_BG[section.id] ||
                (section.isCentral
                  ? "linear-gradient(135deg, #021E16 0%, #064E3B 100%)"
                  : "linear-gradient(135deg, rgba(16,185,129,0.85) 0%, rgba(52,211,153,0.7) 100%)"),
            }}
          >
            {translateModuleTitle(section.title)}
          </h2>
          {(section.groups || []).map((group) => {
            const mods = (group.modules || []).filter((m) => m.status !== "coming-soon" || m.image);
            if (!mods.length) return null;
            return (
              <div key={group.id} className="flex flex-col gap-2">
                {group.title && (
                  <div className="text-[12px] font-bold uppercase tracking-wider text-cyan-200/90 px-1">
                    {translateModuleTitle(group.title)}
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2 m-keep">
                  {mods.map((m) => {
                    const soon = m.status === "coming-soon";
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={soon}
                        onClick={() => onModuleClick(m)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl bg-white px-1.5 pt-2 pb-2 min-h-[104px] shadow-sm active:scale-95 transition ${soon ? "opacity-50" : ""}`}
                      >
                        <img
                          src={`${process.env.PUBLIC_URL}/${m.image || `IMG/icons/${m.id}.png`}`}
                          alt=""
                          className="w-14 h-14 rounded-xl object-contain"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = `${process.env.PUBLIC_URL}/IMG/unavail.avif`;
                          }}
                        />
                        <span className="text-[12px] leading-tight font-semibold text-slate-700 text-center break-words w-full">
                          {/* a long name breaks after its slash, not inside a word */}
                          {String(translateModuleTitle(m.title)).replace(/([a-z]\/)([A-Z])/, "$1\n$2").split("\n").map((x, i) => <React.Fragment key={x}>{i > 0 && <wbr />}{x}</React.Fragment>)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
