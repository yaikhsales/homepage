/* One rule for a new password, on the student list and for the students (Gamini, 2027-01-01: "8 is enough", with letters, numbers and symbols).
 * It is checked when a password is set; older ones keep working. */
export const MIN = 8, MAX = 72;
export const RULE = "8 characters or more: letters, numbers and symbols";
/** What an empty password box shows. */
export const STARS = "*".repeat(MIN);

export const goodPassword = (p: string) => p.length >= MIN && p.length <= MAX && p === p.trim() && /\p{L}/u.test(p) && /\p{N}/u.test(p) && /[^\p{L}\p{N}\p{M}\s]/u.test(p);
