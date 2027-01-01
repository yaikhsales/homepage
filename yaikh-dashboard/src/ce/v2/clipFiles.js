// CE v2 · the pictures and short videos a person attaches to a motion code. They stay in this browser (IndexedDB) and are never sent anywhere.
const open = () => new Promise((ok, no) => { const r = indexedDB.open("yai-ce-clips", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (mode, f) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction("f", mode), q = f(t.objectStore("f")); t.oncomplete = () => { db.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }); };
const urls = new Map();
export const putFile = (key, blob) => run("readwrite", (s) => s.put(blob, key));
export const dropFile = (key) => { const u = urls.get(key); if (u) { u.then((x) => x && URL.revokeObjectURL(x)); urls.delete(key); } return run("readwrite", (s) => s.delete(key)).catch(() => {}); };
export const dropAll = () => { urls.clear(); return run("readwrite", (s) => s.clear()).catch(() => {}); };
/** An address the page can show, or "" when the file is no longer here. */
export const fileUrl = (key) => { if (!urls.has(key)) urls.set(key, run("readonly", (s) => s.get(key)).then((b) => (b ? URL.createObjectURL(b) : "")).catch(() => "")); return urls.get(key); };
