"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import css from "./style.module.scss";

type Step = {
  image?: { url?: string | null; alt?: string | null };
  title?: string | null;
  description?: string | null;
  highlight?: string | null;
};
export type BreakdownData = {
  label?: string | null;
  heading?: string | null;
  accent?: string | null;
  steps?: Step[];
  quote?: string | null;
  credit?: string | null;
};

function Copy({ step }: { step: Step }) {
  return <div className={css.copy}>
    {step.description?.split("\n").map((line, i) => <p key={i}>{line}</p>)}
    {step.highlight && <strong>{step.highlight}</strong>}
  </div>;
}

export default function Breakdown({ data }: { data: BreakdownData }) {
  const steps = data.steps?.filter(step => step.image?.url) ?? [];
  const count = steps.length;
  const [selected, select] = useState(count - 1);
  const start = useRef<[number, number] | null>(null);
  const id = useId();
  if (!count) return null;
  const index = selected >= 0 && selected < count ? selected : count - 1;
  const current = steps[index];
  const move = (delta: number) => select((index + delta + count) % count);

  return <section className={css.root} aria-label={data.label || "Breakdown"}
    onKeyDown={e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
    <header>{data.label}<h2>{data.heading} <strong>{data.accent}</strong></h2></header>
    <div className={css.grid}>
      <div>
        <div className={css.frame}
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
          <Image unoptimized fill src={current.image!.url!} alt={current.image?.alt || current.title || ""}/>
        </div>
        {count > 1 && <div className={css.strip}>
          {steps.map((step,i) => <button type="button" key={i} aria-label={step.title || String(i+1)}
            aria-pressed={i === index} onClick={() => select(i)}>
            <Image unoptimized fill src={step.image!.url!} alt=""/>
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
      {count > 1 && <nav aria-label="Breakdown steps">
        <button type="button" onClick={() => move(-1)}>Back</button>
        <span aria-live="polite">{index+1} / {count}</span>
        <button type="button" onClick={() => move(1)}>Next</button>
      </nav>}
      <div className={css.mobile} aria-live="polite">
        <h3>{current.title}</h3><Copy step={current}/>
      </div>
    </div>
    {data.quote && <aside>
      <h3>In the director’s words</h3>
      <div>{data.quote.split("\n").map((q,i) => <blockquote key={i}>“{q}”</blockquote>)}
      <cite>{data.credit}</cite></div>
    </aside>}
  </section>;
}
