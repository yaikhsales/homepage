import "server-only";
/* Claude exam registration (the pop-up on /claude-exam).
 *
 * Nobody registers for the exam by themselves: Texlink does it with them. So one request does four things:
 *   1. stored in `exam_registrations` (EX-YYYY-NNN)
 *   2. a notice in the Texlink Telegram group, with a link that opens the person's Telegram or email
 *   3. the same notice by email to EXAM_NOTIFY_EMAIL (ecom@yaikh.com); Reply goes straight to the person
 *   4. a short confirmation to the person, by Telegram from the TexLink account and/or by email
 * Each result is written on the row, so a channel that is not set up shows as a fact, not as silence.
 */
import type { Collection } from "mongodb";
import { sendTexlinkTelegram } from "@/lib/event-telegram";
import { IntegrationUnavailableError, MicrosoftGraphError, sendEcomMail } from "@/lib/subscription-email";
import { escapeTelegram, relayToTelegram } from "@/lib/texlink-telegram";

export const EXAM_REGS = "exam_registrations";
export type ExamReg = { no: string; name: string; telegram: string; email: string; exam: string; lang: string };

const TEAM_EMAIL = () => process.env.EXAM_NOTIFY_EMAIL || "ecom@yaikh.com";
const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Opens the chat with that person: t.me takes a username, or a phone number with its +. */
export const telegramLink = (telegram: string) => (telegram ? `https://t.me/${telegram}` : "");
const shown = (telegram: string) => (telegram.startsWith("+") ? telegram : `@${telegram}`);

async function mail(input: Parameters<typeof sendEcomMail>[0]) {
  try {
    await sendEcomMail(input);
    return { sentAt: new Date() };
  } catch (err) {
    const error = err instanceof IntegrationUnavailableError ? "not_configured" : err instanceof MicrosoftGraphError ? `${err.status}:${err.code}` : "error";
    return { failedAt: new Date(), error };
  }
}

/** Tell the team. Both channels are tried; neither can fail the visitor's form. */
export async function notifyTeam(r: ExamReg) {
  const link = telegramLink(r.telegram);
  const exam = r.exam || "Not sure yet, wants advice";
  const tg = [
    `<b>🎓 Claude exam registration · ${r.no}</b>`,
    `<b>Name:</b> ${escapeTelegram(r.name)}`,
    `<b>Program:</b> ${escapeTelegram(exam)}`,
    link ? `<b>Telegram:</b> <a href="${link}">${escapeTelegram(shown(r.telegram))}</a>` : "",
    r.email ? `<b>Email:</b> ${escapeTelegram(r.email)}` : "",
    r.lang ? `<b>Language:</b> ${escapeTelegram(r.lang)}` : "",
    "",
    "Please contact this person.",
  ].filter((l, i) => l || i === 6).join("\n");
  const rows = [["No.", r.no], ["Name", r.name], ["Program", exam], ["Telegram", r.telegram && shown(r.telegram)], ["Email", r.email], ["Language", r.lang]].filter(([, v]) => v);
  const [telegram, email] = await Promise.all([
    relayToTelegram(tg),
    mail({
      to: TEAM_EMAIL(),
      replyTo: r.email || undefined,
      subject: `Claude exam registration ${r.no}: ${r.name}`,
      html: `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;color:#0A1F47"><p><b>New Claude exam registration</b> from yaikh.com/claude-exam</p><table>${rows.map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:#6b7280">${k}</td><td>${escHtml(v)}</td></tr>`).join("")}</table>${link ? `<p><a href="${link}">Open their Telegram</a></p>` : ""}</div>`,
      text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
      idempotencyKey: `exam-team-${r.no}`,
    }),
  ]);
  return { telegram, email };
}

/** "We have it, Texlink will write to you." Slow on purpose for Telegram (see event-telegram.ts), so never awaited by the form. */
export async function confirmToPerson(r: ExamReg, regs: Collection | null) {
  const exam = r.exam || "Claude Certification Exam";
  const lines = [
    "បានទទួលព័ត៌មានហើយ។ ក្រុមការងារ Texlink នឹងទាក់ទងទៅអ្នកអំពីជំហានបន្ទាប់។",
    "Received. The Texlink team will contact you about the next step.",
    "已收到。Texlink 团队将就下一步与您联系。",
  ];
  const save = (set: Record<string, unknown>) => regs?.updateOne({ no: r.no }, { $set: set }).catch(() => undefined);
  await Promise.all([
    r.telegram && sendTexlinkTelegram({ to: r.telegram.startsWith("+") ? r.telegram : `@${r.telegram}`, name: r.name, text: [...lines, "", `${r.name} · ${exam} · ${r.no}`, "", "TexLink · YAI"].join("\n") })
      .then((confirmTelegram) => save({ confirmTelegram })),
    r.email && mail({
      to: r.email,
      subject: `Received: ${exam} · ${r.no}`,
      html: `<div style="font-family:'Noto Sans Khmer','Khmer OS Battambang',Inter,Arial,sans-serif;font-size:15px;color:#0A1F47">${lines.map((l) => `<p>${l}</p>`).join("")}<p>${escHtml(r.name)} · ${escHtml(exam)} · ${r.no}</p><p style="font-size:12px;color:#6b7280">You get this email because this address was left on yaikh.com/claude-exam.</p></div>`,
      text: [...lines, `${r.name} · ${exam} · ${r.no}`].join("\n"),
      idempotencyKey: `exam-person-${r.no}`,
    }).then((confirmEmail) => save({ confirmEmail })),
  ]);
}
