import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import VituralLightModule from "@/modules/VituralLight";

export default function VituralightDevelopment({
  slice,
}: SliceComponentProps<Content.VituralightDevelopmentSlice>) {
  return <VituralLightModule data={{ slices: [slice] }} preview />;
}
