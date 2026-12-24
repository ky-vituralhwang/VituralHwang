import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import VituralLightModule from "@/modules/VituralLight";

export default function VituralightHero({
  slice,
}: SliceComponentProps<Content.VituralightHeroSlice>) {
  return <VituralLightModule data={{ slices: [slice] }} preview />;
}
