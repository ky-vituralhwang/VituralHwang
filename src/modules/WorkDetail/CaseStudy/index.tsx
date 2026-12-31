"use client";
import WorkImage from "../WorkImage";

import { asText, type RichTextField } from "@prismicio/client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import FullProjectVideo from "../FullProjectVideo";
import { videoConfig, videoSources } from "../FullProjectVideo/sources";
import defaults from "./copy.json";
import styles from "./style.module.scss";

type Copy = typeof defaults;
type ImageData = {url?: string | null; alt?: string | null};
type Row = { title?: string | null; description?: RichTextField };
type SlideRow = { image?: ImageData; number?: string | null; title?: string | null };
type Primary = {big_title?: string | null; list_content?: Row[]; list_images?: SlideRow[]};
type SliceLike = {slice_type?: string; variation?: string; primary: unknown};
import {HeroPreview, SlideViewer, type Slide, type Viewer} from "../EditorialStory/Presentation";
const groups = [
  ["Concept & Objectives", ["How I Came Up With This Project","Overview — Cover","Overview — Strategic Insight","Overview — Purpose","Table of Contents — Cover","Table of Contents","WHY, WHAT, HOW Framework","The WHY — Cover","My WHY","Our WHY","The WHAT — Cover","Audience Target Objective","Case Study Objectives"],2],
  ["Creative Execution", ["Challenges — Cover","Challenges","The HOW — Cover","How the Product Was Made","Crafting the Must-Have Objective","CG Creation","CG Realism","Invisible Visual Effect","Cultural References — Interior & Props","Cultural References — Streetscape","Cultural References — Architecture","Crafting the Must-to-Have Objective"],15],
  ["Audience & Distribution", ["Strategic Factors — Cover","Audience Decision Systems","Three Core Sections","Script Structure & Debunk Mechanics","Audience Response","Sound Design & Psychological Cues","Audience Delivery Strategies","Audience Attention Strategy","Title Evolution","Sequential Hook Narrative","Packaging Creation"],27],
  ["Credits",["Project & Showcase Credits"],39]
] as const;
const catalog = new Map<string,{title:string;chapter:string}>();
groups.forEach(([chapter, titles,start])=>titles.forEach((title,i)=>catalog.set(String(start+i).padStart(2,"0"),{title,chapter})));
const selectedIds = new Set(["02","13","16","19","21","23","24","25","28","30","31","32","33","35","37","39"]);

export function extractCaseStudy(slices: readonly SliceLike[]) {
  const copy = {...defaults};
  const rows: SlideRow[] = [];
  const videoKeys = ["Full video YouTube", "Full video Threads", "Full video aspect ratio"] as const;
  const videoRows: Record<string,string> = {};
  for (const slice of slices) {
    const p=slice.primary as Primary;
    if (slice.variation==="caseStudy" || (slice.variation==="detail" && p.big_title?.startsWith("Case Study —"))) {
      for (const row of p.list_content??[]) {
        if (videoKeys.includes(row.title as typeof videoKeys[number])) videoRows[row.title!]=asText(row.description??[],"\n").trim();
      }
    }
  }
  const configuredVideo=slices.find(s=>s.variation==="fullProjectVideo");
  const media=configuredVideo ? videoConfig(configuredVideo.primary) : {heading:"Watch the project.",videoUrl:videoRows["Full video YouTube"],threadsUrl:videoRows["Full video Threads"],ratio:videoRows["Full video aspect ratio"]||"Auto",poster:undefined};
  const native = slices.find(s=>s.variation==="caseStudy");
  for (const slice of (native ? [native] : slices)) {
    if (slice.slice_type && slice.slice_type !== "project_slice") continue;
    const p = slice.primary as Primary;
    if (slice.variation==="caseStudy" || (slice.variation==="detail" && p.big_title?.startsWith("Case Study —"))) {
      for (const row of p.list_content ?? []) {
        const key=row.title as keyof Copy;
        if (Object.hasOwn(copy,key) && row.description) {
          const value=asText(row.description,"\n").trim();
          if(value) copy[key]=value;
        }
      }
    }
    if (slice.variation==="listImage" || slice.variation==="caseStudy") rows.push(...(p.list_images??[]));
  }
  const map=new Map<string,Slide>();
  rows.forEach((r,i)=>{
    const url=r.image?.url;
    if(!url)return;
    const id=(r.number?.trim()||url.match(/-(\d\d)\.(?:jpg|jpeg|png|webp)/i)?.[1]||String(i+2)).padStart(2,"0");
    const info=catalog.get(id);
    map.set(id,{id,title:r.title||info?.title||r.image?.alt||"Slide "+id,chapter:info?.chapter||"Original presentation",url,alt:r.image?.alt||info?.title||"Slide "+id});
  });
  if (native && map.size===0) {
    // Media remains available from the existing CMS image groups until migrated.
    for (const s of slices.filter(s=>s.variation==="listImage")) {
      const p=s.primary as Primary;
      for (const r of p.list_images??[]) {
        const url=r.image?.url,id=url?.match(/-(\d\d)\.(?:jpg|jpeg|png|webp)/i)?.[1];
        if(url&&id){const info=catalog.get(id);map.set(id,{id,title:info?.title||"Slide "+id,chapter:info?.chapter||"Original presentation",url,alt:r.image?.alt||info?.title||"Slide "+id})}
      }
    }
  }
  return {copy,media,slides:Array.from(map.values()).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}))};
}

