"use client";

import gridStyle from "@/modules/PortfolioGrid/style.module.scss";
import style from "./style.module.scss";
import ProjectItem from "./Item";

export default function ProjectListing({ slice, grid = false }: any) {
  const cards = (slice.primary?.feature_projects || []).filter(
    ({ project }: any) => project?.url && project.data && !project.isBroken,
  );
  if (!cards.length) return null;
  return (
    <section
      className={grid ? gridStyle.projects : style.projectList}
      style={
        grid
          ? ({ "--tile-ratio": cards[0].aspect_ratio } as React.CSSProperties)
          : undefined
      }
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
    >
      {cards.map((card: any, i: number) => (
        <ProjectItem key={card.project.id + ":" + i} data={card} />
      ))}
    </section>
  );
}
