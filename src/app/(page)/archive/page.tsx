import { normalizeEntry } from "@/modules/Archive/media";

import MainLayout from "@/base/Layouts/Layout";
import generateSEO from "@/base/SEO";
import ArchiveModule from "@/modules/Archive";
import { createClient } from "@/prismicio";

import { notFound } from "next/navigation";

export const generateMetadata = async () => {
  const client = createClient();
  const page = await client.getSingle("archive_page").catch(() => notFound());

  return generateSEO(page);
};

export const revalidate = 1800;

const ArchivePage = async () => {
  const client = createClient();
  const page = await client.getSingle("archive_page").catch(() => notFound());

  const items = page.data.slices
    .flatMap((slice) => slice.primary.list_media ?? [])
    .flatMap(normalizeEntry);
  return (
    <MainLayout>
      <ArchiveModule items={items} />
    </MainLayout>
  );
};
export default ArchivePage;
