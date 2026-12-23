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
const ProjectSlice: FC<ProjectSliceProps> = ({ slice }) => {
  const { variation } = slice || {};

  switch (slice.variation) {
    case "editorialText":
      return <EditorialText data={slice.primary} />;
    case "divider":
      return <Divider spacing={slice.primary.spacing} />;
    case "technicalBreakdown":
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
