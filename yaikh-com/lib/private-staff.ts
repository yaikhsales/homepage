import "server-only";
/* Who may read people's contacts and conversations. Stricter than the calendar: the built-in access codes are written
 * in this public repository (lib/codes.ts), and without YAI_COOKIE_SECRET anyone can make a valid team cookie. So this
 * takes that secret plus a code from YAI_ACCESS_CODES whose name ends in "team", e.g. `<code>:Texlink team`. */
import { cookies } from "next/headers";
import { COOKIE_NAME, verifySession } from "@/lib/auth";

export function privateStaff(): { viewer: string; open: boolean } | null {
  const viewer = verifySession(cookies().get(COOKIE_NAME)?.value);
  return viewer ? { viewer, open: !!process.env.YAI_COOKIE_SECRET && / team$/i.test(viewer) } : null;
}
