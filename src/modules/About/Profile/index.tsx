"use client";
import { useState, useId, useRef, useEffect } from "react";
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
type Picture = { url?: string | null };
type Sample = {
  url?: string | null;
  text?: Text;
  isBroken?: boolean;
  data?: {
    title?: Text;
    label_big_text?: Text;
    thumbnail?: Picture;
    work_detail_image?: Picture;
    image_under_title?: Picture;
    meta_image?: Picture;
  };
};
type Capability = {
  title: Text;
  description: RichTextField;
  projects?: Sample[];
};
type Showcase = {
  heading: Text;
  subheading: Text;
  featured_title: Text;
  featured_description: RichTextField;
  featured_projects?: Sample[];
  rows?: Capability[];
};

function examples(links?: Sample[]) {
  return (links ?? []).flatMap(({ data, url, isBroken, text }) => {
    const title = data?.title || data?.label_big_text;
    if (!title || !url || isBroken || !/^(?:https?:\/\/|\/[^/])/i.test(url))
      return [];
    const image =
      data?.thumbnail?.url ||
      data?.work_detail_image?.url ||
      data?.meta_image?.url ||
      data?.image_under_title?.url;
    return [{ title, url, image, text }];
  });
}

export function Capabilities({
  slice: { primary: p },
  context,
}: Props<Showcase> & { context?: unknown }) {
  const id = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const featured = {
    title: p.featured_title,
    description: p.featured_description,
    projects: p.featured_projects,
  };
  const rows = p.rows ?? [];
  const current =
    selected === null ? undefined : selected === -1 ? featured : rows[selected];
  const samples = examples(current?.projects);
  const landing = !!(context as { landingNative?: boolean })?.landingNative;
  function close() {
    setSelected(null);
    trigger.current?.focus();
  }
  function toggle(row: Capability, index: number) {
    if (!examples(row.projects).length) return null;
    const active = selected === index;
    return (
      <button
        type="button"
        className={s.samples}
        aria-expanded={active}
        aria-controls={id}
        aria-label={"Sample project for " + row.title}
        onClick={(e) => {
          if (active) return close();
          trigger.current = e.currentTarget;
          setSelected(index);
          requestAnimationFrame(() => {
            const el = panel.current;
            if (!el) return;
            el.focus({ preventScroll: true });
            if (el.getBoundingClientRect().top > window.innerHeight - 170)
              el.scrollIntoView({
                block: "start",
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                  .matches
                  ? "instant"
                  : "smooth",
              });
          });
        }}
      >
        Sample project <span aria-hidden="true">{active ? "−" : "+"}</span>
      </button>
    );
  }
  const section = (
    <section className={s.capabilities}>
      <h2>{p.heading}</h2>
      <div>
        {p.subheading && <small>{p.subheading}</small>}
        {(featured.title || featured.description?.length > 0) && (
          <div className={s.featured}>
            <h3>{featured.title}</h3>
            <PrismicRichText field={featured.description} />
            {toggle(featured, -1)}
          </div>
        )}
        {!!rows.length && (
          <div className={s.grid}>
            {rows.map((r, i) => (
              <div key={i}>
                <h3>{r.title}</h3>
                <PrismicRichText field={r.description} />
                {toggle(r, i)}
              </div>
            ))}
          </div>
        )}
        <div
          ref={panel}
          role="region"
          tabIndex={-1}
          id={id}
          hidden={!samples.length}
          className={s.panel}
          aria-label={"Sample projects for " + (current?.title || "")}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          {samples.length > 0 && (
            <>
              <div className={s.panelHead}>
                <small>Sample projects · {current?.title}</small>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close sample projects"
                >
                  Close ×
                </button>
              </div>
              <div className={s.examples} key={selected}>
                {samples.map(({ title, url, image, text }, i) => (
                  <a href={url} key={i}>
                    {image && <img loading="lazy" alt="" src={image} />}
                    <span>{title} ↗</span>
                    {text && <p>{text}</p>}
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
  return landing ? (
    <div className={s.page + " " + s.landing}>{section}</div>
  ) : (
    section
  );
}
export function Qualifications({ slice: { primary: p } }: Props<Rows>) {
  const [open, set] = useState(false),
    id = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const handled = useRef(false);
  const rowCount = p.rows?.length ?? 0;

  useEffect(() => {
    if (!rowCount || handled.current) return;

    const revealOnApproach = () => {
      if (handled.current || !headingRef.current) return;
      if (headingRef.current.getBoundingClientRect().top <= window.innerHeight * 0.75) {
        handled.current = true;
        set(true);
      }
    };

    window.addEventListener("scroll", revealOnApproach, { passive: true });
    window.addEventListener("resize", revealOnApproach);
    revealOnApproach();
    return () => {
      window.removeEventListener("scroll", revealOnApproach);
      window.removeEventListener("resize", revealOnApproach);
    };
  }, [rowCount, open]);

  if (!rowCount) return null;
  return (
    <section className={s.qualifications}>
      <div>
        <h2 ref={headingRef}>
          <Toggle
            label={"Reveal all " + p.rows.length}
            heading={p.heading || "Key Qualifications"}
            open={open}
            toggle={() => {
              handled.current = true;
              set((value) => !value);
            }}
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
  const backRef = useRef<HTMLAnchorElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const backLabel = p.back_label || "Back to top ↑";
  const arrow = backLabel.match(/\s*↑\s*$/);
  const backText = arrow ? backLabel.slice(0, arrow.index) : backLabel;

  useEffect(() => {
    const link = backRef.current;
    if (!link || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const stop = () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
    const check = () => {
      const { top, bottom } = link.getBoundingClientRect();
      const viewport = window.innerHeight;
      const remaining = document.documentElement.scrollHeight - window.scrollY - viewport;
      if (remaining <= Math.min(160, viewport * 0.18) && top >= 0 && bottom <= viewport) {
        setAtEnd(true);
        stop();
      }
    };

    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    check();
    return stop;
  }, []);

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
      <a
        ref={backRef}
        href="#about-top"
        className={s.backToTop}
        data-attention={atEnd ? "true" : undefined}
      >
        <span className={s.backText}>{backText}</span>
        {arrow && <span className={s.backArrow} aria-hidden="true">↑</span>}
      </a>
    </footer>
  );
}
