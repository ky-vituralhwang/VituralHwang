"use client";
import WorkImage, {useThumbnails,useSlidePrefetch} from "../WorkImage";
import {assetDimensions} from "../../../base/MediaImage/policy";

import {useEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type TouchEvent} from "react";
import {PrismicRichText} from "@prismicio/react";
import StoryClip from "../VituralightStory/Clip";
import {field,items,plain,rich,url,type Fields} from "./model";
import {assetRatio,galleryRatio,mediaRatio} from "./mediaLayout";
import styles from "./style.module.scss";

export {mediaRatio} from "./mediaLayout";
const isVideo=(src:string)=>/\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(src);
export function galleryItems(p:Fields){return items(p.media).flatMap(row=>{
  const src=url(row.media);
  return src?[{src,poster:url(row.poster),title:field(row,"title"),caption:field(row,"caption"),alt:field(row,"alt")||field(row,"title")||field(row,"caption")||"Project media",description:row.description,video:isVideo(src),dimensions:assetDimensions(row.media),posterDimensions:assetDimensions(row.poster),ratio:assetRatio(row.media)||assetRatio(row.poster)}]:[];
});}
function Copy({value}:{value:unknown}){return plain(value)?(typeof value==="string"?<p>{value}</p>:<PrismicRichText field={rich(value)}/>):null;}
function Chevron({direction}:{direction:"left"|"right"}){
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={direction==="left"?"m15 5-7 7 7 7":"m9 5 7 7-7 7"}/></svg>;
}
function VideoMark(){return <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.5 12 8l-7 4.5z"/></svg>;}

export default function Gallery({p,blocked=false}:{p:Fields;blocked?:boolean}){
  const media=galleryItems(p),[active,setActive]=useState(0);
  const {previews,remember}=useThumbnails();
  const thumb=useRef<HTMLButtonElement>(null),touch=useRef<[number,number]|null>(null);
  const count=media.length,index=Math.min(active,Math.max(0,count-1)),m=media[index];
  const change=(step:number)=>{if(count>1)setActive(current=>(Math.min(current,count-1)+step+count)%count)};
  useEffect(()=>{
    const item=thumb.current,parent=item?.parentElement;
    if(item&&parent){const a=item.getBoundingClientRect(),b=parent.getBoundingClientRect();if(a.left<b.left||a.right>b.right)parent.scrollLeft+=a.left-b.left-(b.width-a.width)/2;}
  },[index]);
  // The frame ratio depends on the entire collection, not the selected item.
  const ratio=galleryRatio(p.aspect_ratio,p.custom_ratio,media.map(item=>item.ratio));
  const fit=p.fit==="Cover"?"cover":"contain";
  const hasCopy=media.some(item=>Boolean(item.title||item.caption||plain(item.description)));
  const side=hasCopy&&["Left","Right"].includes(field(p,"text_position"));
  const frame=useRef<HTMLDivElement>(null);
  const mainSizes=side ? "(max-width: 800px) 91vw, (min-width: 1864px) 1120px, 61vw" : "(min-width: 1864px) 1696px, 91vw";
  const frameAspect=ratio?.includes("/")?Number(ratio.split("/")[0])/Number(ratio.split("/")[1]):Number(ratio);
  const coverRatio=fit==="cover"&&frameAspect>0?frameAspect:undefined;
  const containRatio=fit==="contain"&&frameAspect>0?frameAspect:undefined;
  const next=count>1?media[(index+1)%count]:undefined;
  const markReady=useSlidePrefetch(frame,m?.video?undefined:m?.src,next&&!next.video?{src:next.src,sizes:mainSizes,...next.dimensions,coverRatio,containRatio}:undefined);
  if(!m)return null;
  const swipe={
    onTouchStart:(e:TouchEvent)=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY]},
    onTouchCancel:()=>{touch.current=null},
    onTouchEnd:(e:TouchEvent)=>{if(!touch.current||count<2)return;const [x,y]=touch.current;touch.current=null;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1)}
  };
  const keys=(e:KeyboardEvent)=>{if(count<2||e.target instanceof HTMLVideoElement||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();change(e.key==="ArrowRight"?1:-1)}};
  return <section className={styles.gallery} aria-label={field(p,"heading")||"Media gallery"} onKeyDown={keys}>
    {field(p,"heading")&&<h3>{field(p,"heading")}</h3>}<Copy value={p.description}/>
    <div className={side?styles.gallerySplit+(p.text_position==="Left"?" "+styles.galleryTextLeft:""):undefined}>
      <div className={styles.galleryMedia}>
        <div ref={frame} className={styles.galleryFrame+(ratio?" "+styles.galleryFixed:"")} style={{aspectRatio:ratio,"--gallery-fit":fit} as CSSProperties} {...swipe}>
          {m.video?(blocked?<video src={m.src} poster={m.poster||undefined} muted playsInline preload="none" aria-label={m.alt}/>:<StoryClip key={m.src} src={m.src} poster={m.poster||undefined} label={m.alt}/>):<WorkImage eager={index!==0} onReady={markReady} preview={previews[m.src]} src={m.src} alt={m.alt} sizes={mainSizes} {...m.dimensions} coverRatio={coverRatio} containRatio={containRatio}/>}
        </div>
        {count>1&&<div className={styles.galleryToolbar}>
          <div className={styles.galleryThumbs}>{media.map((item,i)=><button ref={i===index?thumb:undefined} key={i} type="button" aria-current={i===index?"true":undefined} aria-label={"View "+(item.title||item.alt)+" "+(i+1)} onClick={()=>setActive(i)}>
            {item.poster||!item.video?<WorkImage thumbnail onThumbnail={remember} src={item.poster||item.src} alt="" {...(item.poster?item.posterDimensions:item.dimensions)} sizes="(max-width: 800px) 66px, (min-width: 1547px) 116px, 7.5vw" fallbackLabel={String(i+1)}/>:<VideoMark/>}
            {item.video&&item.poster&&<span className={styles.galleryVideoBadge}><VideoMark/></span>}
          </button>)}</div>
          <div className={styles.galleryNav}>
            <button type="button" onClick={()=>change(-1)} aria-label="Previous media"><Chevron direction="left"/></button>
            <span aria-live="polite" aria-atomic="true"><b>{String(index+1).padStart(2,"0")}</b><span aria-hidden="true"> / </span><span>{String(count).padStart(2,"0")}</span></span>
            <button type="button" onClick={()=>change(1)} aria-label="Next media"><Chevron direction="right"/></button>
          </div>
        </div>}
      </div>
      {hasCopy&&<div className={styles.galleryCopy}>{media.map((item,i)=><div key={i} className={i!==index?styles.galleryCopyInactive:undefined} aria-hidden={i!==index?true:undefined}>
        {item.title&&<h4>{item.title}</h4>}{item.caption&&<p className={styles.galleryCaption}>{item.caption}</p>}<Copy value={item.description}/>
      </div>)}</div>}
    </div>
    {url(p.destination)&&field(p,"link_label")&&<a className={styles.galleryLink} href={url(p.destination)} target="_blank" rel="noopener noreferrer">{field(p,"link_label")} ↗</a>}
  </section>
}
