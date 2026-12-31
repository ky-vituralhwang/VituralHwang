"use client";
import WorkImage, {useSlidePrefetch} from "../WorkImage";
import {useEffect, useMemo, useRef, useState} from "react";
import styles from "../CaseStudy/style.module.scss";
export type Slide = {id:string;title:string;chapter:string;url:string;alt:string};
export type Viewer = {kind:"focus"|"deck";ids:string[];initial:string};

export function HeroPreview({video,poster,blocked,label = "Project preview"}:{video?:string;poster?:string;blocked:boolean;label?:string}) {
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
    {video && !failed ? <video ref={ref} src={video} poster={poster} muted loop playsInline preload="metadata" aria-label={label + ", muted"} onError={()=>setFailed(true)}/> : poster && <WorkImage cover sizes="(min-width: 1864px) 1696px, 91vw" src={poster} alt={label}/>}
  </div>
}

export function SlideViewer({slides,viewer,close,title}:{slides:Slide[];viewer:Viewer;close:()=>void;title:string}) {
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
  const next=deck[index+1];
  const markReady=useSlidePrefetch(stage,current?.url,next?{src:next.url,sizes:"100vw",original:true}:undefined);
  if(!current)return null;
  const zoomTo=(n:number)=>{clearWheel();setZoom(Math.min(4,Math.max(1,n)));if(n===1)stage.current?.scrollTo(0,0)};
  return <dialog className={styles.dialog} ref={dialog} aria-label="Slide viewer" data-lenis-prevent onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>{if(zoom!==1||e.target instanceof HTMLSelectElement)return;if(["ArrowRight","ArrowLeft","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();move(index+(/Right|Down/.test(e.key)?1:-1))}}}>
    <header><div><small>{viewer.kind==="deck"?"Original case study":"Visual study"}</small><h3>{viewer.kind==="deck"?title:current.title}</h3></div><div>{viewer.kind==="deck"&&<button onClick={()=>{clearWheel();setFull(!full);setZoom(1);if(full&&!viewer.ids.includes(id))setId(viewer.initial)}}>{full?"Selected slides":"Full deck"} · {full?viewer.ids.length:slides.length}</button>}<button className={styles.close} onClick={close} autoFocus>Close ×</button></div></header>
    <div className={styles.viewerLayout} data-single={deck.length===1} data-deck={viewer.kind==="deck"}>
      {viewer.kind==="deck"&&<aside data-lenis-prevent><small>Contents</small>{Array.from(new Set(deck.map(s=>s.chapter))).map(ch=><div key={ch}><h4>{ch}</h4>{deck.filter(s=>s.chapter===ch).map(s=><button key={s.id} aria-current={s.id===current.id?"page":undefined} onClick={()=>move(deck.indexOf(s))}>{String(deck.indexOf(s)+1).padStart(2,"0")} &nbsp; {s.title}</button>)}</div>)}</aside>}
      <div className={styles.viewerMain} ref={body}>
        <div className={styles.slideTitle}><small>{current.chapter}</small><h3>{current.title}</h3></div>
        <div ref={stage} className={styles.stage} data-zoom={zoom>1}
          onTouchStart={e=>{pinch.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}} onTouchEnd={e=>{if(zoom>1)return;const dx=e.changedTouches[0].clientX-pinch.current.x,dy=e.changedTouches[0].clientY-pinch.current.y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)move(index+(dx<0?1:-1))}}
          onPointerDown={e=>{if(zoom<=1||e.pointerType!=="mouse"||e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{const d=drag.current;if(d){e.currentTarget.scrollLeft=d.left+d.x-e.clientX;e.currentTarget.scrollTop=d.top+d.y-e.clientY}}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null}>
          <WorkImage original eager onReady={markReady} sizes="100vw" src={current.url} alt={current.alt} draggable={false} style={zoom>1?{width:fit*zoom}:undefined}/>
        </div>
        <div className={styles.controls} data-viewer-controls><button disabled={index===0} onClick={()=>move(index-1)}>‹ <span>Previous</span></button><div>{deck.length>1&&<span aria-live="polite">{String(index+1).padStart(2,"0")} / {deck.length}</span>}<div className={styles.zoom}><button disabled={zoom<=1} aria-label="Zoom out" onClick={()=>zoomTo(zoom-.5)}>−</button><button aria-label="Fit slide" onClick={()=>zoomTo(1)}>{zoom===1?"Fit":Math.round(zoom*100)+"%"}</button><button disabled={zoom>=4} aria-label="Zoom in" onClick={()=>zoomTo(zoom+.5)}>+</button></div></div><button disabled={index===deck.length-1} onClick={()=>move(index+1)}><span>Next</span> ›</button></div>
        {deck.length>1&&<div ref={thumbs} className={styles.thumbs} data-viewer-controls data-lenis-prevent>{deck.map((s,i)=><button key={s.id} onClick={()=>move(i)} aria-label={"Slide "+(i+1)+": "+s.title} aria-current={i===index?"page":undefined}><WorkImage thumbnail src={s.url} alt="" sizes="100px"/><span>{String(i+1).padStart(2,"0")}</span></button>)}</div>}
      </div>
    </div>
  </dialog>
}
