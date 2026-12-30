"use client";
import {useEffect,useRef,useState,type CSSProperties} from "react";
import {PrismicRichText} from "@prismicio/react";
import StoryClip from "../VituralightStory/Clip";
import {field,items,plain,rich,url,type Fields} from "./model";
import styles from "./style.module.scss";

const isVideo=(src:string)=>/\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(src);
export function mediaRatio(value:unknown,custom:unknown):string|undefined {
  if(value==="Custom"&&typeof custom==="number"&&Number.isFinite(custom)&&custom>=.1&&custom<=20)return String(custom);
  if(typeof value==="string"&&/^[1-9]\d*:[1-9]\d*$/.test(value))return value.replace(":"," / ");
  return undefined;
}
export function galleryItems(p:Fields){return items(p.media).flatMap(row=>{
  const src=url(row.media);
  return src?[{src,poster:url(row.poster),title:field(row,"title"),caption:field(row,"caption"),alt:field(row,"alt")||field(row,"title")||field(row,"caption")||"Project media",description:row.description,video:isVideo(src)}]:[];
});}
function Copy({value}:{value:unknown}){return plain(value)?(typeof value==="string"?<p>{value}</p>:<PrismicRichText field={rich(value)}/>):null;}

export default function Gallery({p,blocked=false}:{p:Fields;blocked?:boolean}){
  const media=galleryItems(p),[active,setActive]=useState(0),[expanded,setExpanded]=useState(false),[zoom,setZoom]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),thumb=useRef<HTMLButtonElement>(null),touch=useRef<[number,number]|null>(null);
  const count=media.length,index=Math.min(active,Math.max(0,count-1)),m=media[index];
  const change=(next:number)=>{setActive((next+count)%count);setZoom(false)};
  useEffect(()=>{if(expanded&&dialog.current&&!dialog.current.open)dialog.current.showModal();if(!expanded&&dialog.current?.open)dialog.current.close();},[expanded]);
  useEffect(()=>{if(expanded){const previous=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=previous;trigger.current?.focus({preventScroll:true})}}},[expanded]);
  useEffect(()=>{const item=thumb.current,parent=item?.parentElement;if(item&&parent){const a=item.getBoundingClientRect(),b=parent.getBoundingClientRect();if(a.left<b.left||a.right>b.right)parent.scrollLeft+=a.left-b.left-(b.width-a.width)/2;}},[index]);
  if(!m)return null;
  const ratio=mediaRatio(p.aspect_ratio,p.custom_ratio),fit=p.fit==="Cover"?"cover":"contain";
  const hasCopy=Boolean(m.title||m.caption||plain(m.description)),side=hasCopy&&["Left","Right"].includes(field(p,"text_position"));
  const open=()=>{setZoom(false);setExpanded(true)};
  const nav=count>1&&<div className={styles.galleryNav}><button type="button" onClick={()=>change(index-1)} aria-label="Previous media">←</button><span aria-live="polite">{String(index+1).padStart(2,"0")} / {String(count).padStart(2,"0")}</span><button type="button" onClick={()=>change(index+1)} aria-label="Next media">→</button></div>;
  const copy=hasCopy&&<div className={styles.galleryCopy}>{m.title&&<h4>{m.title}</h4>}{m.caption&&<p className={styles.galleryCaption}>{m.caption}</p>}<Copy value={m.description}/></div>;
  const swipe={onTouchStart:(e:React.TouchEvent)=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY]},onTouchEnd:(e:React.TouchEvent)=>{if(!touch.current||count<2)return;const [x,y]=touch.current;touch.current=null;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)change(index+(dx<0?1:-1))}};
  const keys=(e:React.KeyboardEvent)=>{if(count<2||e.target instanceof HTMLVideoElement)return;if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();change(index+(e.key==="ArrowRight"?1:-1))}};
  return <section className={styles.gallery} aria-label={field(p,"heading")||"Media gallery"} onKeyDown={keys}>
    {field(p,"heading")&&<h3>{field(p,"heading")}</h3>}<Copy value={p.description}/>
    <div className={side?styles.gallerySplit+(p.text_position==="Left"?" "+styles.galleryTextLeft:""):undefined}>
      <div className={styles.galleryMedia}>
        <div className={styles.galleryFrame+(ratio?" "+styles.galleryFixed:"")} style={{aspectRatio:ratio,"--gallery-fit":fit} as CSSProperties} {...swipe}>
          {m.video?(expanded||blocked?<video src={m.src} poster={m.poster||undefined} muted playsInline preload="none" aria-label={m.alt}/>:<StoryClip key={m.src} src={m.src} poster={m.poster||undefined} label={m.alt}/>):<img src={m.src} alt={m.alt} loading="lazy" decoding="async"/>}
          <button ref={trigger} className={styles.galleryExpand} type="button" onClick={open} aria-label="Open media fullscreen">↗</button>
        </div>
        {count>1&&<><div className={styles.galleryNavRow}>{nav}</div><div className={styles.galleryThumbs}>{media.map((item,i)=><button ref={i===index?thumb:undefined} key={i} type="button" aria-current={i===index?"true":undefined} aria-label={"View "+(item.title||item.alt)+" "+(i+1)} onClick={()=>change(i)}>{item.poster||!item.video?<img src={item.poster||item.src} alt="" loading="lazy"/>:<span>▶</span>}{item.video&&item.poster&&<span className={styles.galleryVideoBadge}>▶</span>}</button>)}</div></>}
      </div>{copy}
    </div>
    {url(p.destination)&&field(p,"link_label")&&<a className={styles.galleryLink} href={url(p.destination)} target="_blank" rel="noopener noreferrer">{field(p,"link_label")} ↗</a>}
    <dialog ref={dialog} className={styles.galleryDialog} aria-label={m.title||"Media viewer"} onCancel={e=>{e.preventDefault();setExpanded(false)}} onClose={()=>setExpanded(false)} onClick={e=>{if(e.target===e.currentTarget)setExpanded(false)}}>
      {expanded&&<><div className={styles.galleryDialogHeader}><span>{m.title||m.caption||"Media gallery"}</span><button autoFocus type="button" onClick={()=>setExpanded(false)}>Close ×</button></div>
      <div className={styles.galleryDialogStage+(zoom?" "+styles.galleryZoom:"")} {...(!zoom?swipe:{})}>{m.video?<video key={m.src} src={m.src} poster={m.poster||undefined} autoPlay muted playsInline loop controls aria-label={m.alt}/>:<img src={m.src} alt={m.alt}/>}</div>
      <div className={styles.galleryDialogFooter}>{nav}{!m.video&&<button type="button" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?"Fit":"Zoom +"}</button>}</div></>}
    </dialog>
  </section>
}
