/** "@name", "t.me/name" or a phone number → "name" or "+855…"; "" = empty, null = neither. A local 0… number is Cambodian. */
export function readTelegram(raw: string): string | null {
  const v = raw.replace(/^(https?:\/\/)?(t|telegram)\.me\//i, "").replace(/^@/, "").replace(/\/$/, "");
  if (!v) return "";
  if (/^[+\d][\d\s\-().]*$/.test(v)) {
    const d = v.replace(/\D/g, "");
    const full = v.startsWith("+") ? d : d.startsWith("00") ? d.slice(2) : d.startsWith("0") ? `855${d.slice(1)}` : d;
    return /^\d{8,15}$/.test(full) ? `+${full}` : null;
  }
  return /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(v) ? v : null;
}
