import React from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink, KeyRound } from "lucide-react";
import { EGOV_COLUMNS } from "../data/egov";
import "./EGovHub.css";

/* E-Government, laid out like the home page: department headings, the official logos underneath on plain white tiles.
   A tile opens the government's own site in a new tab; staff sign in there themselves. Nothing is sent from here. */
const LOGO = `${process.env.PUBLIC_URL || ""}/egov/logos/`;

export default function EGovHub() {
  const navigate = useNavigate();
  return <div className="egov">
    <div className="egov-cols">
      {EGOV_COLUMNS.map((c) => <section key={c.title} className={`egov-col ${c.span === 2 ? "is-wide" : ""}`} aria-label={c.title}>
        <h3>{c.title}</h3>
        <div className="egov-tiles">
          {c.systems.map((s) => <div key={s.id} className={`egov-tile ${s.first ? "is-first" : ""}`}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" title={s.by}>
              <img src={`${LOGO}${s.logo}.webp`} alt="" className={s.wide ? "is-wide" : ""} />
              <b>{s.name}</b><span className="egov-use">{s.use}</span>
              <i className="egov-go" aria-hidden="true">{s.go === "login" ? <KeyRound /> : <ExternalLink />}</i>
            </a>
            {s.first && <em className="egov-first">Get this first</em>}
            {s.demo && <button type="button" onClick={() => navigate(s.demo)}>Yai demo</button>}
          </div>)}
          {!c.systems.length && <p className="egov-none">No government system</p>}
        </div>
        {c.more && <div className="egov-more">
          <h4>Other licences</h4>
          {c.more.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" title={s.by}>
            <img src={`${LOGO}${s.logo}.webp`} alt="" /><span><b>{s.name}</b><span className="egov-use">{s.use}</span></span>
          </a>)}
        </div>}
      </section>)}
    </div>
    <p className="egov-note"><span><KeyRound /> <span>Opens the official login</span></span><span><ExternalLink /> <span>Opens the official website</span></span><span>GDT E-Filing is open Monday to Friday 7:45–18:30 and Saturday 7:45–12:00</span></p>
  </div>;
}
