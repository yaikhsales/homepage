/* Interview invite — sent when HR books an interview in YHR → Recruitment.
 *
 * Goes out on the channel the applicant gave at JOIN Yai:
 *   email    → ecom@yaikh.com (Microsoft Graph, sendEcomMail). Dormant until
 *              the MICROSOFT_* variables are set: status "not_configured".
 *   telegram → a bot can only message someone who has started it, so this
 *              needs JOIN_TG_BOT_TOKEN plus the applicant's chat id
 *              (candidate.telegram_chat_id). Until then: "telegram_setup_needed".
 *   phone only → "no_channel" (HR calls them).
 * Khmer above English; Chinese above English for Chinese (lang "zh") posts.
 * Never throws — returns the status stored on the interview as `invite`.
 */
import "server-only";
import type { Db } from "mongodb";
import { IntegrationUnavailableError, MicrosoftGraphError, sendEcomMail } from "@/lib/subscription-email";

export type Invite = {
  channel: "email" | "telegram" | "none";
  status: "sent" | "not_configured" | "telegram_setup_needed" | "no_channel" | "failed";
  to: string | null;
  lang: "km" | "zh";
  at: Date;
  error?: string;
};

type Iv = {
  no: string;
  mode: string;
  location: string | null;
  meeting_link: string | null;
  scheduled_at: string;
  duration_min: number;
  position: string | null;
};
type Cand = {
  no: string;
  name_en?: string | null;
  name_kh?: string | null;
  email?: string | null;
  telegram?: string | null;
  telegram_chat_id?: string | number | null;
  job_posting_no?: string | null;
};

const COMPANY = "TEST FACTORY CO LTD";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function when(iso: string, locale: string) {
  return new Date(iso).toLocaleString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Phnom_Penh" });
}

export function buildInvite(iv: Iv, c: Cand, lang: "km" | "zh") {
  const name = c.name_en || c.name_kh || "";
  const pos = iv.position || "";
  const online = iv.mode !== "onsite";
  const app = iv.mode === "teams" ? "Microsoft Teams" : iv.mode === "zoom" ? "Zoom" : "";
  const place = online ? `${app}${iv.meeting_link ? `: ${iv.meeting_link}` : " (link to follow)"}` : iv.location || COMPANY;
  const en = [
    `Dear ${name},`,
    `Thank you for applying to ${COMPANY} for ${pos}. We would like to invite you to an interview.`,
    `When: ${when(iv.scheduled_at, "en-GB")} (about ${iv.duration_min} minutes)`,
    online ? `Where: online on ${place}` : `Where: ${place}`,
    online ? "Please join a few minutes early with your camera on." : "Please arrive 10 minutes early and bring your ID card.",
    `Reference: ${iv.no}`,
  ];
  const local =
    lang === "zh"
      ? [
          `${name} 您好，`,
          `感谢您应聘 ${COMPANY} 的「${pos}」职位。我们诚邀您参加面试。`,
          `时间：${when(iv.scheduled_at, "zh-CN")}（约 ${iv.duration_min} 分钟）`,
          online ? `地点：线上 ${place}` : `地点：${place}`,
          online ? "请提前几分钟进入会议并打开摄像头。" : "请提前10分钟到达，并携带身份证。",
          `编号：${iv.no}`,
        ]
      : [
          `ជូនចំពោះ ${c.name_kh || name}`,
          `សូមអរគុណសម្រាប់ការដាក់ពាក្យនៅ ${COMPANY} សម្រាប់មុខតំណែង ${pos}។ យើងសូមអញ្ជើញអ្នកមកសម្ភាសន៍។`,
          `ពេលវេលា៖ ${when(iv.scheduled_at, "km-KH")} (ប្រហែល ${iv.duration_min} នាទី)`,
          online ? `ទីកន្លែង៖ តាមអនឡាញ ${place}` : `ទីកន្លែង៖ ${place}`,
          online ? "សូមចូលរួមមុនពេលបន្តិច ហើយបើកកាមេរ៉ា។" : "សូមមកដល់មុន ១០ នាទី ហើយយកអត្តសញ្ញាណប័ណ្ណមកជាមួយ។",
          `លេខយោង៖ ${iv.no}`,
        ];
  const subject = lang === "zh" ? `面试邀请 Interview invitation — ${pos} · ${COMPANY}` : `ការអញ្ជើញសម្ភាសន៍ Interview invitation — ${pos} · ${COMPANY}`;
  const text = `${local.join("\n")}\n\n${en.join("\n")}`;
  const block = (lines: string[], font: string) =>
    `<div style="font-family:${font};font-size:15px;line-height:1.6;color:#0f172a">${lines.map((l) => `<p style="margin:0 0 8px">${esc(l)}</p>`).join("")}</div>`;
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f8fafc">
<div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:24px">
<div style="font:700 13px Arial;letter-spacing:.08em;color:#2563eb;margin-bottom:12px">${esc(COMPANY)} · INTERVIEW</div>
${block(local, lang === "zh" ? "'PingFang SC','Microsoft YaHei',Arial" : "'Khmer OS Battambang','Noto Sans Khmer',Arial")}
<hr style="border:0;border-top:1px solid #e2e8f0;margin:16px 0">
${block(en, "Arial,Helvetica,sans-serif")}
</div></body></html>`;
  return { subject, text, html };
}

async function tgSend(chatId: string | number, text: string) {
  const token = process.env.JOIN_TG_BOT_TOKEN;
  if (!token) return "telegram_setup_needed";
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    });
    const j = await r.json().catch(() => null);
    return r.ok && j?.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export async function sendInterviewInvite(db: Db, iv: Iv, c: Cand): Promise<Invite> {
  let lang: "km" | "zh" = "km";
  if (c.job_posting_no) {
    const post = await db.collection("job_postings").findOne({ no: c.job_posting_no }, { projection: { lang: 1 } }).catch(() => null);
    if (post?.lang === "zh") lang = "zh";
  }
  const at = new Date();
  const msg = buildInvite(iv, c, lang);
  if (c.email) {
    try {
      await sendEcomMail({ to: c.email, subject: msg.subject, html: msg.html, text: msg.text, idempotencyKey: `interview-${iv.no}-${iv.scheduled_at}` });
      return { channel: "email", status: "sent", to: c.email, lang, at };
    } catch (err) {
      const error = err instanceof IntegrationUnavailableError ? undefined : err instanceof MicrosoftGraphError ? `${err.status}:${err.code}` : "error";
      return { channel: "email", status: error ? "failed" : "not_configured", to: c.email, lang, at, ...(error ? { error } : {}) };
    }
  }
  if (c.telegram) {
    if (!c.telegram_chat_id) return { channel: "telegram", status: "telegram_setup_needed", to: `@${c.telegram}`, lang, at };
    const s = await tgSend(c.telegram_chat_id, msg.text);
    return { channel: "telegram", status: s as Invite["status"], to: `@${c.telegram}`, lang, at };
  }
  return { channel: "none", status: "no_channel", to: null, lang, at };
}
