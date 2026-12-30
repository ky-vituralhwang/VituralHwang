import EditorialStory from "@/modules/WorkDetail/EditorialStory";
import {isNative} from "@/modules/WorkDetail/EditorialStory/model";
import FullProjectVideo from "@/modules/WorkDetail/FullProjectVideo";
import { videoConfig, videoSources } from "@/modules/WorkDetail/FullProjectVideo/sources";
import CaseStudy from "@/modules/WorkDetail/CaseStudy";
import { MediaGrid } from "@/modules/PortfolioGrid";
import { asText } from "@prismicio/client";
import style from "@/modules/WorkDetail/style.module.scss";
import { EditorialText, Divider } from "@/modules/WorkDetail/Editorial";
import FilmFeatures from "@/modules/WorkDetail/FilmFeatures";
import VisualReferences from "@/modules/WorkDetail/VisualReferences";
import Breakdown from "@/modules/WorkDetail/Breakdown";
import { FC } from "react";
import { Content } from "@prismicio/client";
import { SliceComponentProps } from "@prismicio/react";
import WorkDetailSliceImageModule from "@/modules/WorkDetail/Image";
import WorkDetailSliceVideoModule from "@/modules/WorkDetail/Video";
import WorkDetailSliceSlideModule from "@/modules/WorkDetail/Slide";
import WorkDetailSlideDetailModule from "@/modules/WorkDetail/Detail";
import WorkDetailSliceEmbedModule from "@/modules/WorkDetail/Embed";
import WorkDetailSliceGridModule from "@/modules/WorkDetail/GridLayout";
import WorkDetailSliceGridMediaModule from "@/modules/WorkDetail/GridLayoutMedia";
import WorkDetailSliceInstagramBlockModule from "@/modules/WorkDetail/InstagramBlock";
import WorkDetailSliceSplit2ColModule from "@/modules/WorkDetail/Split2Col";

/**
 * Props for `ProjectSlice`.
 */
export type ProjectSliceProps = SliceComponentProps<Content.ProjectSliceSlice>;

/**
 * Component for "ProjectSlice" Slices.
 */
const ProjectSlice: FC<ProjectSliceProps> = ({ slice, slices, index }) => {
  const { variation } = slice || {};
  if (isNative(slice)) return <EditorialStory slices={[slice]} />;
  if (variation === "caseStudy") return <CaseStudy slices={[slice]} />;

  const firstBreakdown = !(slices as readonly Content.ProjectSliceSlice[]).slice(0,index).some(s => ["technicalBreakdown","interactiveBreakdown"].includes(s.variation));
  const anchor = firstBreakdown ? "breakdown" : undefined;
  switch (slice.variation) {
    case "fullProjectVideo": {
      const media=videoConfig(slice.primary);
      if (!videoSources(media.videoUrl,media.threadsUrl).length) return null;
      return <section className={style.summary}>
        <h2>{media.heading}</h2>
        <FullProjectVideo title={media.heading} videoUrl={media.videoUrl} threadsUrl={media.threadsUrl} poster={media.poster} ratio={media.ratio}/>
      </section>;
    }
    case "mediaGridFull":
    case "mediaGridDouble":
    case "mediaGridTriple":
      return <MediaGrid data={slice.primary} />;
    case "creativeDna": {
      const title = slice.primary.section_title?.trim() || "Creative DNA";
      const column1 = slice.primary.column_1_heading?.trim() || "Reference";
      const column2 = slice.primary.column_2_heading?.trim() || "What I drew from it";
      const column3 = slice.primary.column_3_heading?.trim() || "Creative function";
      const intro = asText(slice.primary.intro, " ").trim();
      const rows = (slice.primary.rows ?? []).filter(row => row.reference?.trim()).slice(0, 9);
      return <section className={style.summary} id="creative-dna">
        <h2>{title}</h2>
        <div>
          {intro && <p>{intro}</p>}
          <table aria-label={title}>
            <thead><tr><th>{column1}</th><th>{column2}</th><th>{column3}</th></tr></thead>
            <tbody>{rows.map((row, i) => <tr key={i}>
              <td>{row.reference}</td><td>{row.extraction}</td><td>{row.function}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>;
    }
    case "visualReferences":
      return <VisualReferences data={slice.primary} />;
    case "editorialText":
      return <EditorialText data={slice.primary} />;
    case "divider":
      return <Divider spacing={slice.primary.spacing} />;
    case "technicalBreakdown":
    case "additionalChapter": {
      const zone = slices as readonly Content.ProjectSliceSlice[];
      const previous = zone[index - 1];
      if (slice.variation === "additionalChapter" &&
          (previous?.variation === "technicalBreakdown" || previous?.variation === "additionalChapter")) return null;
      const sections = [slice.primary];
      for (let i = index + 1; i < slices.length; i++) {
        const next = zone[i];
        if (next.variation !== "additionalChapter") break;
        sections.push(next.primary);
      }
      const steps = sections.flatMap((section, i) =>
        (section.steps ?? []).map(step => ({
          ...step,
          chapter: section.chapter?.trim() || `Chapter ${i + 1}`,
          chapterIndex: i,
        }))
      );
      return <Breakdown anchor={anchor} data={{ ...slice.primary, steps }} />;
    }
    case "interactiveBreakdown":
      return <Breakdown anchor={anchor} data={slice.primary} />;
    case "filmFeatures":
      return <FilmFeatures anchor={(slices as readonly Content.ProjectSliceSlice[]).slice(0,index).some(s => s.variation === "filmFeatures") ? undefined : "film-features"} data={slice.primary} />;
    case "singleImage":
      return <WorkDetailSliceImageModule slice={slice} />;
    case "default":
      return <WorkDetailSliceVideoModule slice={slice} />;
    case "listImage":
      return <WorkDetailSliceSlideModule slice={slice} />;
    case "detail": {
      const title = slice.primary.big_title?.trim();
      const dna = title === "Creative DNA";
      if (dna || title === "Credits") {
        const rows = slice.primary.list_content.map(row => ({
          label: row.title?.trim(), lines: asText(row.description, "\n").trim().split("\n")
        }));
        return <section className={style.summary} id={dna ? "creative-dna" : "project-credits"}>
          <h2>{title}</h2>
          <div>
            {rows.map(({label,lines},i) => !label && <p key={i}>{lines.join(" ")}</p>)}
            <table aria-label={title}>
              {dna && <thead><tr><th>Reference</th><th>What I drew from it</th><th>Creative function</th></tr></thead>}
              <tbody>{(dna ? rows.filter(row => row.label).slice(0, 9) : rows.filter(row => row.label)).map(({label,lines},i) => <tr key={i}>
                <td>{label}</td><td>{dna ? lines[0] : lines.join(", ")}</td>
                {dna && <td>{lines.slice(1).join(" ")}</td>}
              </tr>)}</tbody>
            </table>
          </div>
        </section>;
      }
      return <WorkDetailSlideDetailModule slice={slice} />;
    }
    case "embedVideo":
      return <WorkDetailSliceEmbedModule slice={slice} />;
    case "gridLayout":
      return <WorkDetailSliceGridModule slice={slice} />;
    case "videoGridLayout":
      return <WorkDetailSliceGridMediaModule slice={slice} />;
    case "instagramBlock":
      return <WorkDetailSliceInstagramBlockModule slice={slice} />;
    case "split2Col":
      return <WorkDetailSliceSplit2ColModule slice={slice} />;
    default:
      console.log(variation)
      return null;
  }
};

export default ProjectSlice;
