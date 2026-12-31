// CE v2 · what an operation needs besides its machine: attachment, needle and skill grade (Gamini, 2026-12-31: "SAM, machine name,
// attachment, needle type, skill grade required"). A value written in the record or in one garment wins; until then these samples
// are read from the machine and the name of the operation. For IE to check.
import { MACHINES } from "./kit";
import { gradeBySec, lib } from "./opStore";

export const ATTACHMENTS = ["Standard foot", "Hemming folder", "Rib guide", "Binder", "Tape feeder", "Edge guide", "Seam guide", "Placket folder", "Compensating foot", "Elastic feeder", "Zipper foot", "Label guide", "Bartack clamp", "Button hole clamp", "Button clamp", "Embroidery hoop"];
export const NEEDLES = ["DBx1 9/65", "DBx1 11/75", "DBx1 14/90", "DCx27 9/65", "DCx27 11/75", "DCx27 14/90", "UYx128 9/65", "UYx128 11/75", "UYx128 14/90", "DPx5 11/75", "DPx5 14/90", "TQx1 14/90", "DBxK5 11/75"];
const NEEDLE_OF = { SNLS: "DBx1", OL4: "DCx27", FL: "UYx128", BT: "DPx5", BH: "DPx5", BS: "TQx1" };
const RULES = [[/hem/i, "Hemming folder"], [/bind/i, "Binder"], [/rib|cuff/i, "Rib guide"], [/elastic|waist/i, "Elastic feeder"], [/zip/i, "Zipper foot"], [/placket/i, "Placket folder"], [/label/i, "Label guide"], [/pocket/i, "Compensating foot"], [/shoulder/i, "Tape feeder"], [/top-?stitch|collar/i, "Edge guide"], [/seam|join|inseam/i, "Seam guide"]];
const mcOf = (r) => r.mc || (MACHINES.find((m) => m.name === r.machine) || {}).code || (/coverstitch/i.test(r.machine || "") ? "FL" : "");
export const attachOf = (r) => { if (r.attach !== undefined) return r.attach; const mc = mcOf(r); if (/embroidery machine/i.test(r.machine || "")) return "Embroidery hoop"; if (!NEEDLE_OF[mc]) return ""; if (mc === "BT") return "Bartack clamp"; if (mc === "BH") return "Button hole clamp"; if (mc === "BS") return "Button clamp"; const x = RULES.find(([k]) => k.test(r.op || "")); return x ? x[1] : "Standard foot"; };
export const needleOf = (r) => { if (r.needle !== undefined) return r.needle; if (/embroidery machine/i.test(r.machine || "")) return "DBxK5 11/75"; const mc = mcOf(r), n = NEEDLE_OF[mc]; return n ? n + (mc === "BT" || mc === "BS" || /Hoodie|Jacket|Jogger/.test(r.garment || "") ? " 14/90" : " 11/75") : ""; };
export const skillOf = (r, smv) => r.grade || gradeBySec((smv || r.smv || r.std || 0) * 60) || "";
/** Every machine a user can choose: the sewing machines, then what the other departments use. */
export const machineNames = () => { const own = MACHINES.map((m) => m.name); return [...own, ...[...new Set(lib().map((r) => r.machine).filter(Boolean))].filter((n) => !own.includes(n)).sort()]; };
export const machinePatch = (name) => ({ machine: name, mc: (MACHINES.find((m) => m.name === name) || {}).code || "" });
