"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { videoSources, resolveRatio, type VideoSource } from "./sources";
import styles from "./style.module.scss";

// Meta's embed script upgrades this blockquote to the public post. Keep its
// mutation in an unmanaged subtree and never inline content scraped from the post.
function ThreadsPost({ permalink, link, onUnavailable }: { permalink: string; link: string; onUnavailable: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const unavailable=useRef(onUnavailable);
  unavailable.current=onUnavailable;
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
    script.onerror = () => {setFailed(true);unavailable.current()};
    host.replaceChildren(quote);
    host.append(script);
    const timeout = window.setTimeout(() => {
      if (!host.querySelector("iframe")) {setFailed(true);unavailable.current()}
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


type InstagramWindow = Window & { instgrm?: { Embeds: { process: () => void } } };
let instagramReady: Promise<void> | undefined;
function loadInstagram() {
  const w = window as InstagramWindow;
  if (w.instgrm?.Embeds) return Promise.resolve();
  if (!instagramReady) instagramReady = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.instagram.com/embed.js";
    script.async = true;
    script.onload = () => w.instgrm?.Embeds ? resolve() : reject(new Error("Instagram embed unavailable"));
    script.onerror = () => { script.remove(); reject(new Error("Instagram embed unavailable")); };
    document.head.append(script);
  }).catch(error => { instagramReady = undefined; throw error; });
  return instagramReady;
}

function InstagramPost({permalink, link}: {permalink: string; link: string}) {
  const root = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    let disposed = false, started = false;
    let approach: IntersectionObserver | undefined;
    let frames: MutationObserver | undefined;
    let timeout: number | undefined;
    setPending(true);
    setFailed(false);

    const stopWaiting = () => {
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
    const fail = () => {
      if (!disposed) { setPending(false); setFailed(true); }
      stopWaiting();
    };
    const load = () => {
      if (disposed || started) return;
      started = true;
      approach?.disconnect();
      const quote = document.createElement("blockquote");
      quote.className = "instagram-media";
      quote.setAttribute("data-instgrm-permalink", permalink);
      quote.setAttribute("data-instgrm-version", "14");
      const anchor = document.createElement("a");
      anchor.href = link;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.textContent = "View original post on Instagram ↗";
      quote.append(anchor);
      host.replaceChildren(quote);

      frames = new MutationObserver(() => {
        if (!disposed && host.querySelector("iframe")) {
          setPending(false);
          setFailed(false);
          stopWaiting();
        }
      });
      frames.observe(host, { childList: true, subtree: true });
      timeout = window.setTimeout(() => { if (!host.querySelector("iframe")) fail(); }, 12000);
      loadInstagram().then(() => {
        if (!disposed) (window as InstagramWindow).instgrm?.Embeds.process();
      }).catch(fail);
    };

    // Start before the post enters view, not on click. Keep the embed mounted
    // after loading so scrolling away and back never reloads the post.
    if ("IntersectionObserver" in window) {
      approach = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) load();
      }, { rootMargin: "700px 0px" });
      approach.observe(host);
    } else {
      load();
    }
    return () => {
      disposed = true;
      approach?.disconnect();
      frames?.disconnect();
      stopWaiting();
      host.replaceChildren();
    };
  }, [permalink, link]);
  return <div className={styles.instagram} data-pending={pending}>
    <div ref={root} aria-busy={pending}/>
    {failed && <p role="status">The embedded post is unavailable here. <a href={link} target="_blank" rel="noopener noreferrer">Open in Instagram ↗</a></p>}
  </div>;
}

type YouTubePlayer = { destroy: () => void };
type YouTubeAPI = { Player: new (element: HTMLIFrameElement, options: {
  events: { onStateChange: (event: {data: number}) => void; onError: () => void }
}) => YouTubePlayer };
type VimeoPlayer = { on: (name: string, callback: () => void) => void; off: (name: string, callback: () => void) => void };
type VideoWindow = Window & {
  YT?: YouTubeAPI; onYouTubeIframeAPIReady?: () => void;
  Vimeo?: { Player: new (element: HTMLIFrameElement) => VimeoPlayer };
};

