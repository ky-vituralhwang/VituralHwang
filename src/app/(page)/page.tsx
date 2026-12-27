import PortfolioFooter from "@/components/PortfolioFooter";

import MainLayout from "@/base/Layouts/Layout"
import generateSEO from "@/base/SEO";
import { createClient } from "@/prismicio";

import { notFound } from "next/navigation";
import { SliceZone } from "@prismicio/react";
import { components } from "@/slices";
import { asText } from "@prismicio/client";
import { HomeIntroduction } from "@/slices/HomeIntroduction";


export const generateMetadata = async () => {
  const client = createClient();
  const page =  await client.getSingle('home_page').catch(() => notFound());

  return generateSEO(page);
}

const HomePage = async () => {
  const client = createClient();
  const page = await client.getSingle('home_page').catch(() => notFound());

  const slices = page.data.slices;
  // Temporary migration bridge for the original Home marquee/summary pair.
  // Once the native Home Introduction slice is published, CMS controls all content.
  const legacyIndex = slices.some((slice) => slice.slice_type === "home_introduction")
    ? -1
    : slices.findIndex((slice, index) => {
        const next = slices[index + 1];
        return slice.slice_type === "marquee" &&
          slice.primary.text?.trim().toLowerCase() === "open for collaboration" &&
          next?.slice_type === "text_block" && next.variation === "default" &&
          asText(next.primary.richtext).startsWith("SUMMARY - Hoang Anh Ky / Interdisciplinary Creative");
      });

  return (
    <MainLayout>
      {legacyIndex >= 0 ? (
        <>
          <SliceZone slices={slices.slice(0, legacyIndex)} components={components} />
          <HomeIntroduction content={{
            byline: "HOANG ANH KY / VITURALHWANG",
            title: "Interdisciplinary",
            title_second: "Creative.",
            description: "I develop ideas and work across disciplines to bring them to life, combining creative thinking, visual development and hands-on production.",
            focus: "Creative Direction · Art Direction · Experiences",
            cta_label: "More about me",
          }} />
          <SliceZone slices={slices.slice(legacyIndex + 2)} components={components} />
        </>
      ) : <SliceZone slices={slices} components={components} />}
      <PortfolioFooter />
    </MainLayout>
  )
}

export default HomePage
