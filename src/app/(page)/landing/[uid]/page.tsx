import { NativeLanding } from "@/modules/Landing/Native";
import SelectedWorks from "@/modules/Landing/Selected";
import PortfolioFooter from "@/components/PortfolioFooter";
import MainLayout from "@/base/Layouts/Layout"
import generateSEO from "@/base/SEO";
import { createClient } from "@/prismicio";
import { notFound } from "next/navigation";
import { SliceZone } from "@prismicio/react";
import { components } from "@/slices";
import LandingHeroModule from "@/modules/Landing/Hero";
import { isFilled } from "@prismicio/client";

export const generateMetadata = async ({ params }: { params: Promise<{ uid: any }> }) => {
    const { uid } = await params;

    const client = createClient();
    const page =  await client.getByUID('landing_page', uid, { fetchLinks: ['project.title', 'project.work_detail_image', 'project.thumbnail'] }).catch(() => notFound());

    return generateSEO(page);
}


const LandingPage = async ({ params }: { params: Promise<{ uid: any }> }) => {
    const { uid } = await params;

    const client = createClient();
    const page = await client.getByUID('landing_page', uid, { fetchLinks: ['project.title', 'project.work_detail_image', 'project.thumbnail'] }).catch(() => notFound());

    const { background_color, text_color } = page.data;

    const isBackgroundColorFilled = isFilled.color(background_color)
    const isTextColorFilled = isFilled.color(text_color)

    const wrapperStyle = {
        backgroundColor: isBackgroundColorFilled ? background_color : "var(--background, #0b0c0c)",
        color: "#eee",
        ...(isTextColorFilled && { color: text_color }),
    } as React.CSSProperties

    if (uid === "interdisciplinary-creative" && page.data.slices.some(s => String(s.slice_type) === "landing_featured_project")) {
        const {data} = await client.getSingle("global_setting")
        return <MainLayout isLandingPage><div style={wrapperStyle}>
            <NativeLanding email={data.email || "vituralhwang@gmail.com"}>
                <SliceZone slices={page.data.slices} components={components} context={{landingNative:true}}/>
            </NativeLanding>
        </div></MainLayout>
    }
    if (uid === "interdisciplinary-creative" && page.data.slices.some(s => s.slice_type === "project_slice" && s.variation === "detail" && s.primary.big_title)) {
        const {data} = await client.getSingle("global_setting")
        return <MainLayout isLandingPage><div style={wrapperStyle}>
            <SelectedWorks slices={page.data.slices} email={data.email || "vituralhwang@gmail.com"} />
        </div></MainLayout>
    }

    return (
        <MainLayout
            isLandingPage
        >
            <div
                style={wrapperStyle}
            >
                <LandingHeroModule data={page.data}/>
                <SliceZone
                    slices={page.data.slices}
                    components={components}
                    context={{ landing: true }}
                />
            </div>

            <PortfolioFooter />
        </MainLayout>
    )
}


export default LandingPage;
