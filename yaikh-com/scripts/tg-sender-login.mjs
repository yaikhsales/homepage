#!/usr/bin/env node
/* One-time sign-in for the Telegram confirmations (lib/event-telegram.ts).
 *
 *   node scripts/tg-sender-login.mjs
 *
 * Signs in as the TexLink company account with its own, separate login (so it
 * never clashes with the board reader's TG_SESSION — one login used from two
 * places can be killed by Telegram). Telegram sends a code to the TexLink
 * Telegram app; you type it here. The session is written into .env.local as
 * TG_SESSION_SENDER and is never printed. Then copy TG_API_ID, TG_API_HASH and
 * TG_SESSION_SENDER into Railway → yaikh-com → Variables.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";

const ENV = new URL("../.env.local", import.meta.url);
const BOARD = new URL("../../../_strategy-board/telegram/.env", import.meta.url);
const read = (u) => existsSync(u) ? Object.fromEntries(readFileSync(u, "utf8").split("\n")
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()])) : {};
const env = { ...read(BOARD), ...read(ENV) };
const apiId = Number(env.TG_API_ID), apiHash = env.TG_API_HASH, phone = env.TG_PHONE;
if (!apiId || !apiHash) { console.error("TG_API_ID / TG_API_HASH not found."); process.exit(1); }

const rl = createInterface({ input: process.stdin, output: process.stdout });
const client = new TelegramClient(new StringSession(""), apiId, apiHash, { connectionRetries: 3 });
client.setLogLevel("error");
await client.start({
  phoneNumber: async () => phone || (await rl.question("Phone (+855…): ")),
  phoneCode: async () => rl.question("Code Telegram just sent to the TexLink app: "),
  password: async () => rl.question("Two-step password (if asked): "),
  onError: (e) => console.error(e.message),
});
const me = await client.getMe();
const session = client.session.save();
await client.disconnect();
rl.close();

let text = existsSync(ENV) ? readFileSync(ENV, "utf8") : "";
const put = (k, v) => { text = new RegExp(`^${k}=`, "m").test(text) ? text.replace(new RegExp(`^${k}=.*$`, "m"), `${k}=${v}`) : `${text.replace(/\n*$/, "\n")}${k}=${v}\n`; };
put("TG_API_ID", String(apiId)); put("TG_API_HASH", apiHash); put("TG_SESSION_SENDER", session);
writeFileSync(ENV, text);
console.log(`\nSigned in as ${me.firstName || ""} ${me.username ? "@" + me.username : ""}. TG_SESSION_SENDER written to .env.local (not shown).`);
console.log("Telegram → Settings → Devices shows this login; you can end it there any time.");
process.exit(0);
