"use client";
import { PrismicRichText } from "@prismicio/react";
import type { RichTextField, LinkToMediaField } from "@prismicio/client";
import type { ReactNode } from "react";
import { Clip, References } from "../Selected";
import s from "../Selected/style.module.scss";

type Media = LinkToMediaField;
type Header = { slice: { primary: { heading?: string | null; supporting_text?: string | null } } };
type Featured = { slice: { primary: {
  title?: string | null; role?: string | null; description?: RichTextField; focus?: string | null;
  project?: { url?: string | null; uid?: string | null };
  project_link?: { url?: string | null };
  main_media?: Media; main_caption?: string | null;
  left_media?: Media; left_caption?: string | null;
  right_media?: Media; right_caption?: string | null;
} } };
export function SectionHeader({slice}: Header) {
  const p=slice.primary;
  return <div className={s.bar}><h1>{p.heading}</h1>{p.supporting_text && <p>{p.supporting_text}</p>}</div>;
}
function MediaCard({media,caption,href}: {media?: Media;caption?: string | null;href?: string}) {
  if (!media || !("url" in media) || !media.url) return null;
  const content=<><figure>{"kind" in media && media.kind === "file" ? <Clip src={media.url} title={caption || "Project preview"}/> : <img src={media.url} alt={caption || ""} loading="lazy"/>}</figure>{caption && <div><span>{caption}</span>{href && <small>View project</small>}</div>}</>;
  return href ? <a className={s.tile} href={href}>{content}</a> : <div className={s.tile}>{content}</div>;
}
export function FeaturedProject({slice}: Featured) {
  const p=slice.primary;
  const href=p.project?.url || p.project_link?.url || (p.project?.uid ? "/work/"+p.project.uid : undefined);
  return <section>
    <div className={s.copy}>
      <div><h2>{p.title}</h2>{p.role && <small>{p.role}</small>}</div>
      <div className={s.description}><PrismicRichText field={p.description}/>{p.focus && <small>{p.focus}</small>}</div>
    </div>
    <div className={s.feature}>
      <MediaCard media={p.main_media} caption={p.main_caption} href={href}/>
      <MediaCard media={p.left_media} caption={p.left_caption} href={href}/>
      <MediaCard media={p.right_media} caption={p.right_caption} href={href}/>
    </div>
  </section>;
}
export function NativeLanding({children,email}: {children:ReactNode;email:string}) {
  return <div className={s.page} id="selected-top">{children}<div className={s.contact}>
    <div><small>HOANG ANH KY</small>Interdisciplinary Creative</div>
    <div><small>EMAIL</small><a href={"mailto:"+email}>{email}</a></div>
    <a href="#selected-top">Back to top ↑</a>
  </div></div>;
}
export { References };

export function LandingIntroVideo({src}: {src:string}) {
  return <div className={s.hero}><Clip src={src} title="Interdisciplinary Creative"/></div>;
}