let youtubeReady: Promise<YouTubeAPI> | undefined;
let vimeoReady: Promise<NonNullable<VideoWindow["Vimeo"]>> | undefined;
function loadYouTube() {
  const w = window as VideoWindow;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  if (!youtubeReady) youtubeReady = new Promise<YouTubeAPI>((resolve,reject) => {
    const script = document.createElement("script");
    const previous = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { previous?.(); if (w.YT?.Player) resolve(w.YT); };
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => { script.remove(); reject(new Error("YouTube API unavailable")); };
    document.head.append(script);
  }).catch(error => { youtubeReady = undefined; throw error; });
  return youtubeReady;
}
function loadVimeo() {
  const w = window as VideoWindow;
  if (w.Vimeo?.Player) return Promise.resolve(w.Vimeo);
  if (!vimeoReady) vimeoReady = new Promise<NonNullable<VideoWindow["Vimeo"]>>((resolve,reject) => {
    const script = document.createElement("script");
    script.src = "https://player.vimeo.com/api/player.js";
    script.async = true;
    script.onload = () => w.Vimeo?.Player ? resolve(w.Vimeo) : reject(new Error("Vimeo API unavailable"));
    script.onerror = () => { script.remove(); reject(new Error("Vimeo API unavailable")); };
    document.head.append(script);
  }).catch(error => { vimeoReady = undefined; throw error; });
  return vimeoReady;
}

function EmbeddedPlayer({source,title,onActiveChange,onError}: {
  source: Extract<VideoSource,{kind:"youtube"|"vimeo"}>;
  title:string; onActiveChange:(active:boolean)=>void; onError:()=>void;
}) {
  const host=useRef<HTMLDivElement>(null);
  const handlers=useRef({onActiveChange,onError});
  handlers.current={onActiveChange,onError};
  const kind=source.kind;
  const src=kind==="youtube"
    ? "https://www.youtube-nocookie.com/embed/"+source.id+"?autoplay=1&playsinline=1&rel=0&enablejsapi=1"
    : source.embed;
  useEffect(()=>{
    if(!host.current) return;
    // Own this subtree because the provider SDK may remove the iframe on cleanup.
    const root=host.current;
    const iframe=document.createElement("iframe");
    iframe.title=title;
    const url=new URL(src);
    if(kind==="youtube" && window.location.origin!=="null") url.searchParams.set("origin",window.location.origin);
    iframe.src=url.href;
    iframe.allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
    iframe.referrerPolicy="strict-origin-when-cross-origin";
    iframe.allowFullscreen=true;
    root.replaceChildren(iframe);
    let disposed=false, player:YouTubePlayer|undefined, vimeo:VimeoPlayer|undefined;
    const active=()=>{if(!disposed)handlers.current.onActiveChange(true)};
    const ended=()=>{if(!disposed)handlers.current.onActiveChange(false)};
    const error=()=>{if(!disposed){ended();handlers.current.onError()}};
    if(kind==="youtube") {
      loadYouTube().then(api=>{
        if(disposed)return;
        player=new api.Player(iframe,{events:{
          onStateChange: ({data})=>{if(data===1||data===3)active();if(data===0||data===2)ended()},
          onError:error
        }});
      }).catch(()=>{/* Native player and external link remain usable without the API. */});
    } else {
      loadVimeo().then(api=>{
        if(disposed)return;
        vimeo=new api.Player(iframe);
        vimeo.on("play",active);vimeo.on("pause",ended);vimeo.on("ended",ended);vimeo.on("error",error);
      }).catch(()=>{});
    }
    return ()=>{
      disposed=true;
      if(vimeo){vimeo.off("play",active);vimeo.off("pause",ended);vimeo.off("ended",ended);vimeo.off("error",error)}
      player?.destroy();
      root.replaceChildren();
    };
  },[kind,src,title]);
  return <div ref={host} className={styles.embedded}/>;
}

