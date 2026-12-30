import EditorialStory from "@/modules/WorkDetail/EditorialStory";
import {isNative} from "@/modules/WorkDetail/EditorialStory/model";
import VituralightStory from "@/modules/WorkDetail/VituralightStory";
import CaseStudy from "@/modules/WorkDetail/CaseStudy";
import detailStyle from "@/modules/WorkDetail/style.module.scss";
import directorNote from "@/modules/WorkDetail/Editorial/yuki.json";
import FilmFeatures from "@/modules/WorkDetail/FilmFeatures";
import PortfolioFooter from "@/components/PortfolioFooter";

import yuki from "@/modules/WorkDetail/Breakdown/yuki.json";
import MainLayout from "@/base/Layouts/Layout"
import generateSEO from "@/base/SEO";
import WorkdetailModule from "@/modules/WorkDetail";
import NextProjectModule from "@/modules/WorkDetail/NextProject";
import WorkDetailSliceWrapper from "@/modules/WorkDetail/SliceWrapper";
import { createClient } from "@/prismicio";
import { components } from "@/slices";
import { asText, isFilled, type Content } from "@prismicio/client";
import { SliceZone, type SliceComponentType } from "@prismicio/react";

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

    const { background_color, text_color, secondary_text_color } = page.data;

    const isBackgroundColorFilled = isFilled.color(background_color)
    const isTextColorFilled = isFilled.color(text_color)
    const isSecondaryTextColorFilled = isFilled.color(secondary_text_color)

    const isYuki = uid === "yuki-chiba-vn-style"
    const isTraiDep = uid === "trai-dep-lam-do-hoa"
    const hasNativeEditorial = page.data.slices.some(isNative)
    const hasCaseStudy = isTraiDep && !hasNativeEditorial
    const isVituralight = uid === "vituralight"
    const caseVideo = page.data.feature_media && "url" in page.data.feature_media ? page.data.feature_media.url : undefined
    const casePoster = page.data.thumbnail?.url || undefined
    const credits = hasCaseStudy ? caseCredits(page.data.slices) : []
    const slices = isYuki ? migrateYuki(page.data.slices) : page.data.slices
    const vituralightHero = isVituralight ? slices.find(s => s.variation === "default") : undefined
    // Group only the original Yuki links. Keep the article clip and wrap footage.
    const hasFeatures = slices.some(s => s.variation === "filmFeatures")
    const featureIndex = isYuki ? slices.findIndex(s => s.variation === "embedVideo" &&
        JSON.stringify(s.primary).includes("9oWrhPcUZ1Y")) : -1
    const retained = (slice: typeof slices[number]) => {
        if (slice.variation === "detail") {
            const rows = slice.primary.list_content
            return rows.length !== 1 || !["Cinematography Breakdown", "Featuring on Article"].includes(rows[0].title || "")
        }
        return !["instagramBlock", "embedVideo"].includes(slice.variation) ||
            !/DW1Vw3mD-Ti|Adv7hY3j-Kg/.test(JSON.stringify(slice.primary))
    }
    // Preserve the original zone and index for ordinary slice components that
    // rely on adjacent chapters or other entries in the same zone.
    const regularSlices = hasNativeEditorial ? Object.fromEntries(slices.flatMap((slice, index) => {
        if (isNative(slice)) return [];
        const Component = components[slice.slice_type] as SliceComponentType<typeof slice>;
        return Component ? [[slice.id, <Component key={slice.id} slice={slice} slices={slices} index={index} context={undefined}/>]] : [];
    })) : undefined;
    const wrapperStyle = {
        ...(isBackgroundColorFilled && { backgroundColor: background_color }),
        ...(isYuki && !isBackgroundColorFilled && { backgroundColor: "var(--background, #0b0c0c)" }),
        ...(isTextColorFilled && { color: text_color }),
        ...(isSecondaryTextColorFilled && { "--secondary-text-color": secondary_text_color }),
    } as React.CSSProperties;

    return (
        <MainLayout>
            <div
                className={uid === "aib-uap-pr38" ? detailStyle.aib : undefined}
                style={wrapperStyle}
            >
                <WorkdetailModule data={page} showSectionNav={!hasCaseStudy && !hasNativeEditorial}/>
                {hasNativeEditorial ? <EditorialStory slices={slices} regular={regularSlices}/> : hasCaseStudy ? <CaseStudy slices={page.data.slices} video={caseVideo || undefined} poster={casePoster} credits={credits.length ? <SliceZone slices={credits} components={components} /> : undefined}/> : isVituralight ? <>
                    {vituralightHero && <SliceZone slices={[vituralightHero]} components={components} />}
                    <VituralightStory slices={page.data.slices} />
                </> : <WorkDetailSliceWrapper>
                    {featureIndex < 0 ? <SliceZone slices={slices} components={components} /> : (
                        <>
                            <SliceZone slices={slices.slice(0,featureIndex).filter(retained)} components={components} />
                            {!hasFeatures && <FilmFeatures />}
                            <SliceZone slices={slices.slice(featureIndex+1).filter(retained)} components={components} />
                        </>
                    )}
                </WorkDetailSliceWrapper>}
                <div className={detailStyle.return}><a href="#project-top">Back to top ↑</a></div>
                <NextProjectModule projects={listProjects} current={page.id}/>
            </div>
            <PortfolioFooter />
        </MainLayout>
    )
}

