import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import VituralLightModule from "@/modules/VituralLight";

export default function VituralightOverview({
  slice,
}: SliceComponentProps<Content.VituralightOverviewSlice>) {
  return <VituralLightModule data={{ slices: [slice] }} preview />;
}
