import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import VituralLightModule from "@/modules/VituralLight";

export default function VituralightWorkflow({
  slice,
}: SliceComponentProps<Content.VituralightWorkflowSlice>) {
  return <VituralLightModule data={{ slices: [slice] }} preview />;
}
