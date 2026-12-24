
import MainLayout from "@/base/Layouts/Layout"
import generateSEO from "@/base/SEO";
import { createClient } from "@/prismicio";

import { notFound } from "next/navigation";
import VituralLightModule from "@/modules/VituralLight";


export const generateMetadata = async () => {
    const client = createClient();
    const page =  await client.getSingle('virtuallight_page').catch(() => notFound());

    return generateSEO(page);
}

const VituralLightPage = async () => {
    const client = createClient();
    const page = await client.getSingle('virtuallight_page').catch(() => notFound());

    return (
        <MainLayout>
            <VituralLightModule data={page.data} />
        </MainLayout>
    )
}

export default VituralLightPage