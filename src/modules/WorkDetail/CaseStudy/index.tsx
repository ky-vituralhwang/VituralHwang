"use client";

import { asText, type RichTextField } from "@prismicio/client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
type Slide = {id:string;title:string;chapter:string;url:string;alt:string};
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

type Viewer = {kind:"focus"|"deck";ids:string[];initial:string};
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
  const evidence=(id:string,ids=[id])=>{const s=slide(id);return s&&<button className={styles.evidence} type="button" onClick={()=>reveal(id,ids)} aria-label={"Enlarge "+s.title}><img src={s.url} alt={s.alt} loading="lazy"/><span aria-hidden="true">↗</span></button>};
  const crop=(id:string,variant:string)=>{const s=slide(id);return s&&<div className={styles.crop+" "+variant}><img src={s.url} alt={s.alt} loading="lazy"/></div>};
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
    {viewer&&<SlideViewer slides={slides} viewer={viewer} close={()=>setViewer(null)} />}
  </div>
}

function HeroPreview({video,poster,blocked}:{video?:string;poster?:string;blocked:boolean}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => {setFailed(false)}, [video]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = false;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (visible && !blocked && !motion.matches && document.visibilityState === "visible") {
        el.muted = true;
        void el.play().catch(() => {});
      } else el.pause();
    };
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting && entries[0].intersectionRatio >= .15;
      update();
    }, {threshold: [.0,.15]});
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    if (blocked || motion.matches) el.pause();
    return () => {
      el.pause();
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
    }
  }, [video, blocked, failed]);
  return <div className={styles.hero}>
    {video && !failed ? <video ref={ref} src={video} poster={poster} muted loop playsInline preload="metadata" aria-label="Project preview, muted" onError={()=>setFailed(true)}/> : poster && <img src={poster} alt="Project storefront"/>}
  </div>
}

