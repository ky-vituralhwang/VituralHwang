
import yuki from "@/modules/WorkDetail/Breakdown/yuki.json";
import MainLayout from "@/base/Layouts/Layout"
import generateSEO from "@/base/SEO";
import WorkdetailModule from "@/modules/WorkDetail";
import NextProjectModule from "@/modules/WorkDetail/NextProject";
import WorkDetailSliceWrapper from "@/modules/WorkDetail/SliceWrapper";
import { createClient } from "@/prismicio";
import { components } from "@/slices";
import { isFilled } from "@prismicio/client";
import { SliceZone } from "@prismicio/react";

import { notFound } from "next/navigation";

export const generateMetadata = async ({ params }: { params: Promise<{ uid: any }> }) => {
    const { uid } = await params;

    const client = createClient();
    const page =  await client.getByUID('project', uid).catch(() => notFound());

    return generateSEO(page);
}

const WorkDetailPage = async ({ params }: { params: Promise<{ uid: any }> }) => {
    const { uid } = await params;

    const client = createClient();
    const [ page, listOrder] = await Promise.all([
        client.getByUID('project', uid).catch(() => notFound()),
        client.getSingle('listing_order_project').catch(() => notFound()),
    ])

    const listProjects = listOrder.data.list_ortder_projects

    const currentIndex = listProjects.findIndex((item: any) => item.project.id === page.id)
    let nextIndex = 0

    if (currentIndex === -1) {
        nextIndex = 0
    } else {
        nextIndex = (currentIndex + 1) % listProjects.length
    }

    const nextProject = listProjects[nextIndex].project

    const { background_color, text_color, secondary_text_color } = page.data;

    const isBackgroundColorFilled = isFilled.color(background_color)
    const isTextColorFilled = isFilled.color(text_color)
    const isSecondaryTextColorFilled = isFilled.color(secondary_text_color)

    const isYuki = uid === "yuki-chiba-vn-style"
    const slices = isYuki ? migrateYuki(page.data.slices) : page.data.slices
    const wrapperStyle = {
        ...(isBackgroundColorFilled && { backgroundColor: background_color }),
        ...(isYuki && { backgroundColor: "#090a0b" }),
        ...(isTextColorFilled && { color: text_color }),
        ...(isSecondaryTextColorFilled && { "--secondary-text-color": secondary_text_color }),
    } as React.CSSProperties;

    return (
        <MainLayout>
            <div
                style={wrapperStyle}
            >
                <WorkdetailModule data={page}/>
                <WorkDetailSliceWrapper>
                    <SliceZone slices={slices} components={components} />
                </WorkDetailSliceWrapper>
                <NextProjectModule data={nextProject}/>
            </div>
        </MainLayout>
    )
}

export default WorkDetailPage

// Bridge the existing document until the editor supplies a native breakdown.
function migrateYuki<T extends { slice_type: string; variation?: string; primary: unknown }>(slices: T[]) {
    const native = slices.some(s => s.variation === "interactiveBreakdown")
    const old = slices.find(s => s.slice_type === "project_slice" &&
        ["instagramBlock", "embedVideo"].includes(s.variation || "") &&
        JSON.stringify(s.primary).includes("DW4BkbZkrsB"))
    if (!old && !native) return slices
    return slices.flatMap((s): T[] => {
        if (s === old) return native ? [] : [
            { ...s, variation: "interactiveBreakdown", primary: yuki }
        ]
        if (s.variation !== "detail") return [s]
        const data = s.primary as { big_title?: string; list_content?: {title?: string; description?: unknown[]}[] }
        const legacy = (title?: string) => /^VFX Breakdown & Art Development$/i.test(title?.trim() || "")
        const rows = data.list_content?.filter(row => !legacy(row.title) || row.description?.length)
        if (!legacy(data.big_title) && rows?.length === data.list_content?.length) return [s]
        const big_title = legacy(data.big_title) ? null : data.big_title
        return big_title || rows?.length ? [{...s, primary: {...data, big_title, list_content: rows}}] : []
    })
}
