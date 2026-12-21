/* Server start (Next 14 instrumentation hook): warm the routes a demo visitor hits first, so the first request after
 * a deploy is not the one paying for route compile + Mongo connect + seeding (Payroll Management feed ~9 s cold). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const port = process.env.PORT || "3000";
  const ym = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7); // Phnom Penh month
  const urls = ["/api/payroll-runs?feed=1", `/api/payroll-runs?ym=${ym}`, `/api/hr-attendance?payroll=${ym}`, "/api/workforce-master?status=active", "/api/hr-pay-profiles"];
  setTimeout(() => {
    urls.forEach((u, i) => setTimeout(() => { fetch(`http://127.0.0.1:${port}${u}`).catch(() => undefined); }, i * 1500));
  }, 5000);
}
