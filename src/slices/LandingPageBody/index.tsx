import { FC } from "react";
import { Content } from "@prismicio/client";
import { SliceComponentProps } from "@prismicio/react";

import { References } from "@/modules/Landing/Native";
import LandingBodyModule from "@/modules/Landing/Body";


/**
 * Props for `LandingPageBody`.
 */
export type LandingPageBodyProps =
  SliceComponentProps<Content.LandingPageBodySlice>;

/**
 * Component for "LandingPageBody" Slices.
 */
const LandingPageBody: FC<LandingPageBodyProps> = ({ slice, context }) => {
  if ((context as { landingNative?: boolean } | undefined)?.landingNative) {
    return <References slice={slice} />;
  }
  return <LandingBodyModule slice={slice} />;
};

export default LandingPageBody;
