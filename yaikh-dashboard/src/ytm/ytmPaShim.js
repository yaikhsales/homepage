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
      if (m[1]) {
        const topic = decodeURIComponent(m[2] || "");
        if (y.ytmCounts()[topic] !== undefined) return json({ ok: true, topic, items: y.ytmItems(topic) });
        return orig(input, init);
      }
      let base = { ok: true, counts: {} };
      try { const r = await orig(input, init); if (r.ok) base = await r.json(); } catch (e) { /* offline: demo data only */ }
      return json({ ...base, ok: true, counts: { ...(base.counts || {}), ...y.ytmCounts() } });
    } catch (e) {
      return orig(input, init);
    }
  };
}
export {};
