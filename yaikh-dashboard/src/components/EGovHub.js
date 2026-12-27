import React from "react";
import { EGOV_COLUMNS } from "../data/egov";
import "./EGovHub.css";

/* E-Government: one box per department, two boxes side by side, every logo tile the same size.
   A tile opens the government's own site in a new tab; staff sign in there themselves. Nothing is sent from here. */
const LOGO = `${process.env.PUBLIC_URL || ""}/egov/logos/`;
const ORDER = ["Accountant", "HR", "ADMIN", "Shipping", "CSR", "Billing"];
const DEPARTMENTS = ORDER.map((t) => EGOV_COLUMNS.find((c) => c.title === t));

function Box({ title, items }) {
  return <section className={`egov-box ${items.length > 8 && title === "ADMIN" ? "is-full" : ""}`} aria-label={title}>
    <h3>{title}</h3>
    {items.length ? <div className="egov-tiles">
      {items.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" title={s.by}>
        <img src={`${LOGO}${s.logo}.webp`} alt="" /><b>{s.name}</b><span>{s.use}</span>
      </a>)}
    </div> : <p>No government system</p>}
  </section>;
}

export default function EGovHub() {
  return <div className="egov">
    <div className="egov-grid">{DEPARTMENTS.map((c) => <Box key={c.title} title={c.title} items={c.systems} />)}</div>
    <h2 className="egov-part">Other licences</h2>
    <div className="egov-grid">{DEPARTMENTS.filter((c) => c.more).map((c) => <Box key={c.title} title={c.title} items={c.more} />)}</div>
  </div>;
}
