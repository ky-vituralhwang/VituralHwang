import Image from "next/image";
import Link from "next/link";
import { Content, isFilled } from "@prismicio/client";
import s from "./style.module.scss";

type Grid = Content.LandingPageBodySlice;
export default function SelectionGrid({slice}: {slice: Grid}) {
  const {list, link_label} = slice.primary;
  const cards = list.flatMap(({project, asset, link_url, project_title, project_note}) => {
    const linked = project && isFilled.contentRelationship(project) && !project.isBroken ? project : null;
    // Older landing pages use Link URL as their project relationship.
    const legacy = link_url?.link_type === "Document" && isFilled.link(link_url) && !link_url.isBroken &&
      link_url.type === "project" ? link_url : null;
    const data = linked?.data || (legacy?.data as Partial<Content.ProjectDocument["data"]> | undefined);
    const media = isFilled.linkToMedia(asset) ? asset : null;
    const src = media?.url || data?.work_detail_image?.url || data?.thumbnail?.url;
    if (!src) return [];
    const href = linked?.url || (isFilled.link(link_url) && link_url.url) ||
      (linked?.uid ? "/work/" + linked.uid : null);
    const slug = href?.split("/work/")[1]?.split(/[?#]/)[0];
    const title = project_title || data?.title || slug?.replace(/-/g, " ") || "";
    return [{src, href, title, project_note, video: media?.kind === "file"}];
  });
  return (
    <section className={s.grid} style={{gridTemplateColumns: slice.primary.number_of_columns === 1 ? "100%" : undefined}}>
      {cards.map(({src,href,title,video,project_note},i) => {
        const media = <>
          <figure>
            {!video ?
              <Image unoptimized fill src={src} alt={title}/> :
              <video src={src} muted playsInline loop autoPlay preload="metadata" aria-label={title || "Project video"} />}
          </figure>
          {(title || href) && <div><h2>{title}</h2>{href && <span>{link_label || "View project"}</span>}</div>}
        </>;
        return <article key={i}>
          {href ? <Link href={href}>{media}</Link> : media}
          {project_note && <p>{project_note}</p>}
        </article>;
      })}
    </section>
  );
}
