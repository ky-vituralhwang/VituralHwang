"use client";

import WorkImage from "../WorkImage";
import { useEffect, useRef, useState } from "react";
import type { Content } from "@prismicio/client";
import css from "./style.module.scss";

type Data = Content.ProjectSliceSliceVisualReferences["primary"];

export default function VisualReferences({ data }: { data: Data }) {
  const rows = (data.references ?? []).filter(row => row.image?.url).slice(0, 9);
  const [active, setActive] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const open = active !== null && active < rows.length;
  useEffect(() => {
    const el = dialog.current;
    if (open && el && !el.open) el.showModal();
    if (!open && el?.open) el.close();
  }, [open]);
  function close() {
    setActive(null);
    trigger.current?.focus();
  }
  function move(delta: number) {
    setActive(i => i === null ? null : (i + delta + rows.length) % rows.length);
  }
  if (!rows.length) return null;
  const columns = rows.length === 1 ? 1 : data.columns === "2" ? 2 : 3;
  const current = active !== null ? rows[active] : undefined;
  return <section className={css.root} aria-label="Visual References" data-slice-type="project_slice" data-slice-variation="visualReferences">
    <h3>Visual References</h3>
    <div className={css.grid} data-columns={columns}>
      {rows.map((row, i) => <figure key={i}>
        <button type="button" className={css.imageButton} aria-label={`Enlarge ${row.title || row.image.alt || `reference ${i+1}`}`}
          onClick={e => { trigger.current = e.currentTarget; setActive(i); }}>
          <WorkImage src={row.image.url!} width={row.image.dimensions?.width} height={row.image.dimensions?.height} coverRatio={16/9}
            sizes={`(max-width: 740px) 91vw, (min-width: 1864px) ${Math.ceil(1696/columns)}px, ${Math.ceil(91/columns)}vw`}
            alt={row.image.alt || row.title || ""} />
        </button>
        <figcaption><span className={css.number}>{String(i + 1).padStart(2, "0")}</span><div>
          {row.title && <strong>{row.title}</strong>}{row.caption && <p>{row.caption}</p>}
        </div></figcaption>
      </figure>)}
    </div>
    <dialog ref={dialog} className={css.dialog} aria-label="Visual reference viewer"
      onClose={close} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }}
      onKeyDown={e => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); move(e.key === "ArrowLeft" ? -1 : 1); }
      }}>
      {current && <div className={css.viewer}>
        <button type="button" className={css.close} onClick={close} aria-label="Close viewer">×</button>
        <WorkImage original eager sizes="100vw" src={current.image.url!} width={current.image.dimensions?.width || 1200} height={current.image.dimensions?.height || 675} alt={current.image.alt || current.title || ""} />
        <div className={css.controls}>
          <button type="button" onClick={() => move(-1)} disabled={rows.length < 2} aria-label="Previous reference">←</button>
          <div aria-live="polite">{String(active! + 1).padStart(2, "0")} / {String(rows.length).padStart(2, "0")}{current.title && <> · {current.title}</>}{current.caption && <p>{current.caption}</p>}</div>
          <button type="button" onClick={() => move(1)} disabled={rows.length < 2} aria-label="Next reference">→</button>
        </div>
      </div>}
    </dialog>
  </section>;
}
