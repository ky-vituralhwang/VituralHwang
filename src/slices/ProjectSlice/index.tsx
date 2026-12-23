import { EditorialText, Divider } from "@/modules/WorkDetail/Editorial";
import FilmFeatures from "@/modules/WorkDetail/FilmFeatures";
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

  switch (slice.variation) {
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
      return <Breakdown data={{ ...slice.primary, steps }} />;
    }
    case "interactiveBreakdown":
      return <Breakdown data={slice.primary} />;
    case "filmFeatures":
      return <FilmFeatures data={slice.primary} />;
    case "singleImage":
      return <WorkDetailSliceImageModule slice={slice} />;
    case "default":
      return <WorkDetailSliceVideoModule slice={slice} />;
    case "listImage":
      return <WorkDetailSliceSlideModule slice={slice} />;
    case "detail":
      return <WorkDetailSlideDetailModule slice={slice} />;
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
