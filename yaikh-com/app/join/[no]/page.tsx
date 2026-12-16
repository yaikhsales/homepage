/* https://yaikh.com/join/<JP-no> — the link a factory shares on Facebook or
 * Telegram. It is the home page with that job post open in JOIN Yai; this
 * file only adds the share preview (title, text, image) for that post. */
import type { Metadata } from "next";
import Home from "../../page";
import { getDb } from "@/lib/mongo";
import { COMPANY, JP_NO, dateEn } from "@/lib/job-post";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { no: string } }): Promise<Metadata> {
  const no = decodeURIComponent(params.no || "");
  let titles = "";
  let closes = "";
  try {
    if (JP_NO.test(no)) {
      const db = await getDb();
      const p = await db.collection("job_postings").findOne({ no });
      if (p) {
        titles = (Array.isArray(p.titles) ? p.titles : []).map((t: { en?: string; km?: string }) => t.en || t.km).join(", ");
        closes = p.closing_at ? dateEn(String(p.closing_at)) : "";
      }
    }
  } catch {}
  const title = titles ? `${COMPANY.name} is hiring: ${titles}` : `${COMPANY.name} · Job opportunity`;
  const description = `ឱកាសការងារ · Apply on Yai${closes ? ` · closes ${closes}` : ""}.`;
  return {
    title,
    description,
    openGraph: { title, description, url: `https://yaikh.com/join/${no}`, type: "website", siteName: "Yai" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function JoinPage() {
  return <Home />;
}
