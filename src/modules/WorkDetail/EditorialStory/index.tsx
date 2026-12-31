"use client";
import WorkImage from "../WorkImage";
import {assetDimensions} from "../../../base/MediaImage/policy";
import Link from "next/link";
import { PrismicRichText } from "@prismicio/react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import FullProjectVideo from "../FullProjectVideo";
import {videoConfig, videoSources} from "../FullProjectVideo/sources";
import StoryClip from "../VituralightStory/Clip";
import {HeroPreview, SlideViewer, type Viewer} from "./Presentation";
import {compose,data,field,isNative,items,number,parseDeck,plain,rich,url,type Deck,type Fields,type SliceLike,type Unit} from "./model";
import editorial from "../CaseStudy/style.module.scss";
import progression from "../VituralightStory/style.module.scss";
import Gallery from "./Gallery";
import {assetRatio,mediaRatio,naturalPairColumns} from "./mediaLayout";
import style from "./style.module.scss";
import { observeRevealOnApproach } from "./revealOnApproach";

type Tone="sidebar"|"progression";
type OpenDeck=(deck:Deck,viewer:Viewer)=>void;
type Context={tone:Tone;decks:Deck[];open:OpenDeck;blocked:boolean};
function Rich({value,className}:{value:unknown;className?:string}){
  const v=rich(value);
  return v.length?<div className={className}><PrismicRichText field={v}/></div>:typeof value==="string"&&value.trim()?<div className={className}><p>{value}</p></div>:null;
}
function TextHeading({value,className,tag:Tag="h2",id}:{value:unknown;className?:string;tag?:"h2"|"h3"|"h4";id?:string}){
  const text=plain(value);
  return text?<Tag id={id} className={className}>{text.split("\n").map((line,i)=><span key={i}>{i>0&&<><br/>{" "}</>}{line}</span>)}</Tag>:null;
}
function Action({p,className}:{p:Fields;className:string}){
  const to=url(p.destination), label=field(p,"link_label");
  if(!to||!label)return null;
  return to.startsWith("/")||to.startsWith("#")?<Link className={className} href={to}>{label}</Link>:<a className={className} href={to} target="_blank" rel="noopener noreferrer">{label}</a>;
}
function Overview({p,id}:{p:Fields;id?:string}){
  if(p.layout==="Sidebar")return <section id={id} className={editorial.chapter}><TextHeading value={p.heading}/><div>
    <Rich value={p.lead} className={style.sidebarLead}/><Rich value={p.body} className={editorial.body}/>
    {field(p,"metric")&& (field(p,"metric_anchor")?<a className={editorial.stat} href={"#"+field(p,"metric_anchor").replace(/^#/,"")}><strong>{field(p,"metric")}</strong><span>{field(p,"metric_label")} ↓</span></a>:<div className={editorial.stat}><strong>{field(p,"metric")}</strong><span>{field(p,"metric_label")}</span></div>)}
  </div></section>;
  return <section id={id} className={progression.inner+" "+progression.overview}>
    {field(p,"eyebrow")&&<p className={progression.eyebrow}>{field(p,"eyebrow")}</p>}
    <TextHeading value={p.heading}/><Rich value={p.lead} className={progression.lede}/><Rich value={p.body} className={progression.origin}/>
    {field(p,"metric")&&<div className={editorial.stat}><strong>{field(p,"metric")}</strong><span>{field(p,"metric_label")}</span></div>}
  </section>;
}
function locateMedia(r:Fields,decks:Deck[]){
  const key=field(r,"slide_key");let deck:Deck|undefined;
  if(key){const matching=decks.filter(d=>(!field(r,"deck_key")||d.key===field(r,"deck_key"))&&d.slides.some(s=>s.id===key));if(matching.length===1)deck=matching[0];}
  const slide=deck?.slides.find(s=>s.id===key);
  return {key,deck,slide,src:url(r.media)||slide?.url||"",poster:url(r.poster),caption:field(r,"caption")||"",alt:field(r,"alt")||slide?.alt||field(r,"caption")||"Project media"};
}
function MediaVisual({r,ctx,focus=false,focusKeys,showCaption=true}:{r:Fields;ctx:Context;focus?:boolean;focusKeys?:string[];showCaption?:boolean}){
  const m=locateMedia(r,ctx.decks);
  if(!m.src)return null;
  const crop=number(r.crop_width), aspect=number(r.crop_aspect);
  const isVideo=/\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(m.src);
  const fit=r.fit==="Contain"||(!r.fit&&focus)?"contain":"cover";
  const aspectValue=field(r,"aspect_ratio");const ratio=mediaRatio(aspectValue,r.custom_ratio);const original=aspectValue==="Original";const intrinsic=original?assetRatio(r.media)||assetRatio(r.poster):undefined;const frameStyle=ratio?{aspectRatio:ratio,height:"auto"}:intrinsic?{aspectRatio:String(intrinsic),height:"auto"}:undefined;
  const image=<WorkImage original={Boolean(crop)||Boolean(m.slide&&!url(r.media))} src={m.src} alt={m.alt}
    sizes="(min-width: 1864px) 1696px, 91vw" {...assetDimensions(r.media)} style={{objectFit:fit}}/>;
  let visual:ReactNode;
  if(isVideo)visual=<StoryClip src={m.src} poster={m.poster||undefined} label={m.alt}/>;
  else if(crop&&crop>=100&&aspect&&aspect>0)visual=<div className={editorial.crop} style={{aspectRatio:aspect,"--crop-width":crop+"%","--crop-left":(number(r.crop_x)||0)+"%","--crop-top":(number(r.crop_y)||0)+"%"} as CSSProperties}>{image}</div>;
  else if(focus&&m.deck&&m.slide)visual=<button className={editorial.evidence} type="button" aria-label={"Enlarge "+m.slide.title} onClick={()=>ctx.open(m.deck!,{kind:"focus",ids:(focusKeys||[m.key]).filter(id=>m.deck!.slides.some(s=>s.id===id)),initial:m.key})}>{image}<span aria-hidden="true">↗</span></button>;
  else visual=image;
  if(ctx.tone==="progression")return <figure className={progression.figure}><div className={progression.frame+(original?" "+(intrinsic?style.originalSized:style.originalFrame):"")+(fit==="contain"?" "+style.fitContain:"")} style={frameStyle}>{visual}</div>{showCaption&&m.caption&&<figcaption>{m.caption}</figcaption>}</figure>;
  if(!crop&&!focus&&(frameStyle||isVideo||original))visual=<div className={style.mediaFrame+(original?" "+(intrinsic?style.originalSized:style.originalFrame):"")+(fit==="contain"?" "+style.fitContain:"")} style={frameStyle}>{visual}</div>;
  if(showCaption&&m.caption)return <figure className={style.mediaFigure}>{visual}<figcaption>{m.caption}</figcaption></figure>;
  return visual;
}
function Rows({rows,layout}:{rows:Fields[];layout:string}){
  if(!rows.length)return null;
  if(layout==="Quotes")return <div className={editorial.quotes}>{rows.map((r,i)=><div key={i}>
    {field(r,"label")&&<small>{field(r,"label")}</small>}{field(r,"title")&&<strong>{field(r,"title")}</strong>}
    {field(r,"quote")&&<p className={editorial.slogan}>“{field(r,"quote")}”</p>}
    <Rich value={r.description}/>{field(r,"translation")&&<p className={editorial.translation}>“{field(r,"translation")}”</p>}
  </div>)}</div>;
  if(layout==="Hooks")return <ol className={editorial.hooks}>{rows.map((r,i)=><li key={i}>{(field(r,"label")||field(r,"title"))&&<small>{field(r,"label")||field(r,"title")}</small>}<Rich value={r.description}/></li>)}</ol>;
  if(layout==="Sequence")return <ol className={editorial.timeline}>{rows.map((r,i)=><li key={i}><span>{String(i+1).padStart(2,"0")}</span><div><TextHeading tag="h4" value={r.title}/><Rich value={r.description}/></div></li>)}</ol>;
  return <div className={editorial.cols+(rows.length===2?" "+editorial.two:"")}>{rows.map((r,i)=><div key={i}>
    {field(r,"label")&&<small>{field(r,"label")}</small>}<TextHeading tag="h4" value={r.title}/><Rich value={r.description}/>
  </div>)}</div>;
}
function Spacing({p,children}:{p:Fields;children:ReactNode}){
  return p.spacing==="Subsection"?<div className={editorial.subsection}>{children}</div>:p.spacing==="Large"?<div className={style.largeGap}>{children}</div>:<>{children}</>;
}
function ExpandableGallery({heading,children}:{heading:string;children:ReactNode}){
  const ref=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    if(ref.current)return observeRevealOnApproach(ref.current);
  },[]);
  return <details ref={ref} className={editorial.reveal}><summary>{heading||"View details"}<span aria-hidden="true"/></summary>{children}</details>;
}
function MediaBlock({p,ctx,embedded=false}:{p:Fields;ctx:Context;embedded?:boolean}){
  const rows=items(p.media).filter(r=>locateMedia(r,ctx.decks).src), layout=field(p,"layout")||"Full width";
  const heading=field(p,"heading"), eyebrow=field(p,"eyebrow");
  if(layout==="Hero"){
    const first=rows[0];if(!first)return null;
    const {src,poster,alt}=locateMedia(first,ctx.decks);
    const video=/\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(src);
    return <HeroPreview video={video?src:undefined} poster={video?poster||undefined:poster||src} blocked={ctx.blocked} label={alt}/>;
  }
  const hasCopy=!!(heading||eyebrow||plain(p.body)||plain(p.after)||items(p.rows).length||(url(p.destination)&&field(p,"link_label")));
  if(!rows.length&&!hasCopy)return null;
  const frames=(focus=false,showCaption=true)=>rows.map((r,i)=><MediaVisual key={i} r={r} ctx={ctx} focus={focus} focusKeys={rows.map(x=>field(x,"slide_key")).filter(Boolean)} showCaption={showCaption}/>);
  const copy=<>{eyebrow&&<p className={progression.eyebrow}>{eyebrow}</p>}{heading&&<h3>{heading}</h3>}<Rich value={p.body} className={ctx.tone==="progression"?progression.body:undefined}/><Rows rows={items(p.rows)} layout={field(p,"rows_style")}/><Rich value={p.after} className={ctx.tone==="progression"?progression.body:undefined}/><Action p={p} className={progression.textLink}/></>;
  if(layout==="Expandable gallery")return <ExpandableGallery heading={heading}><Rich value={p.body}/><div className={rows.length>1?editorial.referenceGrid:style.singleEvidence}>{frames(true)}</div></ExpandableGallery>;
  if(layout==="Evidence")return <figure className={style.evidenceFigure}>{frames(true,false)}{(heading||plain(p.body))&&<figcaption>{heading&&<h4>{heading}</h4>}<Rich value={p.body}/></figcaption>}</figure>;
  if((layout==="Media left"||layout==="Media right")&&hasCopy&&rows.length){
    const media=<div className={ctx.tone==="progression"?style.progressionMediaSide:style.mediaSide}>{frames(false,ctx.tone==="sidebar")}</div>;
    return <Spacing p={p}>{ctx.tone==="sidebar"&&p.spacing==="Subsection"&&heading&&<h3>{heading}</h3>}
      <div className={(ctx.tone==="sidebar"?editorial.split:progression.first)+(layout==="Media right"?" "+style.reverse:"")}>
        {media}<div>{ctx.tone==="sidebar"&&p.spacing==="Subsection"&&heading? <><Rich value={p.body}/><Rows rows={items(p.rows)} layout={field(p,"rows_style")}/><Rich value={p.after}/><Action p={p} className={progression.textLink}/></>:copy}</div>
      </div></Spacing>;
  }
  if(layout==="Equal pair"||layout==="Wide left"){
    // Natural-aspect pairs are aligned without cropping: widths vary to preserve
    // both original images at a common height. Unknown dimensions use an equal
    // 16:9 contain frame instead. Existing Auto/preset pairs remain unchanged.
    const natural=layout==="Equal pair"&&rows.length===2&&rows.every(r=>r.aspect_ratio==="Original"&&r.fit==="Contain");
    const columns=natural?naturalPairColumns(rows.map(r=>assetRatio(r.media)||assetRatio(r.poster))):undefined;
    const c=natural?(columns?style.naturalPair:style.naturalPairFallback):ctx.tone==="progression"?(layout==="Wide left"?progression.hardware:progression.applications):style.equalPair;
    const pair=natural&&!columns?rows.map((r,i)=><MediaVisual key={i} r={{...r,aspect_ratio:"16:9"}} ctx={ctx}/>):frames();
    return <Spacing p={p}>{heading&&<h3>{heading}</h3>}<Rich value={p.body}/><div className={c} style={columns?{"--natural-columns":columns} as CSSProperties:undefined}>{pair}</div><Rows rows={items(p.rows)} layout={field(p,"rows_style")}/><Rich value={p.after}/><Action p={p} className={progression.textLink}/></Spacing>;
  }
  return <Spacing p={p}>{heading&&<h3>{heading}</h3>}<Rich value={p.body}/><div className={style.fullMedia}>{frames()}</div><Rows rows={items(p.rows)} layout={field(p,"rows_style")}/><Rich value={p.after}/><Action p={p} className={progression.textLink}/></Spacing>;
}
function Insight({p}:{p:Fields}){
  if(p.layout==="Metric")return <div className={editorial.response}><div><strong>{field(p,"metric")}</strong><p>{field(p,"metric_label")}</p></div><Rich value={p.intro}/></div>;
  return <Spacing p={p}>{field(p,"heading")&&<h3>{field(p,"heading")}</h3>}<Rich value={p.intro}/>{p.layout!=="Text"&&<Rows rows={items(p.rows)} layout={field(p,"layout")}/>}
    {field(p,"after_heading")&&<h4>{field(p,"after_heading")}</h4>}<Rich value={p.after}/></Spacing>;
}
function Block({s,ctx}:{s:SliceLike;ctx:Context}){
  const p=data(s);
  const usesSidebar=s.variation==="editorialInsight"||["Evidence","Expandable gallery"].includes(field(p,"layout"));
  const node=s.variation==="mediaGallery"?<Gallery p={p} blocked={ctx.blocked}/>:s.variation==="editorialMedia"?<MediaBlock p={p} ctx={usesSidebar?{...ctx,tone:"sidebar"}:ctx}/>:<Insight p={p}/>;
  return usesSidebar&&ctx.tone==="progression"?<div className={editorial.caseStudy+" "+style.block}>{node}</div>:node;
}
function Chapter({unit,ctx}:{unit:Unit;ctx:Context}){
  const p=data(unit.slice), layout=field(p,"layout")||"Stacked", id=unit.id;
  const label=field(p,"eyebrow"), blocks=unit.blocks, noRule=p.divider===false?style.noRule:"";
  const body=<><Rich value={p.lead} className={layout==="Sidebar"?style.sidebarLead:progression.body}/><Rich value={p.body} className={layout==="Sidebar"?undefined:progression.body}/></>;
  const content=blocks.map((s,i)=><Block key={s.id||i} s={s} ctx={{...ctx,tone:layout==="Sidebar"?"sidebar":"progression"}}/>);
  if(layout==="Sidebar"&&plain(p.heading))return <section id={id} className={editorial.chapter+" "+noRule}><TextHeading value={p.heading}/><div>{body}{content}</div></section>;
  const eyebrow=label&&<p className={progression.eyebrow}>{label}</p>, heading=<TextHeading value={p.heading}/>;
  const mediaOnly=layout==="Stacked"&&!plain(p.lead)&&!plain(p.body)&&blocks.length>0&&blocks.every(b=>["editorialMedia","mediaGallery"].includes(b.variation||""));
  if(mediaOnly)return <section id={id} className={progression.inner+" "+progression.chapter+" "+style.mediaChapter+" "+noRule}>
    {(label||plain(p.heading))&&<header className={style.mediaChapterHeader}>{eyebrow}{heading}</header>}
    <div className={style.mediaChapterBlocks}>{content.map((node,i)=><div className={style.mediaChapterBlock} key={blocks[i].id||i}>{node}</div>)}</div>
  </section>;
  if(layout==="Media right"&&(label||plain(p.heading)||plain(p.lead)||plain(p.body))&&blocks[0]?.variation==="editorialMedia")return <section id={id} className={progression.inner+" "+progression.chapter+" "+noRule}>
    <div className={progression.need}><div>{eyebrow}{heading}{body}</div><MediaBlock p={data(blocks[0])} embedded ctx={{...ctx,tone:"progression"}}/></div>{content.slice(1)}</section>;
  return <section id={id} className={progression.inner+" "+progression.chapter+" "+noRule+(layout==="Stacked"?" "+progression.more:"")}>{eyebrow}
    {layout==="Split heading"&&plain(p.heading)&&(plain(p.lead)||plain(p.body))?<div className={progression.headingRow}>{heading}<div>{body}</div></div>:<>{heading}{body}</>}{content}
  </section>;
}
function Cta({p,id}:{p:Fields;id?:string}){
  return <section id={id} className={progression.product+(p.contrast===false?" "+style.noContrast:"")}><div className={progression.inner+" "+progression.productInner}><div>{field(p,"eyebrow")&&<p className={progression.eyebrow}>{field(p,"eyebrow")}</p>}<TextHeading value={p.heading}/></div><div><Rich value={p.body} className={progression.body}/><Action p={p} className={progression.cta}/></div></div></section>;
}
function PresentationTrigger({deck,open}:{deck:Deck;open:OpenDeck}){
  if(!deck.slides.length)return null;
  const ids=deck.selected.length?deck.selected:deck.slides.map(s=>s.id);
  return <div className={editorial.archive}><button type="button" onClick={()=>open(deck,{kind:"deck",ids,initial:ids[0]})}>{deck.heading}<small>{deck.caption||ids.length+" selected slides · full presentation available"}</small><span>↗</span></button></div>;
}

export default function EditorialStory({slices,regular={}}:{slices:readonly SliceLike[];regular?:Record<string,ReactNode>}){
  const units=useMemo(()=>compose(slices),[slices]);
  const decks=useMemo(()=>slices.flatMap((s,i)=>isNative(s)&&s.variation==="slidePresentation"?[parseDeck(s,i)]:[]),[slices]);
  const nav=units.filter(u=>u.id&&field(data(u.slice),"nav_label"));
  const [active,setActive]=useState(nav[0]?.id||""),[viewer,setViewer]=useState<{deck:Deck;viewer:Viewer}|null>(null),[activeMedia,setActiveMedia]=useState<Set<number>>(()=>new Set());
  const blocked=activeMedia.size>0;
  const updateMedia=(index:number,active:boolean)=>setActiveMedia(previous=>{
    if(previous.has(index)===active)return previous;
    const next=new Set(previous);if(active)next.add(index);else next.delete(index);return next;
  });
  const firstNav=nav[0]?.index;
  const runs:{editorial:boolean;tone:Tone;units:Unit[]}[]=[];
  for(const unit of units){
    const s=unit.slice,p=data(s),previous=runs[runs.length-1];
    const inStory=isNative(s)||(s.slice_type==="project_slice"&&(s.variation==="fullProjectVideo"||(s.variation==="detail"&&field(p,"big_title")==="Credits"))&&previous?.editorial===true);
    let tone:Tone=previous?.editorial?previous.tone:"progression";
    if(isNative(s)){
      if(s.variation==="editorialOverview"||s.variation==="editorialChapter")tone=p.layout==="Sidebar"?"sidebar":"progression";
      else if(s.variation==="editorialCta")tone="progression";
      else if(s.variation==="slidePresentation"||s.variation==="editorialInsight"||["Evidence","Expandable gallery","Hero"].includes(field(p,"layout")))tone="sidebar";
    }
    if(previous?.editorial===inStory&&(!inStory||previous.tone===tone))previous.units.push(unit);else runs.push({editorial:inStory,tone,units:[unit]});
  }
  const open:OpenDeck=(deck,viewer)=>setViewer({deck,viewer});
  const navKey=nav.map(u=>u.id).join("|");
  useEffect(()=>{
    const ids=navKey.split("|").filter(Boolean);if(!ids.length)return;
    const sync=()=>{let id=ids[0];for(const x of ids)if((document.getElementById(x)?.getBoundingClientRect().top??Infinity)<innerHeight*.35)id=x;setActive(id);};
    window.addEventListener("scroll",sync,{passive:true});sync();return()=>window.removeEventListener("scroll",sync);
  },[navKey]);
  const render=(u:Unit,ctx:Context)=>{
    const s=u.slice,p=data(s);
    if(isNative(s)){
      switch(s.variation){
        case "editorialOverview":return <Overview p={p} id={u.id}/>;
        case "editorialChapter":return <Chapter unit={u} ctx={ctx}/>;
        case "editorialMedia":return p.layout==="Hero"?<MediaBlock p={p} ctx={ctx}/>:<section className={style.standalone}><MediaBlock p={p} ctx={ctx}/></section>;
        case "mediaGallery":return <section className={style.standalone}><Gallery p={p} blocked={ctx.blocked}/></section>;
        case "editorialInsight":return <section className={style.standalone}><Insight p={p}/></section>;
        case "editorialCta":return <Cta p={p} id={u.id}/>;
        case "slidePresentation":return <PresentationTrigger deck={parseDeck(s,u.index)} open={ctx.open}/>;
      }
    }
    if(s.slice_type==="project_slice"&&s.variation==="fullProjectVideo"){
      const m=videoConfig(p);const hero=units.find(x=>x.slice.variation==="editorialMedia"&&data(x.slice).layout==="Hero");const poster=hero?url(items(data(hero.slice).media)[0]?.poster):undefined;return videoSources(m.videoUrl,m.threadsUrl).length?<section className={editorial.chapter} id={u.index===units.find(x=>x.slice.variation==="fullProjectVideo")?.index?"watch-project":`watch-project-${u.index}`}><h2>{m.heading}</h2><FullProjectVideo {...m} poster={m.poster||poster} title={m.heading} onActiveChange={active=>updateMedia(u.index,active)}/></section>:null;
    }
    return regular[s.id||String(u.index)]??null;
  };
  return <article className={style.zone} aria-label="Project case study">
    {runs.map((run,i)=>{
      const tone=run.tone;
      const ctx:Context={tone,decks,open,blocked};
      return <div key={i} className={run.editorial?(tone==="sidebar"?editorial.caseStudy:progression.story)+" "+style.run:style.regularRun}>{run.units.map(u=><div className={style.unit} key={u.slice.id||u.index}>
      {firstNav===u.index&&nav.length>1&&<nav className={editorial.nav} aria-label="Case study chapters"><div>{nav.map(n=><a href={"#"+n.id} key={n.id} aria-current={active===n.id?"location":undefined}>{field(data(n.slice),"nav_label")}</a>)}</div></nav>}
      {run.editorial?render(u,ctx):regular[u.slice.id||String(u.index)]??null}
    </div>)}</div>;
    })}
    {viewer&&<div className={editorial.caseStudy+" "+style.dialogWrap}><SlideViewer slides={viewer.deck.slides} viewer={viewer.viewer} title={viewer.deck.title} close={()=>setViewer(null)}/></div>}
  </article>;
}
