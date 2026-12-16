"use client";

/* /jobposter?no=JP-2026-001  or  /jobposter?d=<encoded draft>
 *
 * Just the poster, at its native 540 × 720, nothing around it. The YHR
 * Recruitment panel shows this page in an iframe as its live preview and
 * saves it as a PNG from there, so the dashboard and the public JOIN Yai
 * section draw the very same poster component. */

import { useEffect, useState } from "react";
import { JobPoster, POSTER_H, POSTER_W } from "@/components/join/JobPoster";
import { decodePreview, type JobPost } from "@/lib/job-post";

export default function PosterPage() {
  const [post, setPost] = useState<JobPost | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const d = q.get("d");
    const no = q.get("no");
    if (d) {
      const p = decodePreview(d);
      if (p) setPost(p);
      else setError("Bad preview.");
      return;
    }
    if (no) {
      fetch(`/api/job-postings?no=${encodeURIComponent(no)}`)
        .then((r) => r.json())
        .then((j) => (j?.ok ? setPost(j.item) : setError("Post not found.")))
        .catch(() => setError("Could not load the post."));
    }
  }, []);

  return (
    <main style={{ margin: 0, padding: 0, width: POSTER_W, height: POSTER_H, background: "transparent" }}>
      {post ? (
        <JobPoster post={post} id="poster" />
      ) : (
        <div style={{ width: POSTER_W, height: POSTER_H, display: "grid", placeItems: "center", fontFamily: "system-ui", color: "#64748b" }}>
          {error || "…"}
        </div>
      )}
    </main>
  );
}