export default WorkDetailPage

// Bridge the existing document until the editor supplies a native breakdown.
function migrateYuki<T extends { id: string; slice_type: string; variation?: string; primary: unknown }>(slices: T[]) {
    const native = slices.some(s => s.variation === "interactiveBreakdown")
    const old = slices.find(s => s.slice_type === "project_slice" &&
        ["instagramBlock", "embedVideo"].includes(s.variation || "") &&
        JSON.stringify(s.primary).includes("DW4BkbZkrsB"))
    if (!old && !native) return slices
    const hasEditorial = slices.some(s => s.variation === "editorialText")
    const hasDivider = slices.some(s => s.variation === "divider")
    return slices.flatMap((s): T[] => {
        if (s === old) {
            if (native) return []
            const gallery = { ...s, variation: "interactiveBreakdown", primary: yuki }
            if (hasEditorial) return [gallery]
            // Preview the original layout only while the legacy embed is in use.
            const note = { ...s, id: s.id + "-note", variation: "editorialText", primary: directorNote }
            const rule = (side: string) => ({
                ...s, id: s.id + side, variation: "divider", primary: { spacing: "None" }
            })
            return hasDivider ? [gallery, note] : [gallery, rule("-before"), note, rule("-after")]
        }
        if (s.variation !== "detail") return [s]
        const data = s.primary as { big_title?: string; list_content?: {title?: string; description?: unknown[]}[] }
        const legacy = (title?: string) => /^VFX Breakdown & Art Development$/i.test(title?.trim() || "")
        const rows = data.list_content?.filter(row => !legacy(row.title) || row.description?.length)
        if (!legacy(data.big_title) && rows?.length === data.list_content?.length) return [s]
        const big_title = legacy(data.big_title) ? null : data.big_title
        return big_title || rows?.length ? [{...s, primary: {...data, big_title, list_content: rows}}] : []
    })
}

// Use the same native Credits detail slice as every other work detail page.
// Until the staged CMS credits are published, map existing legacy credit rows
// into that same slice so the credits remain visible throughout deployment.
function caseCredits(slices: Content.ProjectDocument["data"]["slices"]) {
    const standard = slices.filter(s => s.slice_type === "project_slice" && s.variation === "detail" && s.primary.big_title?.trim() === "Credits");
    if (standard.length) return standard;
    const legacy = slices.find(s =>
        s.slice_type === "project_slice" && s.variation === "detail" && s.primary.big_title?.trim() === "Case Study — Response & Credits");
    if (!legacy || legacy.slice_type !== "project_slice" || legacy.variation !== "detail") return [];
    const rows = legacy.primary.list_content.filter(row => ["Project credits", "Showcase credits"].includes(row.title || ""));
    const list_content = rows.flatMap(row => asText(row.description, "\n").split("\n").flatMap(line => {
        const at = line.indexOf(":");
        if (at < 0) return [];
        const role = line.slice(0, at).trim();
        const name = line.slice(at + 1).trim();
        const title = row.title === "Showcase credits" && !role.startsWith("Showcase") ? "Showcase / " + role : role;
        return [{title, description: [{type: "paragraph" as const, text: name, spans: []}]}];
    }));
    return list_content.length ? [{...legacy, id: legacy.id + "-native-credits", primary: {...legacy.primary, big_title: "Credits", list_content}}] : [];
}

