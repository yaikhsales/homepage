// CSR · Air › Switch (Fan & Pump) — the fans and cooling-pad pumps by zone: state, last change, mode,
// the linked air sensor. DISPLAY ONLY: switching is done at the panel — there is no toggle or button of
// any kind on this screen. Data: csr view air-switches (display_only: true).
import React, { useState } from "react";
import { Power } from "lucide-react";
import { useView, useDeviceParam, num, Chip, Select, Table, Screen } from "./csr";
import { PIC, Wall, Grid, Badge, DeviceCard, place } from "./aiot";

const AirSwitches = ({ onBack }) => {
  const asked = useDeviceParam();
  const [f, setF] = useState({ factory: "", kind: "", state: "" });
  const { d, error, loading, reload } = useView({ view: "air-switches", factory: f.factory || undefined, kind: f.kind || undefined, state: f.state || undefined });
  const rows = d.rows || [];
  return (
    <Screen onBack={onBack} heading="Air switches — fans & pumps" sub={d.subtitle} summary={d.summary} loading={loading} error={error} onReload={reload}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Select label="Factory" value={f.factory} onChange={(v) => setF({ ...f, factory: v })} options={(d.filters || {}).factory} />
        <Select label="Kind" value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={(d.filters || {}).kind} />
        <Select label="State" value={f.state} onChange={(v) => setF({ ...f, state: v })} options={(d.filters || {}).state} />
        <Chip tone="grey"><Power size={10} className="inline -mt-px mr-1" />display only — switching is done at the panel</Chip>
      </div>
      <Wall className="mb-3">
        {rows.length ? <Grid>{rows.map((r) => { const [name, where] = place(r.area); return <DeviceCard key={r.device} on={r.device === asked} pic={PIC.switch} name={name} place={where} id={r.device} badge={<span className="flex flex-wrap justify-center gap-1.5"><Badge tone="sky">{r.kind === "pump" ? "Pump" : "Fan"}</Badge><Badge tone={r.state === "on" ? "green" : "amber"}>{r.state === "on" ? "On" : "Off"}</Badge></span>} figs={[["Mode", r.mode], ["Since", String(r.last_change || "").slice(5)]]} />; })}</Grid>
          : <div className="p-3 text-sm text-slate-500">{error || (loading ? "Loading…" : "No devices match.")}</div>}
      </Wall>
      <Table columns={d.columns} rows={rows} max={420} dense loading={loading} error={error} onRetry={reload} labels={{ last_change: "Last change", linked_sensor: "Linked sensor" }} widths={{ area: "16rem", note: "16rem" }} render={{
        device: (v) => <span className="font-bold text-white">{v}</span>,
        state: (v) => <Chip tone={v === "on" ? "green" : "grey"}>{String(v).toUpperCase()}</Chip>,
      }} />
      <div className="mt-2 text-xs text-slate-500">{num(rows.length)} devices shown · status only, nothing here switches anything</div>
    </Screen>
  );
};

export default AirSwitches;