function SlideViewer({slides,viewer,close}:{slides:Slide[];viewer:Viewer;close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null),stage=useRef<HTMLDivElement>(null),body=useRef<HTMLDivElement>(null),thumbs=useRef<HTMLDivElement>(null),activeIndex=useRef(0),zoomRef=useRef(1);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null),delta=useRef(0),drag=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  const [full,setFull]=useState(false),[id,setId]=useState(viewer.initial),[zoom,setZoom]=useState(1),[fit,setFit]=useState(800);
  const deck=useMemo(()=>slides.filter(s=>full||viewer.ids.includes(s.id)),[slides,viewer.ids,full]);
  const index=Math.max(0,deck.findIndex(s=>s.id===id));const current=deck[index];activeIndex.current=index;zoomRef.current=zoom;
  const clearWheel=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;delta.current=0};
  const move=(i:number)=>{clearWheel();if(i<0||i>=deck.length)return;setId(deck[i].id);setZoom(1);if(stage.current)stage.current.scrollTo(0,0)};
  useEffect(()=>{const d=dialog.current;if(!d)return;const focus=document.activeElement as HTMLElement|null;d.showModal();const previous=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{clearWheel();d.close();document.body.style.overflow=previous;focus?.focus({preventScroll:true})}},[]);
  useEffect(()=>{const el=stage.current;if(!el)return;const ro=new ResizeObserver(()=>setFit(Math.min(el.clientWidth,el.clientHeight*16/9)));ro.observe(el);return()=>ro.disconnect()},[]);
  useEffect(()=>{const el=body.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{if(zoomRef.current>1||deck.length<2||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||(e.target as HTMLElement).closest("[data-viewer-controls]"))return;e.preventDefault();e.stopPropagation();delta.current+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>{const v=delta.current;clearWheel();if(zoomRef.current===1&&Math.abs(v)>=18)move(activeIndex.current+(v>0?1:-1))},250)};
    el.addEventListener("wheel",wheel,{passive:false});return()=>{el.removeEventListener("wheel",wheel);clearWheel()};
  },[deck]);
  useEffect(()=>{const item=thumbs.current?.children[index] as HTMLElement|undefined;if(item&&thumbs.current)thumbs.current.scrollLeft=Math.max(0,item.offsetLeft-thumbs.current.offsetLeft-thumbs.current.clientWidth/2+item.clientWidth/2)},[index]);
  const pinch=useRef({x:0,y:0});
  if(!current)return null;
  const zoomTo=(n:number)=>{clearWheel();setZoom(Math.min(4,Math.max(1,n)));if(n===1)stage.current?.scrollTo(0,0)};
  return <dialog className={styles.dialog} ref={dialog} aria-label="Slide viewer" data-lenis-prevent onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>{if(zoom!==1||e.target instanceof HTMLSelectElement)return;if(["ArrowRight","ArrowLeft","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();move(index+(/Right|Down/.test(e.key)?1:-1))}}}>
    <header><div><small>{viewer.kind==="deck"?"Original case study":"Visual study"}</small><h3>{viewer.kind==="deck"?"Trai Đẹp Làm Đồ Họa":current.title}</h3></div><div>{viewer.kind==="deck"&&<button onClick={()=>{clearWheel();setFull(!full);setZoom(1);if(full&&!viewer.ids.includes(id))setId(viewer.initial)}}>{full?"Selected slides":"Full deck"} · {full?viewer.ids.length:slides.length}</button>}<button className={styles.close} onClick={close} autoFocus>Close ×</button></div></header>
    <div className={styles.viewerLayout} data-single={deck.length===1} data-deck={viewer.kind==="deck"}>
      {viewer.kind==="deck"&&<aside data-lenis-prevent><small>Contents</small>{Array.from(new Set(deck.map(s=>s.chapter))).map(ch=><div key={ch}><h4>{ch}</h4>{deck.filter(s=>s.chapter===ch).map(s=><button key={s.id} aria-current={s.id===current.id?"page":undefined} onClick={()=>move(deck.indexOf(s))}>{String(deck.indexOf(s)+1).padStart(2,"0")} &nbsp; {s.title}</button>)}</div>)}</aside>}
      <div className={styles.viewerMain} ref={body}>
        <div className={styles.slideTitle}><small>{current.chapter}</small><h3>{current.title}</h3></div>
        <div ref={stage} className={styles.stage} data-zoom={zoom>1}
          onTouchStart={e=>{pinch.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}} onTouchEnd={e=>{if(zoom>1)return;const dx=e.changedTouches[0].clientX-pinch.current.x,dy=e.changedTouches[0].clientY-pinch.current.y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)move(index+(dx<0?1:-1))}}
          onPointerDown={e=>{if(zoom<=1||e.pointerType!=="mouse"||e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{const d=drag.current;if(d){e.currentTarget.scrollLeft=d.left+d.x-e.clientX;e.currentTarget.scrollTop=d.top+d.y-e.clientY}}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null}>
          <img src={current.url} alt={current.alt} draggable={false} style={zoom>1?{width:fit*zoom}:undefined}/>
        </div>
        <div className={styles.controls} data-viewer-controls><button disabled={index===0} onClick={()=>move(index-1)}>‹ <span>Previous</span></button><div>{deck.length>1&&<span aria-live="polite">{String(index+1).padStart(2,"0")} / {deck.length}</span>}<div className={styles.zoom}><button disabled={zoom<=1} aria-label="Zoom out" onClick={()=>zoomTo(zoom-.5)}>−</button><button aria-label="Fit slide" onClick={()=>zoomTo(1)}>{zoom===1?"Fit":Math.round(zoom*100)+"%"}</button><button disabled={zoom>=4} aria-label="Zoom in" onClick={()=>zoomTo(zoom+.5)}>+</button></div></div><button disabled={index===deck.length-1} onClick={()=>move(index+1)}><span>Next</span> ›</button></div>
        {deck.length>1&&<div ref={thumbs} className={styles.thumbs} data-viewer-controls data-lenis-prevent>{deck.map((s,i)=><button key={s.id} onClick={()=>move(i)} aria-label={"Slide "+(i+1)+": "+s.title} aria-current={i===index?"page":undefined}><img src={s.url} alt="" loading="lazy"/><span>{String(i+1).padStart(2,"0")}</span></button>)}</div>}
      </div>
    </div>
  </dialog>
}
