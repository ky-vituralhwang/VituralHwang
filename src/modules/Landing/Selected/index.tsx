"use client";

import { useEffect, useRef, useState } from "react";
import type { Content } from "@prismicio/client";
import LandingBody from "../Body";
import s from "./style.module.scss";

type Card = Content.LandingPageBodySlice["primary"]["list"][number];

export function Clip({ src, title, hover = false }: { src: string; title: string; hover?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return video.pause();
      if (!video.getAttribute("src")) video.src = src;
      if (!hover || video.closest("a")?.matches(":hover, :focus-visible")) video.play().catch(() => {});
    }, {threshold: 0.05});
    observer.observe(video);
    return () => observer.disconnect();
  }, [src,hover]);
  return <video ref={ref} muted loop playsInline preload="metadata" aria-label={title}
    />;
}

export function tile(item: Card, index: number, reference = false, label = "View project") {
  const {asset, link_url, project} = item;
  const linked = project && "data" in project ? project.data : undefined;
  const src = asset && "url" in asset && asset.url || linked?.work_detail_image?.url || linked?.thumbnail?.url;
  if (!src) return null;
  const href = (project && "url" in project && project.url) || (link_url && "url" in link_url && link_url.url) || undefined;
  const title = item.project_title || linked?.title || "View project";
  const play = (el: HTMLAnchorElement) => el.querySelector("video")?.play().catch(() => {});
  const pause = (el: HTMLAnchorElement) => el.querySelector("video")?.pause();
  return <a className={reference ? s.referenceTile : s.tile} key={index} href={href} aria-label={title}
    onPointerEnter={reference ? e => play(e.currentTarget) : undefined}
    onPointerLeave={reference ? e => pause(e.currentTarget) : undefined}
    onFocus={reference ? e => play(e.currentTarget) : undefined}
    onBlur={reference ? e => pause(e.currentTarget) : undefined}>
    <figure>{asset && "kind" in asset && asset.kind === "file" ?
      <Clip key={src} src={src} title={title} hover={reference}/> :
      <img src={src} alt={title} loading="lazy"/>}</figure>
    {reference ? <div className={s.overlay}>
      <span className={s.projectTitle}>{title}</span>
      <div className={s.overlayBottom}>
        {item.project_note && <span className={s.projectNote} title={item.project_note}>{item.project_note}</span>}
        {href && <span className={s.projectLink}>{label}</span>}
      </div>
    </div> : <><div><span>{title}</span>{href && <small>{label}</small>}</div>
      {item.project_note && <p>{item.project_note}</p>}</>}
  </a>;
}

export function References({slice}: {slice: Content.LandingPageBodySlice}) {
  const [labels,setLabels] = useState(false);
  return <div className={labels ? s.labels : s.plain}>
    <div className={s.heading}>
      <div><h2>Further projects</h2><p>Additional work across film, CG, motion and creative technology.</p></div>
      <div role="group" aria-label="Reference project display">
        <button type="button" aria-pressed={!labels} onClick={()=>setLabels(false)}>Media only</button>
        <button type="button" aria-pressed={labels} onClick={()=>setLabels(true)}>Project labels</button>
      </div>
    </div>
    <LandingBody slice={slice} renderItem={(item,i)=>tile(item,i,true,slice.primary.link_label || undefined)}/>
  </div>;
}

