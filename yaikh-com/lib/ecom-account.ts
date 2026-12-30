import "server-only";
/* The ecom@yaikh.com mailbox, signed in once from the Messages tab ("Sign in as ecom@yaikh.com").
 *
 * Microsoft's own sign-in page asks for the password; this site never sees it. It gets a renewable key for that one
 * mailbox (send mail only), kept encrypted in Mongo and renewed each time it is used. It ends if the password
 * changes, someone signs the app out, or it is not used for 90 days: the tab then asks to sign in again.
 * Needs the app registration: MICROSOFT_TENANT_ID, MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { getDb } from "@/lib/mongo";

export const ECOM = () => (process.env.MICROSOFT_SENDER_EMAIL || "ecom@yaikh.com").toLowerCase();
export const SITE = () => process.env.YAI_SITE_URL || "https://yaikh.com";
export const REDIRECT_URI = () => `${SITE()}/api/messages/microsoft/callback`;
/* Sending only. Microsoft lets an ordinary user allow Mail.Send for their own mailbox, but Mail.Read needs an admin,
 * so replies are read in Outlook. */
const SCOPE = "offline_access User.Read Mail.Send";
const authority = () => `https://login.microsoftonline.com/${encodeURIComponent(process.env.MICROSOFT_TENANT_ID || "")}/oauth2/v2.0`;

type Doc = { _id: string; refresh?: string; by?: string; at?: Date; lost?: Date };
const col = async () => (await getDb()).collection<Doc>("settings");
const ID = "ecom-account";

const secretKey = () => createHash("sha256").update(`ecom-account:${process.env.MICROSOFT_CLIENT_SECRET}`).digest();
function seal(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", secretKey(), iv);
  return Buffer.concat([iv, c.update(text, "utf8"), c.final(), c.getAuthTag()]).toString("base64");
}
function unseal(sealed: string) {
  const b = Buffer.from(sealed, "base64");
  const d = createDecipheriv("aes-256-gcm", secretKey(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(-16));
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString("utf8");
}

export async function ecomSignedIn(): Promise<boolean> {
  const d = await (await col()).findOne({ _id: ID });
  return !!d?.refresh && !d.lost;
}

export function signInUrl(state: string, challenge: string) {
  return `${authority()}/authorize?${new URLSearchParams({
    client_id: process.env.MICROSOFT_CLIENT_ID || "", response_type: "code", response_mode: "query", redirect_uri: REDIRECT_URI(),
    scope: SCOPE, state, code_challenge: challenge, code_challenge_method: "S256", login_hint: ECOM(), prompt: "login",
  })}`;
}

type Tokens = { access_token?: string; refresh_token?: string; expires_in?: number; error?: string };
async function askTokens(more: Record<string, string>): Promise<Tokens> {
  const r = await fetch(`${authority()}/token`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(15_000),
    body: new URLSearchParams({ client_id: process.env.MICROSOFT_CLIENT_ID || "", client_secret: process.env.MICROSOFT_CLIENT_SECRET || "", scope: SCOPE, ...more }),
  });
  return (await r.json().catch(() => ({ error: `http_${r.status}` }))) as Tokens;
}

let held: { token: string; until: number } | null = null;

/** Finishes the sign-in. Any account but the ecom mailbox is refused and nothing is kept. Returns "" or what went wrong. */
export async function finishSignIn(code: string, verifier: string, by: string): Promise<"" | "refused" | "wrong_account"> {
  const t = await askTokens({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI(), code_verifier: verifier });
  if (!t.access_token || !t.refresh_token) {
    console.error("[ecom-account] sign-in refused:", t.error);
    return "refused";
  }
  const me = await fetch("https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName", {
    headers: { Authorization: `Bearer ${t.access_token}` }, cache: "no-store", signal: AbortSignal.timeout(15_000),
  }).then((r) => r.json()) as { mail?: string; userPrincipalName?: string };
  if (![me.mail, me.userPrincipalName].some((a) => a?.toLowerCase() === ECOM())) return "wrong_account";
  await (await col()).updateOne({ _id: ID }, { $set: { refresh: seal(t.refresh_token), by, at: new Date() }, $unset: { lost: "" } }, { upsert: true });
  held = { token: t.access_token, until: Date.now() + ((t.expires_in || 3600) - 300) * 1000 };
  return "";
}

/** A key for one hour of mail, or null when nobody is signed in. */
export async function ecomToken(): Promise<string | null> {
  if (held && held.until > Date.now()) return held.token;
  held = null;
  if (!process.env.MICROSOFT_CLIENT_ID || !process.env.MICROSOFT_CLIENT_SECRET || !process.env.MICROSOFT_TENANT_ID) return null;
  const c = await col();
  const d = await c.findOne({ _id: ID });
  if (!d?.refresh || d.lost) return null;
  let refresh = "";
  try { refresh = unseal(d.refresh); } catch { /* the client secret was replaced: sign in again */ }
  const t: Tokens = refresh ? await askTokens({ grant_type: "refresh_token", refresh_token: refresh }) : { error: "invalid_grant" };
  if (!t.access_token) {
    console.error("[ecom-account] renewal failed:", t.error);
    if (t.error === "invalid_grant" || t.error === "interaction_required") await c.updateOne({ _id: ID, refresh: d.refresh }, { $set: { lost: new Date() } });
    return null;
  }
  if (t.refresh_token) await c.updateOne({ _id: ID }, { $set: { refresh: seal(t.refresh_token) } });
  held = { token: t.access_token, until: Date.now() + ((t.expires_in || 3600) - 300) * 1000 };
  return held.token;
}
