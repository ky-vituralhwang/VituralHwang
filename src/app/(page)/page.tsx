import PortfolioFooter from "@/components/PortfolioFooter";

import MainLayout from "@/base/Layouts/Layout"
import generateSEO from "@/base/SEO";
import { createClient } from "@/prismicio";

import { notFound } from "next/navigation";
import { SliceZone } from "@prismicio/react";
import { components } from "@/slices";


async function getHome(client: ReturnType<typeof createClient>) {
  const fields = ['project.title', 'project.thumbnail', 'project.feature_media', 'project.role'];
  return client.getSingle('home_page', {fetchLinks: [...fields, 'project.home_contribution']})
    .catch(() => client.getSingle('home_page', {fetchLinks: fields}))
    .catch(() => notFound());
}

export const generateMetadata = async () => {
  const client = createClient();
  const page =  await getHome(client);

  return generateSEO(page);
}

const HomePage = async () => {
  const client = createClient();
  const page = await getHome(client);

  return (
    <MainLayout>
      <SliceZone slices={page.data.slices} components={components} />
      <PortfolioFooter />
    </MainLayout>
  )
}

export default HomePage
