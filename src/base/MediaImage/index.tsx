"use client";

import {getImageProps} from "next/image";
import {useCallback,useEffect,useRef,useState,type CSSProperties,type RefObject} from "react";
import {canUseNextFallback,displaySizes,primarySource,type ImageSource,type MediaRequest} from "./policy";

type Props = MediaRequest & {
  alt: string;
  className?: string;
  style?: CSSProperties;
  cover?: boolean;
  eager?: boolean;
  fetchPriority?: "high"|"low"|"auto";
  fill?: boolean;
  draggable?: boolean;
  fallbackLabel?: string;
  preview?: string;
  onThumbnail?: (src:string,resolved:string)=>void;
  onReady?: (src:string)=>void;
};
export function useThumbnails() {
  const [previews,setPreviews]=useState<Record<string,string>>({});
  const remember=useCallback((src:string,resolved:string)=>{
    setPreviews(old=>old[src]===resolved?old:{...old,[src]:resolved});
  },[]);
  return {previews,remember};
}

export function imageSources(request:MediaRequest):ImageSource[] {
  const primary=primarySource(request);
  const sources=[primary];
  // Retry the original CMS URL (not a smaller image and never the thumbnail).
  if(primary.src!==request.src || primary.srcSet) sources.push({src:request.src});
  if(canUseNextFallback(request.src) && !request.original){
    const {props}=getImageProps({src:request.src,alt:"",fill:true,
      sizes:displaySizes(request),quality:90});
    sources.push({src:props.src,srcSet:props.srcSet,sizes:props.sizes});
  }
  return sources;
}

// Keep at most one speculative full-size image in flight across the page.
// It uses the exact same CDN URL, sizes and srcset as the real active slide.
let warming:HTMLImageElement|null=null;
const warmed=new Set<string>();
export function useSlidePrefetch(
  frame:RefObject<HTMLElement|null>, activeSrc:string|undefined, next:MediaRequest|undefined
) {
  const [ready,setReady]=useState("");
  const [near,setNear]=useState(false);
  const hasActive=Boolean(activeSrc);
  useEffect(()=>{
    const node=frame.current;
    if(!node || typeof IntersectionObserver==="undefined") return;
    const observer=new IntersectionObserver(entries=>setNear(entries[0]?.isIntersecting??false),{rootMargin:"200px"});
    observer.observe(node);
    return ()=>observer.disconnect();
  },[frame,hasActive]);
  const markReady=useCallback((src:string)=>setReady(src),[]);
  const source=next?primarySource(next):undefined;
  const src=source?.src,srcSet=source?.srcSet,sizes=source?.sizes;
  useEffect(()=>{
    if(!near || !activeSrc || ready!==activeSrc || !src || next?.src===activeSrc) return;
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
    if(connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType||"")) return;
    const timer=setTimeout(()=>{
      if(document.visibilityState!=="visible" || warming) return;
      const key=JSON.stringify([src,srcSet,sizes,innerWidth,devicePixelRatio]);
      if(warmed.has(key)) return;
      const img=new window.Image();
      warming=img;
      img.fetchPriority="low";
      img.decoding="async";
      const release=()=>{if(warming===img)warming=null;};
      img.onload=()=>{warmed.add(key);if(warmed.size>32)warmed.delete(warmed.values().next().value!);release();};
      img.onerror=release;
      // A hung speculative request must not block future carousels forever.
      setTimeout(release,15000);
      if(sizes)img.sizes=sizes;
      if(srcSet)img.srcset=srcSet;
      img.src=src;
    },180);
    return ()=>clearTimeout(timer);
  },[near,ready,activeSrc,src,srcSet,sizes,next?.src]);
  return markReady;
}

export default function MediaImage(props:Props) {
  return <Asset key={props.src} {...props}/>;
}
function Asset({alt,className,style,cover,eager,fetchPriority,fill,draggable,fallbackLabel,preview,onThumbnail,onReady,...request}:Props) {
  const {src,width,height,thumbnail}=request;
  const sources=imageSources(request);
  const [attempt,setAttempt]=useState(0);
  const [loaded,setLoaded]=useState(false);
  const [near,setNear]=useState(false);
  const image=useRef<HTMLImageElement|null>(null);
  // Native lazy-loading can defer a visible image until after video and other
  // requests. Explicitly activate approaching images without preloading the
  // whole portfolio at page entry.
  const active=Boolean(cover||eager||near);
  useEffect(()=>{
    const node=image.current;
    if(active||!node||loaded||attempt>=sources.length)return;
    if(typeof IntersectionObserver==="undefined"){setNear(true);return;}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){setNear(true);observer.disconnect();}
    },{rootMargin:"480px"});
    observer.observe(node);
    return ()=>observer.disconnect();
  },[active,loaded,attempt,sources.length]);
  const ready=useCallback((node:HTMLImageElement)=>{
    if(!node.naturalWidth)return;
    setLoaded(true);
    onThumbnail?.(src,node.currentSrc);
    onReady?.(src);
  },[src,onThumbnail,onReady]);
  const fail=useCallback(()=>{
    setAttempt(current=>current===attempt?attempt+1:current);
    setLoaded(false);
  },[attempt]);
  const checkInitialLoad=useCallback((node:HTMLImageElement|null)=>{
    image.current=node;
    if(!node?.complete || !node.currentSrc)return;
    if(node.naturalWidth)ready(node);
    else fail();
  },[ready,fail]);
  // A stalled request often never fires onError. Start the deadline only
  // once the asset is approaching the viewport or explicitly requested.
  // Keep the final source alive on very slow connections.
  useEffect(()=>{
    if(!active||loaded||attempt>=sources.length-1)return;
    const timer=setTimeout(()=>{
      const node=image.current;
      if(node?.complete&&node.naturalWidth){ready(node);return;}
      fail();
    },10000);
    return ()=>clearTimeout(timer);
  },[active,loaded,attempt,sources.length,ready,fail]);
  const layout:CSSProperties=fill?{position:"absolute",inset:0,width:"100%",height:"100%",...style}:{...style};
  if(attempt>=sources.length)return <span className={className} role={alt?"img":undefined}
    aria-label={alt?"Image unavailable: "+alt:undefined}
    style={{...layout,aspectRatio:!fill&&width&&height?width/height:undefined,display:"grid",placeItems:"center",color:"#aaa"}}>{fallbackLabel||"Image unavailable"}</span>;
  const source=sources[attempt];
  if(preview&&!loaded){
    layout.backgroundImage="url("+JSON.stringify(preview)+")";
    layout.backgroundSize="var(--gallery-fit, contain)";
    layout.backgroundPosition="center";
    layout.backgroundRepeat="no-repeat";
  }
  // Browser discovers the final responsive candidate from server-rendered HTML.
  // No JS preload of the same original and no duplicate placeholder request.
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={attempt} className={className} alt={alt} width={width} height={height} draggable={draggable}
    style={layout} loading={active?"eager":"lazy"}
    fetchPriority={fetchPriority??(cover?"high":thumbnail?"low":"auto")} decoding="async"
    sizes={source.sizes} srcSet={source.srcSet} src={source.src}
    onError={fail} onLoad={e=>ready(e.currentTarget)} ref={checkInitialLoad}/>;
}
