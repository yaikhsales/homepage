#!/usr/bin/env node

import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { readFile, rm, unlink, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
import { MongoClient } from "mongodb";

const require = createRequire(import.meta.url);
const { MongoMemoryServer } = require("mongodb-memory-server-core");

const ROOT = process.cwd();
const PORT = 3011;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const TEST_DIST_DIR = ".next-payments-test";
const NEXT_BIN = require.resolve("next/dist/bin/next");
const UNIQUE = `payment-rules-${Date.now()}`;
const TEST_EMAIL = `${UNIQUE}@example.test`;
const TEST_COMPANY = "Payment rules test company";
const CONFIG_FILES = ["tsconfig.json", "next-env.d.ts"];
const ADMIN_PAGES = [
  ["/admin", "Dashboard</h1>"],
  ["/admin/about", "About Yai"],
  ["/admin/budget", "Live Budget"],
  ["/admin/capex", "Capex / Equipment"],
  ["/admin/events", "Events &amp; Photo Albums"],
  ["/admin/payments", "ABA PayWay"],
  ["/admin/plan-inquiries", "Plan inquiries"],
  ["/admin/salaries", "Salary History"],
  ["/admin/sales", "Sales / Income"],
];

let nextProcess;
let mongo;
let mongoClient;
const configBackups = new Map();
const nextOutput = [];

function fail(message) {
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

async function waitForServer() {
  const deadline = Date.now() + 60_000;
  let lastError = "not ready";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE_URL}/subscribe`, { redirect: "manual" });
      if (response.status < 500) return;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await delay(250);
  }
  fail(`test server did not start: ${lastError}\n${nextOutput.join("")}`);
}

async function jsonRequest(path, init) {
  const response = await fetch(`${BASE_URL}${path}`, init);
  const text = await response.text();
  let body = {};
  try { body = text ? JSON.parse(text) : {}; } catch { /* HTML response */ }
  return { response, text, body };
}

async function expectStatus(path, init, status, label) {
  const result = await jsonRequest(path, init);
  assert(result.response.status === status, `${label}: expected ${status}, got ${result.response.status} (${result.text.slice(0, 240)})`);
  return result;
}

function jsonPost(body) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

function cookieFrom(response) {
  const setCookie = response.headers.getSetCookie?.()[0] || response.headers.get("set-cookie") || "";
  return setCookie.split(";", 1)[0];
}

async function checkPayWayRules() {
  const common = { email: TEST_EMAIL, company: TEST_COMPANY, country: "Other", contact_name: "Test Contact" };
  const starter = await expectStatus(
    "/api/payway/sign",
    jsonPost({ ...common, plan: "Cloud · Starter" }),
    200,
    "Cloud · Starter ABA signing",
  );
  assert(starter.body.params?.hash, "Cloud · Starter ABA signing: response has no hash");
  assert(starter.body.params?.payment_option === "abapay_khqr", "Cloud · Starter ABA signing: payment option is not KHQR");

  const refusedPlans = [
    "Cloud · Growth",
    "Cloud · Enterprise",
    "Ai Server",
    "Ai Vision Solutions",
    "Unmanned Systems",
    "Agentic",
    "Big Ai Brain",
    "",
  ];
  for (const plan of refusedPlans) {
    await expectStatus(
      "/api/payway/sign",
      jsonPost({ ...common, plan }),
      400,
      `ABA refusal for ${plan || "empty plan"}`,
    );
  }
  console.log("PASS ABA signing: Starter accepted, every other plan and empty plan refused");
}

async function checkInvoiceRules() {
  const invalid = await expectStatus(
    "/api/plan-interest",
    jsonPost({ email: "bad-email", plan: "Ai Server", companyName: "", country: "", contactName: "" }),
    400,
    "invalid invoice details",
  );
  assert(invalid.body.ok === false, "invalid invoice details: response was not rejected");

  const payload = {
    email: TEST_EMAIL,
    plan: "Ai Server",
    companyName: TEST_COMPANY,
    country: "Cambodia (TexLink / GK SMART)",
    contactName: "Test Contact",
    options: ["Admin Ai", "Operation Ai"],
    // A browser-supplied price must be ignored.
    priceUsd: 1,
    priceKhr: 1,
  };
  const first = await expectStatus("/api/plan-interest", jsonPost(payload), 200, "first invoice request");
  assert(first.body.ok === true, "first invoice request: response was not accepted");
  const second = await expectStatus("/api/plan-interest", jsonPost(payload), 200, "duplicate invoice request");
  assert(second.body.ok === true, "duplicate invoice request: response was not accepted");
  const reordered = { ...payload, options: ["Operation Ai", "Admin Ai"] };
  const third = await expectStatus("/api/plan-interest", jsonPost(reordered), 200, "reordered duplicate invoice request");
  assert(third.body.ok === true, "reordered duplicate invoice request: response was not accepted");
  const changed = { ...payload, options: ["Admin Ai"] };
  const changedResult = await expectStatus("/api/plan-interest", jsonPost(changed), 200, "changed add-ons invoice request");
  assert(changedResult.body.ok === true, "changed add-ons invoice request: response was not accepted");

  const collection = mongoClient.db("yaikh").collection("plan_interest_requests");
  const saved = await collection.find({ email: TEST_EMAIL }).toArray();
  assert(saved.length === 2, `invoice requests: expected one duplicate group plus one changed add-on record, got ${saved.length}`);
  const record = saved.find((item) => item.options.length === 2);
  const changedRecord = saved.find((item) => item.options.length === 1);
  assert(record, "duplicate invoice request: full add-on record missing");
  assert(changedRecord, "changed add-ons invoice request: record missing");
  assert(record.companyName === TEST_COMPANY, "saved invoice request: company was not saved");
  assert(record.country === payload.country, "saved invoice request: country was not saved");
  assert(record.contactName === payload.contactName, "saved invoice request: contact was not saved");
  assert(record.plan === payload.plan, "saved invoice request: plan was not saved");
  assert(JSON.stringify(record.options) === JSON.stringify(payload.options), "saved invoice request: add-ons were not saved");
  assert(record.priceUsd === 17_500, `saved invoice request: server price was ${record.priceUsd}`);
  assert(record.priceKhr === 17_500 * 4_100, `saved invoice request: server KHR price was ${record.priceKhr}`);
  assert(record.basePriceUsd === 2_500, "saved invoice request: base price was not server-calculated");
  assert(record.annualOptionsPriceUsd === 15_000, "saved invoice request: annual add-on price was not server-calculated");
  assert(changedRecord.priceUsd === 7_500, `changed add-ons invoice request: server price was ${changedRecord.priceUsd}`);
  assert(changedRecord.priceKhr === 7_500 * 4_100, `changed add-ons invoice request: server KHR price was ${changedRecord.priceKhr}`);
  assert(changedRecord.annualOptionsPriceUsd === 5_000, "changed add-ons invoice request: add-on price was not server-calculated");
  console.log("PASS invoice requests: full details, order-independent duplicates, changed add-ons, server prices, invalid details, and duplicate suppression");
}

async function checkAdminRules() {
  const deniedCookies = [
    [undefined, "without cookie"],
    ["yai_admin=x", "with an arbitrary cookie"],
    ["yai_admin=YWRtaW4=.wrong-signature", "with a wrong signature"],
  ];
  for (const [cookie, label] of deniedCookies) {
    for (const [path, marker] of ADMIN_PAGES) {
      const headers = cookie ? { Cookie: cookie } : undefined;
      const result = await expectStatus(path, { headers }, 200, `${path} ${label}`);
      assert(!result.text.includes(marker), `${path} ${label}: page data leaked`);
      assert(!result.text.includes(TEST_COMPANY) && !result.text.includes(TEST_EMAIL), `${path} ${label}: customer data leaked`);
    }
  }

  const login = await expectStatus("/api/admin/auth", jsonPost({ user: "", pass: "test-admin-pass" }), 200, "admin login");
  const cookie = cookieFrom(login.response);
  assert(cookie.startsWith("yai_admin="), "admin login: signed cookie missing");
  for (const [path, marker] of ADMIN_PAGES) {
    const result = await expectStatus(path, { headers: { Cookie: cookie } }, 200, `${path} with valid cookie`);
    assert(result.text.includes(marker), `${path} with valid cookie: page marker missing`);
  }

  const withCookie = await expectStatus("/admin/plan-inquiries", { headers: { Cookie: cookie } }, 200, "admin list with valid cookie");
  assert(withCookie.text.includes(TEST_COMPANY), "admin list with valid cookie: saved company missing");
  assert(withCookie.text.includes(TEST_EMAIL), "admin list with valid cookie: saved email missing");
  assert(withCookie.text.includes("Admin Ai, Operation Ai"), "admin list with valid cookie: saved add-ons missing");
  assert(withCookie.text.includes("$17,500"), "admin list with valid cookie: server price missing");
  console.log("PASS admin pages: no page data without a valid signed cookie, all pages show with one");
}

async function stopNext() {
  if (!nextProcess || nextProcess.exitCode !== null) return;
  nextProcess.kill("SIGTERM");
  await Promise.race([once(nextProcess, "exit"), delay(5_000)]);
  if (nextProcess.exitCode === null) nextProcess.kill("SIGKILL");
}

async function main() {
  const startedAt = Date.now();
  for (const file of CONFIG_FILES) {
    try {
      configBackups.set(file, await readFile(`${ROOT}/${file}`));
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      configBackups.set(file, null);
    }
  }
  mongo = await MongoMemoryServer.create({ instance: { dbName: "yaikh" } });
  const mongoUrl = mongo.getUri("yaikh");
  mongoClient = await MongoClient.connect(mongoUrl);

  nextProcess = spawn(process.execPath, [NEXT_BIN, "dev", "-p", String(PORT)], {
    cwd: ROOT,
    env: {
      ...process.env,
      MONGO_URL: mongoUrl,
      PAYWAY_MERCHANT_ID: "test-merchant",
      PAYWAY_API_KEY: "test-payway-key",
      YAI_ADMIN_PASS: "test-admin-pass",
      YAI_COOKIE_SECRET: "test-cookie-secret",
      NEXT_DIST_DIR: TEST_DIST_DIR,
      NEXT_TELEMETRY_DISABLED: "1",
      NODE_ENV: "test",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  nextProcess.stdout.on("data", (chunk) => nextOutput.push(chunk.toString()));
  nextProcess.stderr.on("data", (chunk) => nextOutput.push(chunk.toString()));

  await waitForServer();
  await checkPayWayRules();
  await checkInvoiceRules();
  await checkAdminRules();
  console.log(`PASS payment rules in ${((Date.now() - startedAt) / 1000).toFixed(1)}s using throwaway Mongo on port ${new URL(mongoUrl).port} and Next on ${PORT}`);
}

try {
  await main();
} catch (error) {
  console.error(`FAIL payment rules: ${error instanceof Error ? error.message : String(error)}`);
  if (nextOutput.length) console.error(nextOutput.slice(-30).join(""));
  process.exitCode = 1;
} finally {
  await stopNext();
  await mongoClient?.close();
  await mongo?.stop();
  if (existsSync(`${ROOT}/${TEST_DIST_DIR}`)) await rm(`${ROOT}/${TEST_DIST_DIR}`, { recursive: true, force: true });
  for (const [file, contents] of configBackups) {
    if (contents === null) {
      if (existsSync(`${ROOT}/${file}`)) await unlink(`${ROOT}/${file}`);
    } else {
      await writeFile(`${ROOT}/${file}`, contents);
    }
  }
}
