import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import VituralLightModule from "@/modules/VituralLight";

export default function VituralightContact({
  slice,
}: SliceComponentProps<Content.VituralightContactSlice>) {
  return <VituralLightModule data={{ slices: [slice] }} preview />;
}
