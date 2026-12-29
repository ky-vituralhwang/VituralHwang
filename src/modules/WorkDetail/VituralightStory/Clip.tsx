"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./style.module.scss";

export default function Clip({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const pausedByUser = useRef(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden && !pausedByUser.current && !motion.matches) {
        video.play().catch(() => {});
      } else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: 0.15 });
    observer.observe(video);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [src]);
  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      pausedByUser.current = false;
      video.play().catch(() => {});
    } else {
      pausedByUser.current = true;
      video.pause();
    }
  };
  return <div className={styles.clip}>
    <video ref={ref} src={src} poster={poster} muted playsInline loop preload="metadata"
      aria-label={label} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    <button type="button" className={styles.play} onClick={toggle} aria-label={`${playing ? "Pause" : "Play"} ${label}`}>
      {playing ? "Ⅱ" : "▶"}
    </button>
  </div>;
}
