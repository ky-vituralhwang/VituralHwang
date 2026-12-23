import Image from "next/image";
import Link from "next/link";
import { Content, isFilled } from "@prismicio/client";
import s from "./style.module.scss";

type Grid = Content.LandingPageBodySlice;
type Card = Grid["primary"]["list"][number] & {
  project_title?: string | null;
  project_note?: string | null;
};

export default function SelectionGrid({slice}: {slice: Grid}) {
  const cards: Card[] = slice.primary.list;
  return (
    <section className={s.grid} style={{gridTemplateColumns: slice.primary.number_of_columns === 1 ? "100%" : undefined}}>
      {cards.map(({asset,link_url,project_title,project_note},i) => {
        if (!isFilled.linkToMedia(asset)) return null;
        const href = isFilled.link(link_url) ? link_url.url : null;
        const project = href?.split("/work/")[1]?.split(/[?#]/)[0];
        const title = project_title || project?.replace(/-/g," ") || "";
        const media = <>
          <figure>
            {asset.kind === "image" ?
              <Image unoptimized fill src={asset.url} alt={title}/> :
              <video src={asset.url} muted playsInline loop autoPlay preload="metadata" aria-label={title || "Project video"} />}
          </figure>
          {(title || href) && <div><h2>{title}</h2>{href && <span>View project</span>}</div>}
        </>;
        return <article key={i}>
          {href ? <Link href={href}>{media}</Link> : media}
          {project_note && <p>{project_note}</p>}
        </article>;
      })}
    </section>
  );
}