const sections=[["case-concept","Concept & Objectives"],["case-execution","Creative Execution"],["case-mechanics","Why it worked"],["case-response","Audience Response"]] as const;

export default function CaseStudy({slices,video,poster,credits}: {slices:readonly SliceLike[];video?:string;poster?:string;credits?:ReactNode}) {
  const {copy:c,media,slides}=useMemo(()=>extractCaseStudy(slices),[slices]);
  const [viewer,setViewer]=useState<Viewer|null>(null);
  const [active,setActive]=useState<string>(sections[0][0]);
  const [fullVideoActive,setFullVideoActive]=useState(false);
  const slide=(id:string)=>slides.find(s=>s.id===id);
  const reveal=(id:string,ids=[id])=>setViewer({kind:"focus",ids,initial:id});
  const curated=slides.filter(s=>selectedIds.has(s.id));
  useEffect(()=>{
    const onScroll=()=>{let current:string=sections[0][0];for(const [id] of sections){const el=document.getElementById(id);if(el&&el.getBoundingClientRect().top<innerHeight*.35)current=id}setActive(current)};
    window.addEventListener("scroll",onScroll,{passive:true});onScroll();return()=>window.removeEventListener("scroll",onScroll);
  },[]);
  const evidence=(id:string,ids=[id])=>{const s=slide(id);return s&&<button className={styles.evidence} type="button" onClick={()=>reveal(id,ids)} aria-label={"Enlarge "+s.title}><WorkImage original src={s.url} alt={s.alt} sizes="(min-width: 1864px) 1696px, 91vw"/><span aria-hidden="true">↗</span></button>};
  const crop=(id:string,variant:string)=>{const s=slide(id);return s&&<div className={styles.crop+" "+variant}><WorkImage original src={s.url} alt={s.alt} sizes="(min-width: 1864px) 1696px, 91vw"/></div>};
  return <div className={styles.caseStudy} data-slice-type="project_slice" data-slice-variation="caseStudy">
    {(video||poster)&&<HeroPreview video={video} poster={poster} blocked={fullVideoActive}/>}
    <section className={styles.chapter}><h2>Project Overview.</h2><div><p className={styles.lead}>{c["Overview headline"]}</p><div className={styles.body}><p>{c["Overview paragraph 1"]}</p><p>{c["Overview paragraph 2"]}</p></div><a className={styles.stat} href="#case-response"><strong>{c["Repost metric"]}</strong><span>{c["Repost metric label"]} ↓</span></a></div></section>
    {videoSources(media.videoUrl,media.threadsUrl).length>0&&<section className={styles.chapter} id="watch-project"><h2>{media.heading}</h2><FullProjectVideo title={media.heading} videoUrl={media.videoUrl} threadsUrl={media.threadsUrl} ratio={media.ratio} poster={media.poster||poster} onActiveChange={setFullVideoActive}/></section>}
    <nav className={styles.nav} aria-label="Case study chapters"><div>{sections.map(([id,label])=><a key={id} href={"#"+id} aria-current={active===id?"location":undefined}>{label}</a>)}</div></nav>
    <section id="case-concept" className={styles.chapter}><h2>Concept &amp;<br/> Objectives.</h2><div>
      <p className={styles.lead}>{c["Concept headline"]}</p>
      <div className={styles.split}>{crop("02",styles.conceptCrop)}<div><h3>{c["Origin heading"]}</h3><p>{c["Origin intro"]}</p><div className={styles.quotes}><div><small>Inspiration</small><strong>{c["Original sign"]}</strong><p className={styles.slogan}>“{c["Original slogan"]}”</p><p>{c["Original sign translation"]}</p><p className={styles.translation}>“{c["Original slogan translation"]}”</p></div><div><small>Adaptation</small><strong>{c["Adapted sign"]}</strong><p className={styles.slogan}>“{c["Adapted slogan"]}”</p><p>{c["Adapted sign translation"]}</p><p className={styles.translation}>“{c["Adapted slogan translation"]}”</p></div></div></div></div>
      <div className={styles.subsection}><h3>{c["Objective heading"]}</h3><div className={styles.cols}>{(["Entertainment Value","Creative Conversion","Potential Recognition"] as const).map((k,i)=><div key={k}><small>{["Must-have","Need-to-have","Nice-to-have"][i]}</small><h4>{k}</h4><p>{c[k]}</p></div>)}</div></div>
    </div></section>
    <section id="case-execution" className={styles.chapter}><h2>Creative<br/> Execution.</h2><div>
      <p className={styles.lead}>{c["Execution headline"]}</p>
      <div className={styles.cols+" "+styles.two}>{(["No Physical Location","Visual Realism"] as const).map(k=><div key={k}><h4>{k}</h4><p>{c[k]}</p></div>)}</div>
      {slide("21")&&<figure>{evidence("21")}<figcaption><h4>{c["CG evidence heading"]}</h4><p>{c["CG evidence caption"]}</p></figcaption></figure>}
      {["23","24","25"].some(id=>slide(id))&&<details className={styles.reveal}><summary>{c["Reference heading"]}<span aria-hidden="true"/></summary><div><p>{c["Reference intro"]}</p><div className={styles.referenceGrid}>{["23","24","25"].filter(id=>slide(id)).map((id)=><figure key={id}>{evidence(id,["23","24","25"])}<figcaption>{slide(id)?.title}</figcaption></figure>)}</div></div></details>}
    </div></section>
    <section id="case-mechanics" className={styles.chapter}><h2>Why it<br/> worked.</h2><div>
      <p className={styles.lead}>{c["Mechanics headline"]}</p><p>{c["Mechanics intro"]}</p>
      <div className={styles.subsection}><h3>{c["Audience insight heading"]}</h3><p>{c["Audience insight intro"]}</p>
      <div className={styles.cols+" "+styles.two}><div><h4>{c["Social context heading"]}</h4><p>{c["Social context"]}</p></div><div><h4>{c["Cultural behavior heading"]}</h4><p>{c["Cultural behavior"]}</p></div></div>
      <h4>{c["Creative response heading"]}</h4><p>{c["Creative response"]}</p>
      {slide("28")&&<details className={styles.reveal}><summary>See the original audience insight<span aria-hidden="true"/></summary><div>{evidence("28")}</div></details>}</div>
      <div className={styles.subsection}><h3>{c["Packaging heading"]}</h3><div className={styles.split}><div>{crop("37",styles.postCrop)}<p className={styles.note}>The original post · Threads</p></div><div><p>{c["Packaging intro"]}</p><ol className={styles.hooks}>{(["Hook","Natural follow-up","Clear CTA"] as const).map(k=><li key={k}><small>{k}</small><p>{c[k]}</p></li>)}</ol><p>{c["Distribution"]}</p></div></div></div>
      <div className={styles.subsection}><h3>{c["Script heading"]}</h3><p>{c["Script intro"]}</p><ol className={styles.timeline}>{[1,2,3,4,5].map(i=><li key={i}><span>{String(i).padStart(2,"0")}</span><div><h4>{c[("Beat "+i+" title") as keyof Copy]}</h4><p>{c[("Beat "+i) as keyof Copy]}</p></div></li>)}</ol>
      {slide("30")&&<details className={styles.reveal}><summary>See the original script breakdown<span aria-hidden="true"/></summary><div>{evidence("30")}</div></details>}</div>
    </div></section>
    <section id="case-response" className={styles.chapter}><h2>Audience<br/> Response.</h2><div>
      <div className={styles.response}><div><strong>{c["Repost metric"]}</strong><p>{c["Repost metric label"]}</p></div><p>{c["Audience response"]}</p></div>
      {slide("31")&&<figure>{evidence("31")}<figcaption><h4>How people responded</h4><p>{c["Audience evidence caption"]}</p></figcaption></figure>}
    </div></section>
    {credits}
    {slides.length>0&&<div className={styles.archive}><button onClick={()=>setViewer({kind:"deck",ids:curated.length?curated.map(s=>s.id):slides.map(s=>s.id),initial:(curated[0]||slides[0]).id})}>View original case study<small>{curated.length||slides.length} selected slides · full presentation available</small><span>↗</span></button></div>}
    {viewer&&<SlideViewer slides={slides} viewer={viewer} close={()=>setViewer(null)} title="Trai Đẹp Làm Đồ Họa" />}
  </div>
}

