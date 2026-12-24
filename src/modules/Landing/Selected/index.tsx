"use client";

import { useEffect, useRef, useState } from "react";
import type { Content } from "@prismicio/client";
import LandingBody from "../Body";
import s from "./style.module.scss";

type Slices = Content.LandingPageDocument["data"]["slices"];
type Card = Content.LandingPageBodySlice["primary"]["list"][number];

export function Clip({ src, title, hover = false }: { src: string; title: string; hover?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return video.pause();
      if (!video.getAttribute("src")) video.src = src;
      if (!hover || video.matches(":hover")) video.play().catch(() => {});
    }, {threshold: 0.05});
    observer.observe(video);
    return () => observer.disconnect();
  }, [src,hover]);
  return <video ref={ref} muted loop playsInline preload="metadata" aria-label={title}
    onPointerEnter={hover ? e => e.currentTarget.play().catch(() => {}) : undefined}
    onPointerLeave={hover ? e => e.currentTarget.pause() : undefined} />;
}

export function tile(item: Card, index: number, reference = false, label = "View project") {
  const {asset, link_url, project} = item;
  const linked = project && "data" in project ? project.data : undefined;
  const src = asset && "url" in asset && asset.url || linked?.work_detail_image?.url || linked?.thumbnail?.url;
  if (!src) return null;
  const href = (project && "url" in project && project.url) || (link_url && "url" in link_url && link_url.url) || undefined;
  const title = item.project_title || linked?.title || "View project";
  return <a className={s.tile} key={index} href={href} aria-label={title}>
    <figure>{asset && "kind" in asset && asset.kind === "file" ?
      <Clip key={src} src={src} title={title} hover={reference}/> :
      <img src={src} alt={title} loading="lazy"/>}</figure>
    <div><span>{title}</span>{href && <small>{label}</small>}</div>
    {item.project_note && <p>{item.project_note}</p>}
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

export default function SelectedWorks({slices,email}: {slices: Slices; email: string}) {
  return <div className={s.page} id="selected-top">
    {slices.map((slice,i) => {
      if (slice.slice_type === "landing_page_body") {
        const prev = slices[i-1];
        if (prev?.slice_type === "project_slice" && prev.variation === "detail" && prev.primary.big_title)
          return <div className={s.feature} key={slice.id}>{slice.primary.list.map((item,n)=>tile(item,n,false,slice.primary.link_label || undefined))}</div>;
        return <References key={slice.id} slice={slice}/>;
      }
      if (slice.slice_type !== "project_slice") return null;
      if (slice.variation === "default") {
        const video = slice.primary.video;
        return video && "url" in video && video.url ? <div key={slice.id} className={s.hero}><Clip src={video.url} title="Interdisciplinary Creative"/></div> : null;
      }
      if (slice.variation !== "detail") return null;
      const {big_title,list_content} = slice.primary;
      const row = list_content[0];
      const lines = row?.description?.map(line=>"text" in line ? line.text : "") || [];
      if (!big_title) return <div className={s.bar} key={slice.id}><h1>{row?.title}</h1><p>{lines.join(" ")}</p></div>;
      return <div className={s.copy} key={slice.id}>
        <div><h2>{big_title}</h2><small>{row?.title}</small></div>
        <div><p>{lines[0]}</p><small>{lines.slice(1).join(" ")}</small></div>
      </div>;
    })}
    <div className={s.contact}>
      <div><small>HOANG ANH KY</small>Interdisciplinary Creative</div>
      <div><small>EMAIL</small><a href={"mailto:"+email}>{email}</a></div>
      <a href="#selected-top">Back to top ↑</a>
    </div>
  </div>;
}
