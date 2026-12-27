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

function Body({ data }: { data: Copy }) {
  return (
    <>
      <div className={s.lead}>
        <PrismicRichText field={data.lead} />
      </div>
      <div className={s.body}>
        <PrismicRichText field={data.description} />
      </div>
    </>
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
        l.split(/\s+/).some((w) => w.length > (i === 6 ? 16 : 13))),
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

export function Identity({ slice: { primary: p } }: Props<Copy & Diagram>) {
  return (
    <section className={s.identity}>
      <div>
        <h2>{p.heading}</h2>
        <Body data={p} />
      </div>
      <Venn data={p} />
    </section>
  );
}
export function Direction({ slice: { primary: p } }: Props<Copy>) {
  return (
    <section className={s.direction}>
      <h2>{p.heading}</h2>
      <div>
        <Body data={p} />
      </div>
    </section>
  );
}
function List({ rows }: Pick<Rows, "rows">) {
  return (
    <div className={s.rows}>
      {rows?.map((row, i) => (
        <div key={i}>
          <h3>{row.title}</h3>
          <div>
            <PrismicRichText field={row.description} />
          </div>
        </div>
      ))}
    </div>
  );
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
      {p.subheading && <p>{p.subheading}</p>}
      <div className={s.grid}>
        {(p.featured_title || p.featured_description?.length > 0) && (
          <div className={s.featured}>
            <h3>{p.featured_title}</h3>
            <PrismicRichText field={p.featured_description} />
          </div>
        )}
        <List rows={p.rows} />
      </div>
    </section>
  );
}
export function Qualifications({ slice: { primary: p } }: Props<Rows>) {
  return (
    <section className={s.qualifications}>
      <h2>{p.heading}</h2>
      <List rows={p.rows} />
    </section>
  );
}
export function Media({
  slice: { primary: p },
}: Props<{ heading: Text; media: { medium: Text }[] }>) {
  return (
    <section className={s.media}>
      <h2>{p.heading}</h2>
      <p>
        {p.media
          ?.map((item) => item.medium)
          .filter(Boolean)
          .join(" · ")}
      </p>
    </section>
  );
}
export function Contact({
  slice: { primary: p },
}: Props<
  Record<"name" | "location" | "email_label" | "email" | "back_label", Text>
>) {
  return (
    <footer className={s.contact}>
      <div>
        <small>{p.name}</small>
        {p.location}
      </div>
      {p.email && (
        <div>
          <small>{p.email_label}</small>
          <a href={"mailto:" + p.email}>{p.email}</a>
        </div>
      )}
      <a href="#about-top">{p.back_label}</a>
    </footer>
  );
}
