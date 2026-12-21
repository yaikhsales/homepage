// Lazy route pages (Gamini 12-19): the cover and home load without waiting for every module.
// After a deploy, an old tab may ask for a chunk that no longer exists (ChunkLoadError):
// reload the page once to pick up the new build, instead of showing a blank screen.
import React from "react";

const FLAG = "yai-chunk-reload";
const isChunkError = (err) => /ChunkLoadError|Loading (CSS )?chunk|dynamically imported module|Failed to fetch/i
  .test(`${(err && err.name) || ""} ${(err && err.message) || err || ""}`);

export function reloadOnceForChunk(err) {
  if (!isChunkError(err)) return false;
  try {
    if (sessionStorage.getItem(FLAG)) return false;
    sessionStorage.setItem(FLAG, String(Date.now()));
  } catch (e) { /* private window */ }
  window.location.reload();
  return true;
}
// a page that loaded fine clears the flag, so the next deploy can reload again
if (typeof window !== "undefined") {
  setTimeout(() => { try { sessionStorage.removeItem(FLAG); } catch (e) { /* ignore */ } }, 15000);
  window.addEventListener("unhandledrejection", (e) => { if (reloadOnceForChunk(e.reason)) e.preventDefault(); });
}

export default function lazyPage(factory, pick) {
  return React.lazy(() => factory()
    .then((m) => (pick ? { default: m[pick] } : m))
    .catch((err) => {
      if (reloadOnceForChunk(err)) return new Promise(() => {}); // wait for the reload
      // already reloaded once and the chunk is still missing: never a blank page — show "tap to retry"
      if (isChunkError(err)) return { default: ChunkRetry };
      throw err;
    }));
}

function ChunkRetry() {
  return (
    <div role="alert" style={{ minHeight: "40vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, color: "#334155", textAlign: "center" }}>
      <p style={{ margin: 0, fontWeight: 700 }}>ទំព័រនេះមិនអាចផ្ទុកបានទេ</p>
      <p style={{ margin: 0 }}>A new version of the demo is live — this page needs a reload.</p>
      <button type="button" onClick={() => { try { sessionStorage.removeItem(FLAG); } catch (e) { /* ignore */ } window.location.reload(); }}
        style={{ minHeight: 44, padding: "0 22px", border: 0, borderRadius: 999, background: "#f37021", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
        Tap to retry · ព្យាយាមម្ដងទៀត
      </button>
    </div>
  );
}

// Small spinner shown while a page's code arrives (Suspense fallback)
export function PageSpinner() {
  return (
    <div role="status" aria-label="Loading" style={{ minHeight: "40vh", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, color: "#94a3b8", fontSize: 14 }}>
      <span style={{ width: 22, height: 22, border: "3px solid #f3702140", borderTopColor: "#f37021", borderRadius: "50%", animation: "yai-spin .8s linear infinite" }} />
      <span>កំពុងផ្ទុក… · Loading…</span>
      <style>{"@keyframes yai-spin{to{transform:rotate(360deg)}}"}</style>
    </div>
  );
}
