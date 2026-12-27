"use client";
import { useState, useId } from "react";
import { PrismicRichText } from "@prismicio/react";
import type { RichTextField } from "@prismicio/client";
import s from "./style.module.scss";

type Props<T> = { slice: { primary: T } };
type Text = string | null;
type Copy = { heading: Text; lead: RichTextField; description: RichTextField };
type Rows = {
  heading: Text;
  rows: { title: Text; description: RichTextField }[];
};
type Diagram = Record<
  | "left"
  | "right"
  | "bottom"
  | "upper_overlap"
  | "left_overlap"
  | "right_overlap"
  | "center",
  Text
>;

export function Hero({
  slice: { primary: p },
}: Props<{
  byline: Text;
  title: Text;
  title_second: Text;
  focus_label: Text;
  focus: { area: Text }[];
}>) {
  return (
    <section className={s.hero}>
      <div>
        {p.byline && <p>{p.byline}</p>}
        <h1>
          {p.title}
          {p.title_second && <span>{p.title_second}</span>}
        </h1>
      </div>
      {(p.focus_label || p.focus?.length > 0) && (
        <aside>
          <small>{p.focus_label}</small>
          <ul>
            {p.focus?.map(({ area }, i) => (
              <li key={i}>{area}</li>
            ))}
          </ul>
        </aside>
      )}
    </section>
  );
}

function Venn({ data }: { data: Diagram }) {
  const labels = [
    data.left,
    data.right,
    data.bottom,
    data.upper_overlap,
    data.left_overlap,
    data.right_overlap,
    data.center,
  ];
  if (!labels.some(Boolean)) return null;
  const long = labels.some(
    (l, i) =>
      l &&
      (l.length > (i === 6 ? 29 : 25) ||
        l.split(/\s+/).some((w) => w.length > (i === 6 ? 18 : 13))),
  );
  return (
    <div className={s.venn}>
      <div className={s.circles} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <ul className={long ? s.legend : s.labels}>
        {labels.map((value, i) => (
          <li key={i}>{value}</li>
        ))}
      </ul>
    </div>
  );
}

function Toggle({
  label,
  heading,
  open,
  toggle,
  controls,
}: {
  label: string;
  heading?: Text;
  open: boolean;
  toggle: () => void;
  controls: string;
}) {
  return (
    <button
      type="button"
      className={s.toggle}
      aria-controls={controls}
      aria-expanded={open}
      onClick={toggle}
    >
      {heading && <span>{heading}</span>}
      <span>{open ? (heading ? "Collapse all" : "Collapse") : label}</span>
      <span aria-hidden="true">{open ? "−" : "+"}</span>
    </button>
  );
}
function Chapter({ data, diagram }: { data: Copy; diagram?: Diagram }) {
  const [open, set] = useState(false),
    id = useId();
  return (
    <section className={s.chapter}>
      <h2>{data.heading}</h2>
      <div className={diagram ? s.identity : undefined}>
        <div className={s.lead}>
          <PrismicRichText field={data.lead} />
        </div>
        {diagram && <Venn data={diagram} />}
      </div>
      {!!data.description?.length && (
        <>
          <Toggle
            label={diagram ? "Reveal my approach" : "Reveal my journey"}
            open={open}
            toggle={() => set(!open)}
            controls={id}
          />
          <div id={id} className={s.expand} inert={!open}>
            <div>
              <div className={s.body}>
                <PrismicRichText field={data.description} />
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
export function Identity({ slice: { primary: p } }: Props<Copy & Diagram>) {
  return <Chapter data={p} diagram={p} />;
}
export function Direction({ slice: { primary: p } }: Props<Copy>) {
  return <Chapter data={p} />;
}
export function Capabilities({
  slice: { primary: p },
}: Props<
  Rows & {
    subheading: Text;
    featured_title: Text;
    featured_description: RichTextField;
  }
>) {
  return (
    <section className={s.capabilities}>
      <h2>{p.heading}</h2>
      <div>
        {p.subheading && <small>{p.subheading}</small>}
        {(p.featured_title || p.featured_description?.length > 0) && (
          <div className={s.featured}>
            <h3>{p.featured_title}</h3>
            <PrismicRichText field={p.featured_description} />
          </div>
        )}
        <div className={s.grid}>
          {p.rows?.map((r, i) => (
            <div key={i}>
              <h3>{r.title}</h3>
              <PrismicRichText field={r.description} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Qualifications({ slice: { primary: p } }: Props<Rows>) {
  const [open, set] = useState(false),
    id = useId();
  if (!p.rows?.length) return null;
  return (
    <section className={s.qualifications}>
      <div>
        <h2>
          <Toggle
            label={"Reveal all " + p.rows.length}
            heading={p.heading || "Key Qualifications"}
            open={open}
            toggle={() => set(!open)}
            controls={id}
          />
        </h2>
        <div id={id}>
          {p.rows.map((r, i) => (
            <div className={s.row} key={i}>
              <h3>{r.title}</h3>
              <div className={s.expand} inert={!open}>
                <div>
                  <PrismicRichText field={r.description} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Media({
  slice: { primary: p },
}: Props<{ heading: Text; media: { medium: Text }[] }>) {
  const list = p.media?.map((m) => m.medium).filter(Boolean) ?? [];
  return (
    <section className={s.media}>
      <h2>{p.heading}</h2>
      <div>
        {list.map((_, i) =>
          i % 3 === 0 ? (
            <div key={i}>
              {list.slice(i, i + 3).map((v, j) => (
                <span key={j}>{v}</span>
              ))}
            </div>
          ) : null,
        )}
      </div>
    </section>
  );
}
type Social = { label: Text; url?: { url?: string } };
export function Contact({
  slice: { primary: p },
}: Props<
  Record<"email" | "back_label", Text> & {
    heading?: Text;
    cta?: Text;
    links?: Social[];
  }
>) {
  const links = p.links ?? [
    {
      label: "Instagram",
      url: { url: "https://www.instagram.com/vituralhwang/" },
    },
  ];
  return (
    <footer className={s.contact}>
      <h2>{p.heading ?? "Contact"}</h2>
      <div>
        <p>{p.cta ?? "Have something in mind?"}</p>
        {p.email && <a href={"mailto:" + p.email}>{p.email}</a>}
        <div className={s.links}>
          {links.map(({ label, url }, i) =>
            label && url?.url && /^https?:\/\//i.test(url.url) ? (
              <a
                key={i}
                href={url.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
                <span aria-hidden="true"> ↗</span>
              </a>
            ) : null,
          )}
        </div>
      </div>
      <a href="#about-top">{p.back_label || "Back to top ↑"}</a>
    </footer>
  );
}
