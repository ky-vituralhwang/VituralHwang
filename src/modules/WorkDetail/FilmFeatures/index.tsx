import { Content, asLink } from "@prismicio/client";
import s from "./style.module.scss";

const features = [
  ["Making a dance film in four days", "Cinematography breakdown by Khánh Ngô · YouTube", "https://www.youtube.com/watch?v=9oWrhPcUZ1Y&t=246s"],
  ["David Vu and Yasmin Hassan", "Interview · L’Officiel Vietnam", "https://www.lofficielvietnam.com/hommes/exclusive-intervew-david-vu-and-yasmin-hassan-our-parents-are-the-fuel-behind-our-dreams"],
  ["Yuki Chiba — Annyeonghaseyo", "Official dance video · YouTube", "https://www.youtube.com/watch?v=Adv7hY3j-Kg"],
  ["View the post on Instagram", "", "https://www.instagram.com/p/DW1Vw3mD-Ti/"],
];

type Data = Content.ProjectSliceSliceFilmFeatures["primary"];

export default function FilmFeatures({data,anchor}: {data?: Data; anchor?: string}) {
  const links = data ? data.links.flatMap(row => {
    const url = asLink(row.destination);
    return url && row.title ? [[row.title, row.caption, url]] : [];
  }) : features;
  if (!links.length) return null;
  return (
    <section id={anchor} className={s.features}>
      <h2>{data?.heading || "Film & features"}</h2>
      <div>
        {links.map(([title,caption,url],i) => (
          <a key={i} href={url || undefined} target="_blank" rel="noopener noreferrer">
            <span>{title}{caption && <small>{caption}</small>}</span>
            <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </section>
  );
}
