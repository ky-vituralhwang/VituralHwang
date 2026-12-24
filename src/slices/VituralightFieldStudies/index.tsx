import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import VituralLightModule from "@/modules/VituralLight";

export default function VituralightFieldStudies({
  slice,
}: SliceComponentProps<Content.VituralightFieldStudiesSlice>) {
  return <VituralLightModule data={{ slices: [slice] }} preview />;
}
