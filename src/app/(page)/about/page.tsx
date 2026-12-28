import MainLayout from "@/base/Layouts/Layout";
import generateSEO from "@/base/SEO";
import { createClient } from "@/prismicio";

import { notFound } from "next/navigation";
import styles from "@/modules/About/Profile/style.module.scss";
import AboutModule from "@/modules/About";
import { SliceZone } from "@prismicio/react";
import { components } from "@/slices";

export const generateMetadata = async () => {
  const client = createClient();
  const page = await client.getSingle("about_page", { fetchLinks: ["project.title", "project.thumbnail", "project.work_detail_image", "virtuallight_page.label_big_text", "virtuallight_page.image_under_title", "virtuallight_page.meta_image"] }).catch(() => notFound());

  return generateSEO(page);
};

const AboutPage = async () => {
  const client = createClient();
  const page = await client.getSingle("about_page", { fetchLinks: ["project.title", "project.thumbnail", "project.work_detail_image", "virtuallight_page.label_big_text", "virtuallight_page.image_under_title", "virtuallight_page.meta_image"] }).catch(() => notFound());

  const profile = page.data.slices.some(
    ({ slice_type }: { slice_type: string }) =>
      [
        "about_hero",
        "about_identity",
        "about_direction",
        "about_capabilities",
        "capability_showcase",
        "about_qualifications",
        "about_media",
        "about_contact",
      ].includes(slice_type),
  );
  if (profile)
    return (
      <MainLayout>
        <div className={styles.page} id="about-top">
          <SliceZone slices={page.data.slices} components={components} />
        </div>
      </MainLayout>
    );

  return (
    <MainLayout>
      <AboutModule data={page}>
        <SliceZone slices={page.data.slices} components={components} />
      </AboutModule>
    </MainLayout>
  );
};

export default AboutPage;
