import { asText, type RichTextField } from "@prismicio/client";

export const nativeVariations = ["editorialOverview", "editorialChapter", "editorialMedia", "mediaGallery", "editorialInsight", "editorialCta", "slidePresentation"] as const;
export type NativeVariation = typeof nativeVariations[number];
export type SliceLike = {id?:string; slice_type?:string; variation?:string; primary:unknown};
export const isNative = (s:SliceLike) => (!s.slice_type || s.slice_type==="project_slice") && nativeVariations.includes(s.variation as NativeVariation);
export const isBlock = (s:SliceLike) => isNative(s) && (s.variation==="editorialMedia" || s.variation==="mediaGallery" || s.variation==="editorialInsight") && data(s).layout!=="Hero";
export type Fields = Record<string,unknown>;
export const data = (s:SliceLike):Fields => (s.primary || {}) as Fields;
export const str = (v:unknown) => typeof v==="string" ? v.trim() : "";
export const field = (p:Fields,key:string) => str(p[key]);
export const rich = (v:unknown):RichTextField => Array.isArray(v) ? v as RichTextField : [];
export const plain = (v:unknown) => typeof v==="string" ? v : asText(rich(v),"\n").trim();
export const items = (v:unknown):Fields[] => Array.isArray(v) ? v.filter(x=>x&&typeof x==="object") : [];
export const url = (v:unknown):string => {
  if (v && typeof v==="object" && "url" in v && typeof v.url==="string") return url(v.url);
  if (typeof v!=="string") return "";
  if (/^\/(?!\/)/.test(v) || /^#[\w-]+$/.test(v)) return v;
  try {const u=new URL(v);return u.protocol==="https:" || u.protocol==="mailto:" ? u.href : "";}catch{return "";}
};
export const number = (v:unknown) => typeof v==="number" && Number.isFinite(v) ? v : undefined;
export const anchor = (v:unknown) => str(v).replace(/^#/,"").toLowerCase().replace(/[^a-z0-9_-]+/g,"-").replace(/^-+|-+$/g,"");

export type Deck = {key:string;title:string; heading:string; caption:string; slides: Array<{id:string;title:string;chapter:string;url:string;alt:string}>; selected:string[]; id:string};
export function parseDeck(s:SliceLike,index:number):Deck {
  const p=data(s), slides:Deck["slides"]=[],selected:string[]=[];
  const seen=new Set<string>();
  items(p.slides).forEach((r,i)=>{
    const src=url(r.image);if(!src)return;
    const raw=field(r,"key")||String(i+1);
    let id=raw, n=1;while(seen.has(id))id=raw+"-"+(++n);seen.add(id);
    const title=field(r,"title")||"Slide "+(i+1);
    const alt=r.image&&typeof r.image==="object"&&"alt" in r.image ? str(r.image.alt) : "";
    slides.push({id,title,url:src,chapter:field(r,"chapter")||"Presentation",alt:alt||title});
    if(r.selected!==false)selected.push(id);
  });
  return {id:s.id||"deck-"+index,key:field(p,"presentation_key"),title:field(p,"title")||"Presentation",heading:field(p,"heading")||"View original case study",caption:field(p,"selected_label"),slides,selected};
}
export type Unit={slice:SliceLike;index:number;blocks:SliceLike[];id?:string};
export function compose(slices:readonly SliceLike[]):Unit[] {
  const result:Unit[]=[],seen=new Set<string>();
  slices.forEach((slice,index)=>{
    const previous=result[result.length-1];
    if(isBlock(slice)&&previous?.slice.variation==="editorialChapter"&&isNative(previous.slice)){previous.blocks.push(slice);return;}
    let id:string|undefined;
    if(isNative(slice)&&(slice.variation==="editorialChapter"||(["editorialOverview","editorialCta"].includes(slice.variation||"")&&anchor(data(slice).anchor)))){
      const raw=anchor(data(slice).anchor)||anchor(plain(data(slice).heading))||"chapter-"+(index+1);
      id=raw;let n=1;while(seen.has(id))id=raw+"-"+(++n);seen.add(id);
    }
    result.push({slice,index,blocks:[],id});
  });
  return result;
}
