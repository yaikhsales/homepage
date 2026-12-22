/* Sales records for the Sales PA: /api/sales (the Sales module's view) + /api/sales/force (Sales Force), 30 s cache.
 * The same two calls the Sales pages make, so the PA's figures are the pages' figures. Fake demo data only. */
let cache = null;
let at = 0;
export async function loadSales() {
  if (cache && Date.now() - at < 30e3) return cache;
  const [d, f] = await Promise.all([fetch("/api/sales").then((r) => r.json()), fetch("/api/sales/force").then((r) => r.json()).catch(() => null)]);
  if (!d?.ok) throw new Error(d?.error || "no data");
  cache = { ...d, sf: f?.ok ? f : null }; at = Date.now();
  return cache;
}
