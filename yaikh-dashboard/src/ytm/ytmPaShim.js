/* The YTM department PA (chips, badges, greeting, item lists) reads /api/notifications/ytm. The YTM demo keeps
   its machines in this browser, so those answers are merged with the demo data here — the PA and the YTM pages
   then show the same numbers. Tiny on purpose: the demo data loads only when the PA asks about YTM. */
if (typeof window !== "undefined" && window.fetch && !window.__ytmFetchShim) {
  const orig = window.fetch.bind(window);
  window.__ytmFetchShim = true;
  const json = (o) => new Response(JSON.stringify(o), { status: 200, headers: { "Content-Type": "application/json" } });
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const m = url.match(/\/api\/notifications\/ytm(\/items)?(?:\?topic=([^&#]*))?$/);
    if (!m || (init && init.method && init.method.toUpperCase() !== "GET")) return orig(input, init);
    try {
      const y = await import("./ytmStore");
      const x = await import("./YtmMachineMgmt"); // Machine Management: spare parts below minimum + open new-machine requests
      const mm = x.mmOf(y.getYtm());
      const extra = { "Spare parts stock": mm.spares.filter((p) => p.qty < p.min), "New machine requests": mm.mreqs.filter((r) => r.status !== "Done") };
      const extraItems = (k) => (k === "Spare parts stock" ? extra[k].map((p) => ({ _id: p.code, no: p.code, title: p.name, description: `${p.qty} ${p.unit} in stock · minimum ${p.min} · bin ${p.bin}`, status: "pending", dept: "YTM", requester: { name: "Store" } }))
        : extra[k].map((r) => ({ _id: r.id, no: r.id, title: r.line + " " + r.station, description: `${r.sub} · ${r.style} · ${r.status}`, status: r.status === "Requested" ? "pending" : "in_progress", dept: "YTM", requester: { name: r.by }, deadline: new Date(r.need).toISOString() })));
      const counts = () => ({ ...y.ytmCounts(), "Spare parts stock": extra["Spare parts stock"].length, "New machine requests": extra["New machine requests"].length });
      if (m[1]) {
        const topic = decodeURIComponent(m[2] || "");
        if (extra[topic]) return json({ ok: true, topic, items: extraItems(topic) });
        if (y.ytmCounts()[topic] !== undefined) return json({ ok: true, topic, items: y.ytmItems(topic) });
        return orig(input, init);
      }
      let base = { ok: true, counts: {} };
      try { const r = await orig(input, init); if (r.ok) base = await r.json(); } catch (e) { /* offline: demo data only */ }
      return json({ ...base, ok: true, counts: { ...(base.counts || {}), ...counts() } });
    } catch (e) {
      return orig(input, init);
    }
  };
}
export {};
