import React from "react";
import { EGOV_COLUMNS } from "../data/egov";
import "./EGovHub.css";

/* E-Government: one tower per department, side by side like the home page. Every logo tile is the same size; a department
   with many systems gets a wider tower (2 or 3 tiles across). A tile opens the government's own site in a new tab; staff
   sign in there themselves. Nothing is sent from here. */
const LOGO = `${process.env.PUBLIC_URL || ""}/egov/logos/`;
const across = (c) => { const n = c.systems.length + (c.more || []).length; return n > 12 ? 3 : n > 5 ? 2 : 1; };

const Tiles = ({ items }) => <div className="egov-tiles">
  {items.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" title={s.by}>
    <img src={`${LOGO}${s.logo}.webp`} alt="" /><b>{s.name}</b><span>{s.use}</span>
  </a>)}
</div>;

export default function EGovHub() {
  return <div className="egov"><div className="egov-towers">
    {EGOV_COLUMNS.map((c) => <section key={c.title} className="egov-tower" style={{ "--n": across(c) }} aria-label={c.title}>
      <h3>{c.title}</h3>
      {c.systems.length ? <Tiles items={c.systems} /> : <p>No government system</p>}
      {c.more && <><h4>Other licences</h4><Tiles items={c.more} /></>}
    </section>)}
  </div></div>;
}
