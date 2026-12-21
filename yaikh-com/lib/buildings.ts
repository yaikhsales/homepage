/* One factory, three buildings (2026-12-21): the demo factory's old F1–F4 units are Buildings A–C, as in YTM —
 * A = L01–L03, B = L04–L05, C = L06–L07 (F3 and F4 merge into C). The M4 demo service is moving to A/B/C; until it
 * has, its answers are relabelled here and A/B/C requests are sent as the legacy F codes it still accepts. */

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const B: Record<string, string> = { "1": "A", "2": "B", "3": "C", "4": "C" };
const LEGACY: Record<string, string> = { A: "F1", B: "F2", C: "F3" };
const rng = (a: string, b: string) => (B[a] === B[b] ? B[a] : `${B[a]}–${B[b]}`);

export function remapText(s: string): string {
  if (typeof s !== "string" || !/F[1-4]|Factory|factory/.test(s)) return s;
  if (/^F[1-4]$/.test(s)) return B[s[1]];
  if (s === "Factory") return "Building";
  return s
    .replace(/\bF([1-4])\s*[–-]\s*F([1-4])\b/g, (_m, a, b) => `Bldg ${rng(a, b)}`)
    .replace(/([A-Za-z0-9]-)F([1-4])(?=[A-Z0-9-]|\b)/g, (_m, p, n) => p + B[n])
    .replace(/\bF([1-4])-(\d)/g, (_m, n, d) => `${B[n]}-${d}`)
    .replace(/\bFactory F?([1-4])\b/g, (_m, n) => `Building ${B[n]}`)
    .replace(/\bBy factory\b/g, "By building")
    .replace(/\bF([1-4])\b/g, (_m, n) => `Bldg ${B[n]}`);
}

export function remapBuildings<T>(v: T): T {
  const walk = (x: Json): Json => {
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === "object") {
      const o: Json = {};
      for (const [k, val] of Object.entries(x)) {
        if (k === "factories" && Array.isArray(val) && val.length && /^F[1-4]$/.test(String((val[0] as Json)?.id))) {
          const m: Record<string, Json> = {};
          for (const f of val as Json[]) {
            const L = B[String(f?.id).slice(1)];
            if (!L) continue;
            if (m[L]) m[L].focus = [m[L].focus, f.focus].filter(Boolean).join("; ");
            else m[L] = { ...walk(f), id: L, name: `Building ${L}`, focus: f.focus };
          }
          o[k] = Object.values(m);
        } else if (k === "factory" && Array.isArray(val)) {
          o[k] = Array.from(new Set(val.map((f) => remapText(String(f)))));
        } else o[k] = walk(val);
      }
      return o;
    }
    return typeof x === "string" ? remapText(x) : x;
  };
  return walk(v);
}

/** A/B/C → the legacy F code the M4 still accepts (C → F3; the M4 merges F4 into C once it has moved). */
export function legacyFactoryBody(body: string, q: Json): string {
  const f = String(q?.factory || "");
  return LEGACY[f] ? JSON.stringify({ ...q, factory: LEGACY[f] }) : body;
}
