"use client";

import { useId, useRef, useState } from "react";
import WorkImage, {useThumbnails,useSlidePrefetch} from "../WorkImage";
import css from "./style.module.scss";

type Step = {
  chapterIndex?: number;
  chapter?: string | null;
  video?: { link_type: string; url?: string | null };
  image?: { url?: string | null; alt?: string | null; dimensions?: {width: number; height?: number} | null };
  title?: string | null;
  description?: string | null;
  highlight?: string | null;
};
export type BreakdownData = {
  intro?: string | null;
  label?: string | null;
  heading?: string | null;
  accent?: string | null;
  steps?: Step[];
};

function Copy({ step }: { step: Step }) {
  return <div className={css.copy}>
    {step.description?.split("\n").map((line, i) => <p key={i}>{line}</p>)}
    {step.highlight && <strong>{step.highlight}</strong>}
  </div>;
}

export default function Breakdown({ data, anchor }: { data: BreakdownData; anchor?: string }) {
  const chapters = new Map<string,Step[]>();
  for (const step of data.steps ?? []) {
    if (!step.image?.url && !step.video?.url) continue;
    const name = step.chapter?.trim() || "Overview";
    const key = String(step.chapterIndex ?? name);
    if (!chapters.has(key)) {
      if (chapters.size >= 5) continue;
      chapters.set(key, []);
    }
    const slides = chapters.get(key)!;
    if (slides.length < 7) slides.push(step);
  }
  const names = Array.from(chapters.keys());
  const grouped = names.length > 1;
  const [chapter, setChapter] = useState(0);
  const active = chapter < names.length ? chapter : 0;
  const steps = chapters.get(names[active]) ?? [];
  const count = steps.length;
  const [selected, select] = useState(0);
  const start = useRef<[number, number] | null>(null);
  const id = useId();
  const {previews, remember} = useThumbnails();
  const index = selected >= 0 && selected < count ? selected : 0;
  const current = steps[index];
  const frame=useRef<HTMLDivElement>(null);
  const mainSizes="(max-width: 960px) 91vw, (min-width: 1864px) 1052px, 57vw";
  const next = index+1<count ? steps[index+1] : grouped ? chapters.get(names[(active+1)%names.length])?.[0] : undefined;
  const nextImage=next?.image?.url && !next.video?.url ? {src:next.image.url,sizes:mainSizes,containRatio:1.5,width:next.image.dimensions?.width,height:next.image.dimensions?.height}:undefined;
  const markReady=useSlidePrefetch(frame,current?.video?.url?undefined:current?.image?.url||undefined,nextImage);
  if (!count) return null;
  const thumbSizes = `(max-width: 960px) ${Math.ceil(91/count)}vw, (min-width: 1864px) ${Math.ceil(1052/count)}px, ${Math.ceil(57/count)}vw`;
  function move(delta: number) {
    const next = index + delta;
    if (next >= 0 && next < count) return select(next);
    const target = (active + delta + names.length) % names.length;
    setChapter(target);
    select(delta > 0 ? 0 : chapters.get(names[target])!.length - 1);
  }

  return <section id={anchor} className={css.root} aria-label={data.label || "Breakdown"}
    onKeyDown={e => {
      if (e.target instanceof HTMLVideoElement) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
    <header><div>{data.label}<h2>{data.heading} <strong>{data.accent}</strong></h2></div>
      {data.intro && <p>{data.intro}</p>}
    </header>
    {grouped && <div className={css.chapters} role="group" aria-label="Chapters">
      {names.map((name,i) => <button type="button" key={name} aria-pressed={active === i}
        onClick={() => {setChapter(i);select(0)}}>{chapters.get(name)![0].chapter || name}</button>)}
    </div>}
    <div className={css.grid}>
      <div>
        <div ref={frame} className={css.frame}
          onTouchStart={e => {
            const t = e.touches[0];
            start.current = e.touches.length === 1 ? [t.clientX, t.clientY] : null;
          }}
          onTouchEnd={e => {
            if (!start.current) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - start.current[0];
            const dy = t.clientY - start.current[1];
            start.current = null;
            if (Math.abs(dx) > Math.max(45, Math.abs(dy))) move(dx < 0 ? 1 : -1);
          }}>
          {current.video?.url ?
            <video key={current.video.url} src={current.video.url} controls muted loop playsInline
              poster={current.image?.url || undefined} aria-label={current.title || "Clip"}
              ref={node => {
                if (node && !node.dataset.ready && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                  node.dataset.ready = "true";
                  node.play().catch(() => {});
                }
              }}/> :
            <WorkImage fill eager={index!==0||active!==0} onReady={markReady} preview={previews[current.image!.url!]} sizes={mainSizes} containRatio={1.5}
              width={current.image?.dimensions?.width} height={current.image?.dimensions?.height} src={current.image!.url!} alt={current.image?.alt || current.title || ""}/>}
        </div>
        {count > 1 && <div className={css.strip}>
          {steps.map((step,i) => <button type="button" key={i} aria-label={step.title || String(i+1)}
            aria-pressed={i === index} onClick={() => select(i)}>
            {step.image?.url && <WorkImage thumbnail onThumbnail={remember} fill src={step.image.url} alt="" width={step.image.dimensions?.width}
              height={step.image.dimensions?.height} coverRatio={1.5} sizes={thumbSizes}
              fallbackLabel={String(i+1).padStart(2,"0")}/>}
            {step.video?.url && <span aria-hidden="true">▶</span>}
          </button>)}
        </div>}
      </div>
      <div className={css.list}>
        {steps.map((step,i) => <div key={i}>
          <button type="button" aria-controls={id+i} aria-expanded={i===index}
            aria-disabled={i===index} onClick={() => select(i)}>{step.title || i+1}</button>
          <div hidden={index!==i} id={id+i}><Copy step={step}/></div>
        </div>)}
      </div>
      {(grouped || count > 1) && <nav aria-label="Breakdown steps">
        <button type="button" onClick={() => move(-1)}>Back</button>
        <span aria-live="polite">{index+1} / {count}</span>
        <button type="button" onClick={() => move(1)}>Next</button>
      </nav>}
      <div className={css.mobile} aria-live="polite">
        <h3>{current.title}</h3><Copy step={current}/>
      </div>
    </div>
  </section>;
}
