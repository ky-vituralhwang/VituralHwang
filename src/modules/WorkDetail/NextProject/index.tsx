import WorkImage from "../WorkImage";
import {assetDimensions} from "../../../base/MediaImage/policy";
import Link from "next/link";
import { isFilled } from "@prismicio/client";
import type { Content } from "@prismicio/client";
import s from "./style.module.scss";

type Props = {
  projects: Content.ListingOrderProjectDocument["data"]["list_ortder_projects"];
  current: string;
};

export default function NextProjectModule({projects, current}: Props) {
  const items = projects.flatMap(({project}) => {
    if (!isFilled.contentRelationship(project) || project.isBroken || !project.url) return [];
    const data = project.data;
    return [{
      id:project.id, href:project.url, title:data?.title || project.uid,
      image:data?.work_detail_image?.url ? data.work_detail_image : data?.thumbnail,
    }];
  });
  const index = items.findIndex(item => item.id === current);
  const n = items.length;
  if (!n || (n === 1 && index === 0)) return null;
  const next = items[(index+1)%n];
  const previous = items[index < 0 ? n-1 : (index+n-1)%n];
  const cards = previous.id === next.id ? [next] : [previous,next];
  return (
    <nav className={s.neighbors} aria-label="Project navigation">
      {cards.map(item => (
        <Link href={item.href} key={item.id}>
          <figure>
            {item.image?.url && <WorkImage fill {...assetDimensions(item.image)} sizes={cards.length === 1 ? "100vw" : "50vw"} src={item.image.url} alt="" fetchPriority="low" coverRatio={1.3} />}
            <strong>{item.title}</strong>
          </figure>
          <span className={s.direction}>{item === next ? "Next ›" : "‹ Previous"}</span>
        </Link>
      ))}
    </nav>
  );
}
