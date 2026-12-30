# Reusable editorial case studies — phase 1

Work Detail pages now support six independently editable variations of the existing shared Project Slice. A document using any of them opts in to the generic editorial renderer; documents without them continue on the existing paths. The renderer reads the CMS rather than a project UID, fixed chapter order, fixed copy, or fixed media inventory. Existing full-project video, Credits/detail, regular slices, and video/slide playback controls are reused.

| Variation | Purpose |
| --- | --- |
| Project Overview (editorialOverview) | Full-width or sidebar introduction, lead, body, optional metric |
| Editorial Chapter (editorialChapter) | Sidebar, stacked, split-heading or media-right chapter; optional divider, anchor and navigation label |
| Editorial Media (editorialMedia) | Hero, single media, equal pair, asymmetric pair, split media/text, evidence or expandable gallery; optional caption, crop, aspect ratio, fit, poster |
| Editorial Insight and Sequence (editorialInsight) | Text, cards, numbered sequence or metric |
| Editorial Call to Action (editorialCta) | Related project, product or external URL |
| Slide Presentation (slidePresentation) | Editor-managed slide catalog with stable slide keys, chapter groups and selected/full-deck views |

## Composition
- Place overview and video first when useful. Place a chapter, then as many Editorial Media or Editorial Insight slices as it needs. Consecutive media/insight slices belong to that chapter; a new chapter or another ordinary slice ends the group. Media and insight can also appear independently. For a media-right chapter the first media block appears beside its copy.
- Set a unique anchor and nav label for any chapter that should be in the sticky navigation. A chapter with an empty nav label is not listed. Do not use duplicate anchors.
- For an original-slide reference, set the slide key in the media row. If there are multiple presentations, give each presentation a unique key and set the matching deck key in the media row. A slide image may be cropped for the editorial page, while the slide viewer shows the full original. Use Evidence or Expandable gallery for the focus viewer.
- Keep the existing Full Project Video slice for YouTube/Vimeo/Threads and its vertical/horizontal ratio controls. Use the existing detail slice for Credits. Use existing ordinary image/media components as before.
- Model and mock definitions live in ProjectSlice; no new custom type or per-project renderer is required for the new design. Six mock previews use synthetic examples. The previous project-specific fallback remains intentionally until the CMS migration has been proved.

## Offline migration plan
Fetch a fresh published editor-shape document with the complete content and exact version ID. This script constructs a reviewed replacement slice zone using the current source assets and approved copy, preserving all other document fields. It does not contact Prismic, update a draft, or publish. Keep the original snapshot (including legacy hidden slides and text rows) for rollback, and revalidate the release version before writing.

Run from repo root:
    node scripts/prepare-editorial-migration.cjs source.json plan.json
    node scripts/test-editorial-migration.cjs vituralight-source.json trai-dep-source.json

The first plan translates VituraLight's 13 slices to 10, retaining the current hero. The second translates Trai Đẹp Làm Đồ Họa's 17 slices to 21, retaining its Full Project Video and existing Credits component. It carries all 37 original slides (16 selected) into the presentation catalog, preserving asset references. The product page at /vituralight is out of scope.

## Phase 2 — migration and rollout
1. Review the branch; generate all six Slice Machine thumbnails and confirm the standalone simulator previews.
2. Verify the shared model in Slice Machine, push the schema before creating the migration release. Do not publish before a compatible frontend is deployed.
3. Compare the migrated pages with the live production pages at desktop and mobile sizes, including crop, videos, keyboard/wheel navigation, zoom, close/focus, navigation links, regular slices, related work, footer and legacy page rendering.
4. Stage only the two project documents in a dedicated release using the fresh versions. Review each in preview. Merge/deploy and publish after approval; preserve the previous versions for rollback.
5. Remove legacy UID-specific fallbacks only once both migrations are confirmed; keeping compatibility is deliberate in this phase.

Phase 1 checks: TypeScript, Sass, standalone mock server rendering, mixed chapter/ordinary slices, slide selection and IDs, and migration tests against both published documents. Full browser and production checks are reserved for phase 2.

### Phase 2 preparation status
- All six Slice Machine picker thumbnails are provided. They use synthetic illustration data, not captures of the published projects. Regenerate with `node scripts/generate-editorial-thumbnails.cjs`.
- Migration plans have been validated against the two published editor-shape documents. The legacy rendering context is retained for ordinary slices; overview and CTA anchors preserve VituraLight deep links.
- Schema sync is still required in Slice Machine before staging either document. The new variations are additive; keep the existing 22 variations.
- TypeScript and offline rendering/migration checks pass. Actual desktop/mobile browser verification of the migrated pages, video playback and slide interactions is still pending. Do not interpret the thumbnail illustrations as browser screenshots.
- Do not publish the migration until the compatible frontend and both release previews have been verified. Retain the legacy fallback for rollback.

## Media Gallery
Use Media Gallery after a chapter (or by itself). The group accepts any mix of image and video assets. Optional title, caption and description belong to the active item; choose Below, Left or Right for its copy. No copy means the media takes the full width. Original uses a fixed shared frame for multi-item galleries (tallest asset when all dimensions are known, otherwise 16:9); single media retains its natural aspect ratio. Choose a preset or Custom width divided by height for an explicit frame. Contain is the default. Single media hides pagination and thumbnails. Inline navigation supports keyboard and swipe; no fullscreen or zoom control. Story clips autoplay muted when visible, with no playback control; reduced-motion users receive paused clips. Equal pair with Original/Contain uses proportional image columns at equal height when asset dimensions are available. Optional heading, introduction and destination link belong to the gallery as a whole.

Editorial Media now also supports Original and Custom ratios; Auto retains its previous behavior. Chapter navigation is hidden when fewer than two labels are provided.
