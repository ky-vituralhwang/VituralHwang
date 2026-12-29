"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./style.module.scss";

export function youtubeSource(value?: string) {
  try {
    const u = new URL(value || "");
    if (u.protocol !== "https:") return null;
    const isShort = u.pathname.startsWith("/shorts/");
    const id = u.hostname === "youtu.be" ? u.pathname.split("/")[1]
      : ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(u.hostname)
        ? (isShort || u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : u.searchParams.get("v"))
        : null;
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return { url: u.href, id, isShort };
  } catch { return null; }
}

export function threadsSource(value?: string) {
  try {
    const u = new URL(value || "");
    if (u.protocol !== "https:" || !["threads.com","www.threads.com","threads.net","www.threads.net"].includes(u.hostname)) return null;
    const path = u.pathname.match(/^\/@[\w.]+\/post\/[\w-]+|^\/t\/[\w-]+/);
    if (!path) return null;
    return { url: u.href, permalink: "https://www.threads.com" + path[0] };
  } catch { return null; }
}

// Meta's embed script upgrades this blockquote to the public post. Keep its
// mutation in an unmanaged subtree and never inline content scraped from the post.
function ThreadsPost({ permalink, link }: { permalink: string; link: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    setFailed(false);
    const quote = document.createElement("blockquote");
    quote.className = "text-post-media";
    quote.setAttribute("data-text-post-permalink", permalink);
    quote.setAttribute("data-text-post-version", "0");
    quote.setAttribute("data-theme", "dark");
    const anchor = document.createElement("a");
    anchor.href = link;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = "View original post on Threads ↗";
    quote.append(anchor);
    const script = document.createElement("script");
    script.src = "https://www.threads.com/embed.js";
    script.async = true;
    script.onerror = () => setFailed(true);
    host.replaceChildren(quote);
    host.append(script);
    const timeout = window.setTimeout(() => {
      if (!host.querySelector("iframe")) setFailed(true);
    }, 12000);
    const observer = new MutationObserver(() => {
      if (host.querySelector("iframe")) setFailed(false);
    });
    observer.observe(host, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(timeout);
      observer.disconnect();
      script.onerror = null;
      host.replaceChildren();
    };
  }, [permalink, link]);
  return <div className={styles.threads}>
    <div ref={root} />
    {failed && <p role="status">The embedded post is unavailable here. <a href={link} target="_blank" rel="noopener noreferrer">Open in Threads ↗</a></p>}
  </div>;
}

type Props = {
  title?: string;
  youtubeUrl?: string;
  threadsUrl?: string;
  poster?: string;
  onActiveChange?: (active: boolean) => void;
};

export default function FullProjectVideo({ title="Project video", youtubeUrl, threadsUrl, poster, onActiveChange }: Props) {
  const youtube = youtubeSource(youtubeUrl);
  const threads = threadsSource(threadsUrl);
  const [source, setSource] = useState<"youtube" | "threads">("youtube");
  const [playing, setPlaying] = useState(false);
  const current = youtube && source === "youtube" ? "youtube" : threads ? "threads" : "youtube";
  if (!youtube && !threads) return null;
  const select = (next: "youtube" | "threads") => {
    setSource(next);
    setPlaying(next === "threads");
    onActiveChange?.(next === "threads");
  };
  const open = () => { setPlaying(true); onActiveChange?.(true); };
  const close = () => { setPlaying(false); onActiveChange?.(false); };
  return <div className={styles.player}>
    {youtube && threads && <div className={styles.sources} aria-label="Video source">
      <button type="button" aria-pressed={current === "youtube"} onClick={() => select("youtube")}>YouTube</button>
      <button type="button" aria-pressed={current === "threads"} onClick={() => select("threads")}>Threads</button>
    </div>}
    {current === "youtube" && youtube ? <div className={styles.youtube} data-portrait={youtube.isShort}>
      <div className={styles.frame}>
        {playing ? <iframe title={title} src={`https://www.youtube-nocookie.com/embed/${youtube.id}?autoplay=1&playsinline=1&rel=0`} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> :
          <button className={styles.poster} type="button" onClick={open} aria-label="Play full project video">
            {poster && <img src={poster} alt="" loading="lazy" />}
            <span><b aria-hidden="true">▶</b>Watch the full project</span>
          </button>}
      </div>
      <div className={styles.links}>
        <a href={youtube.url} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>
        {playing && <button type="button" onClick={close}>Close video ×</button>}
      </div>
    </div> : threads && <div className={styles.threadsWrap}>
      {playing ? <ThreadsPost permalink={threads.permalink} link={threads.url} /> :
        <button className={styles.openThreads} type="button" onClick={open}>Load Threads post ↗</button>}
      <div className={styles.links}>
        <a href={threads.url} target="_blank" rel="noopener noreferrer">Open original post ↗</a>
        {playing && <button type="button" onClick={close}>Close post ×</button>}
      </div>
    </div>}
  </div>;
}
