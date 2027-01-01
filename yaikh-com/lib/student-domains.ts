/* A student's username is an address at one of these two (Gamini, 2027-01-01). The first one is the usual one. */
export const DOMAINS = ["yaikh.com", "tl.yaikh.com"] as const;
export type Domain = (typeof DOMAINS)[number];

/** "dara@tl.yaikh.com" → the name and its domain; anything else stays as it was typed. */
export function splitUser(text: string): { name: string; domain?: Domain } {
  const at = text.lastIndexOf("@"), domain = DOMAINS.find((d) => d === text.slice(at + 1).trim().toLowerCase());
  return at >= 0 && domain ? { name: text.slice(0, at), domain } : { name: text };
}
export const goodUser = (x: string) => { const { name, domain } = splitUser(x); return !!domain && /^[a-z0-9][a-z0-9._-]{0,60}$/.test(name) && x === `${name}@${domain}`; };
