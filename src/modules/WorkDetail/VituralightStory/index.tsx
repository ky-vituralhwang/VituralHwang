import Link from "next/link";
import WorkImage from "../WorkImage";
import { asText, type Content } from "@prismicio/client";
import StoryClip from "./Clip";
import approved from "./story.json";
import styles from "./style.module.scss";

type Slices = Content.ProjectDocument["data"]["slices"];
type TextSection = {title: string; body: string[]};
const linkUrl = (link: unknown) => link && typeof link === "object" && "url" in link ? String(link.url || "") : "";

export function readStory(slices: Slices) {
  // Existing editorial and media-grid slices keep the story editable without a new CMS schema.
  // Use the approved story during the transition from the old five-section document.
  const text: TextSection[] = [];
  const media: string[][] = [];
  for (const s of slices) {
    if (s.slice_type !== "project_slice") continue;
    if (s.variation === "editorialText") {
      text.push({title: s.primary.heading || "", body: s.primary.body.map(b => asText([b])).filter(Boolean)});
    }
    if (s.variation === "mediaGridFull") media.push([linkUrl(s.primary.media_1)]);
    if (s.variation === "mediaGridDouble") media.push([linkUrl(s.primary.media_1), linkUrl(s.primary.media_2)]);
  }
  if (text.length === 6 && text.every(s => s.title && s.body.length) &&
      media.length === 4 && media.every((g,i) => g.length === [1,2,1,2][i] && g.every(Boolean))) {
    return {sections: text, media};
  }
  return approved;
}
const captions = ["Lighting test on a green screen","Hardware development","Prototype assembly","Behind the scenes — Vậy Đã Đủ Xịn Chưa?","Arcan / Vsoul","Arcan"];
const posters: Record<string,string> = {
  "MVPCase_3.mp4": "/vituralight/MVPCase_3.mp4.webp",
  "Arcan_Vsoul_1.mp4": "/vituralight/Arcan_Vsoul_1.mp4.webp",
  "Arcan.mp4": "/vituralight/Arcan.mp4.webp",
};
function Media({src, caption, showCaption = true}: {src: string; caption: string; showCaption?: boolean}) {
  const name = src.split("?")[0].split("/").pop() || "";
  const poster = Object.entries(posters).find(([file]) => name === file || name.endsWith("_" + file))?.[1];
  const video = /\.(mp4|webm|mov)$/i.test(name);
  return <figure className={styles.figure}>
    <div className={styles.frame}>
      {video ? <StoryClip src={src} poster={poster} label={caption}/> :
        /* eslint-disable-next-line @next/next/no-img-element */
        <WorkImage src={src} alt={caption} sizes="(min-width: 1864px) 1696px, 91vw"/>}
    </div>
    {showCaption && <figcaption>{caption}</figcaption>}
  </figure>;
}
function Body({section}: {section: TextSection}) {
  return <div className={styles.body}>{section.body.map((p,i) => <p key={i}>{p}</p>)}</div>;
}
export default function VituralightStory({slices}: {slices: Slices}) {
  const {sections: [overview, need, build, first, more, product], media} = readStory(slices);
  return <article className={styles.story} aria-label="VituraLight case study">
    <section className={`${styles.inner} ${styles.overview}`} aria-labelledby="vituralight-overview">
      <p className={styles.eyebrow}>Project Overview</p>
      <h2 id="vituralight-overview">{overview.title}</h2>
      <p className={styles.lede}>{overview.body[0]}</p>
      {overview.body.slice(1).map((p,i) => <p className={styles.origin} key={i}>{p}</p>)}
    </section>
    <section className={`${styles.inner} ${styles.chapter} ${styles.need}`} aria-labelledby="vituralight-need">
      <div>
        <p className={styles.eyebrow}>01 &nbsp; / &nbsp; The production need</p>
        <h2 id="vituralight-need">{need.title}</h2>
        <Body section={need}/>
      </div>
      <Media src={media[0][0]} caption={captions[0]}/>
    </section>
    <section className={`${styles.inner} ${styles.chapter}`} aria-labelledby="vituralight-build">
      <p className={styles.eyebrow}>02 &nbsp; / &nbsp; Building a solution</p>
      <div className={styles.headingRow}>
        <h2 id="vituralight-build">{build.title}</h2><Body section={build}/>
      </div>
      <div className={styles.hardware}>
        <Media src={media[1][0]} caption={captions[1]} />
        <Media src={media[1][1]} caption={captions[2]} />
      </div>
      <div className={styles.first}>
        <Media src={media[2][0]} caption={captions[3]} showCaption={false}/>
        <div>
          <p className={styles.eyebrow}>First production</p>
          <h3>{first.title}</h3>
          <Body section={first}/>
          <Link className={styles.textLink} href="/work/vay-da-du-xin-chua">View music video project ↗</Link>
        </div>
      </div>
    </section>
    <section className={`${styles.inner} ${styles.chapter} ${styles.more}`} aria-labelledby="vituralight-more">
      <p className={styles.eyebrow}>03 &nbsp; / &nbsp; Beyond the first shoot</p>
      <h2 id="vituralight-more">{more.title}</h2>
      <Body section={more}/>
      <div className={styles.applications}>
        <Media src={media[3][0]} caption={captions[4]}/>
        <Media src={media[3][1]} caption={captions[5]}/>
      </div>
    </section>
    <section className={styles.product} aria-labelledby="vituralight-product">
      <div className={`${styles.inner} ${styles.productInner}`}>
        <div><p className={styles.eyebrow}>04 &nbsp; / &nbsp; A commercial product</p><h2 id="vituralight-product">{product.title}</h2></div>
        <div><Body section={product}/><Link className={styles.cta} href="/vituralight">Explore VituraLight ↗</Link></div>
      </div>
    </section>
  </article>;
}
