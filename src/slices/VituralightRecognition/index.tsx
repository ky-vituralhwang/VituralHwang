import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import VituralLightModule from "@/modules/VituralLight";

export default function VituralightRecognition({
  slice,
}: SliceComponentProps<Content.VituralightRecognitionSlice>) {
  return <VituralLightModule data={{ slices: [slice] }} preview />;
}
