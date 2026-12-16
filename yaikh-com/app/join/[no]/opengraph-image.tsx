/* Share-preview image for yaikh.com/join/<no> (Facebook, Telegram).
 * next/og cannot shape Khmer, so this card is English only: logo, company,
 * the job titles and the closing date. The full Khmer poster is on the page. */
import { ImageResponse } from "next/og";
import { getDb } from "@/lib/mongo";
import { COMPANY, JP_NO, dateEn } from "@/lib/job-post";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Job opportunity";

const LOGO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#4f46e5"/></linearGradient></defs><circle cx="60" cy="60" r="57" fill="url(#g)"/><text x="60" y="76" text-anchor="middle" font-family="Arial" font-weight="800" font-size="40" fill="#fff">TF</text></svg>'
)}`;

export default async function Image({ params }: { params: { no: string } }) {
  const no = decodeURIComponent(params.no || "");
  let titles: string[] = [];
  let closes = "";
  let salary = "";
  try {
    if (JP_NO.test(no)) {
      const db = await getDb();
      const p = await db.collection("job_postings").findOne({ no });
      if (p) {
        titles = (Array.isArray(p.titles) ? p.titles : []).map((t: { en?: string; km?: string }) => t.en || "").filter(Boolean);
        closes = p.closing_at ? dateEn(String(p.closing_at)) : "";
        const s = p.salary || {};
        if (s.show && (s.min || s.max)) salary = s.min && s.max && s.min !== s.max ? `$${s.min} – $${s.max} / month` : `$${s.max || s.min} / month`;
      }
    }
  } catch {}
  if (!titles.length) titles = ["Factory positions"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "56px 70px",
          background: "linear-gradient(135deg, #04121c 0%, #0b3b47 60%, #0e7490 100%)",
          color: "#e6fbff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} width={90} height={90} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>{COMPANY.name}</div>
            <div style={{ display: "flex", fontSize: 26, color: "#9fd3dc" }}>{`${COMPANY.city} · via Yai`}</div>
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 46, fontSize: 72, fontWeight: 900, color: "#ffffff" }}>We are hiring</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 24 }}>
          {titles.slice(0, 3).map((t) => (
            <div key={t} style={{ display: "flex", fontSize: 34, fontWeight: 700, padding: "10px 26px", borderRadius: 999, border: "3px solid #2dd4bf", color: "#5eead4" }}>
              {t}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", fontSize: 28, color: "#cffafe" }}>
          <div style={{ display: "flex" }}>{salary || "Apply on yaikh.com/join"}</div>
          <div style={{ display: "flex" }}>{closes ? `Closes ${closes}` : no}</div>
        </div>
      </div>
    ),
    size
  );
}