type Props = {
  title?: string;
  videoUrl?: string;
  threadsUrl?: string;
  poster?: string;
  ratio?: string | null;
  onActiveChange?: (active: boolean) => void;
};
const labels={youtube:"YouTube",vimeo:"Vimeo",direct:"Video",threads:"Threads",instagram:"Instagram"};
const isSocial=(kind:string)=>kind==="threads"||kind==="instagram";

export default function FullProjectVideo({ title="Project video", videoUrl, threadsUrl, poster, ratio, onActiveChange }: Props) {
  const sources=videoSources(videoUrl,threadsUrl);
  const [selected,setSelected]=useState<string>();
  const [opened,setOpened]=useState(false);
  const [failed,setFailed]=useState(false);
  const source=sources.find(s=>s.kind===selected)||sources[0];
  const callback=useRef(onActiveChange);
  callback.current=onActiveChange;
  const active=(value:boolean)=>callback.current?.(value);
  useEffect(()=>{setSelected(undefined);setOpened(false);setFailed(false);active(false);return ()=>active(false)},[videoUrl,threadsUrl]);
  if (!source) return null;
  const select=(kind:string)=>{if(kind===source.kind)return;setSelected(kind);setOpened(kind==="threads");setFailed(false);active(kind==="threads")};
  const open=()=>{setOpened(true);setFailed(false);active(true)};
  const close=()=>{setOpened(false);setFailed(false);active(false)};
  const playbackError=()=>{setFailed(true);active(false)};
  const aspect=resolveRatio(ratio,source);
  const frameStyle={"--video-ratio":aspect.replace(":"," / ")} as CSSProperties;
  const portrait=aspect==="9:16"||aspect==="4:5";
  return <div className={styles.player}>
    {sources.length>1&&<div className={styles.sources} role="group" aria-label="Video source">
      {sources.map(s=><button key={s.kind} type="button" aria-pressed={source.kind===s.kind} onClick={()=>select(s.kind)}>{labels[s.kind]}</button>)}
    </div>}
    <div className={isSocial(source.kind)?styles.threadsWrap:styles.video} data-ratio={aspect} data-portrait={portrait} data-provider={source.kind}>
      {source.kind==="threads"
        ? opened ? <ThreadsPost permalink={source.permalink} link={source.url} onUnavailable={()=>active(false)}/> : <button className={styles.openThreads} type="button" onClick={open}>Load Threads post</button>
        : source.kind==="instagram"
          ? <InstagramPost key={source.permalink} permalink={source.permalink} link={source.url}/>
        : <div className={styles.frame} style={frameStyle}>
            {opened
              ? source.kind==="direct"
                ? <video title={title} src={source.url} controls autoPlay playsInline preload="metadata" onPlay={()=>active(true)} onPause={()=>active(false)} onEnded={()=>active(false)} onError={playbackError}/>
                : <EmbeddedPlayer source={source} title={title} onActiveChange={active} onError={playbackError}/>
              : <button className={styles.poster} type="button" onClick={open} aria-label="Play full project video">
                  {poster&&<img src={poster} alt="" loading="lazy"/>}
                  <span><b aria-hidden="true">▶</b>Watch the full project</span>
                </button>}
          </div>}
      {failed&&<p className={styles.error} role="status">This video could not be played here. Use the link below to watch it.</p>}
      <div className={styles.links}>
        <a href={source.url} target="_blank" rel="noopener noreferrer">{isSocial(source.kind)?"Open original post":source.kind==="direct"?"Open video":"Open on "+labels[source.kind]} ↗</a>
        {opened&&source.kind!=="instagram"&&<button type="button" onClick={close}>{isSocial(source.kind)?"Close post":"Close video"} ×</button>}
      </div>
    </div>
  </div>;
}
