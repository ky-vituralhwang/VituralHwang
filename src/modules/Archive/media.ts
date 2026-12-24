import legacy from "./legacy.json";

type Input = {
  media?: {
    url?: string;
    id?: string;
    kind?: string;
    width?: number | string | null;
    height?: number | string | null;
    name?: string;
    alt?: string | null;
    text?: string | null;
    link_type?: string;
  };
  poster?: {
    url?: string | null;
    dimensions?: { width: number; height: number } | null;
  } | null;
  title?: string | null;
  caption?: string | null;
  category?: string | null;
  year?: number | null;
  collection?: string | null;
  featured?: boolean | null;
};
export type Entry = {
  id: string;
  url: string;
  video: boolean;
  poster: string;
  ratio: number;
  title: string;
  caption: string;
  category: string;
  year: string;
  collection: string;
  featured: boolean;
  alt: string;
};
const defaults: Record<string, Partial<Entry>> = legacy;
export function normalizeEntry(row: Input, index: number): Entry[] {
  const m = row.media;
  if (!m?.url || !/^https:\/\//i.test(m.url)) return [];
  const video = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(m.url);
  if (
    !video &&
    m.kind !== "image" &&
    !/\.(avif|webp|png|jpeg|jpg|gif|svg)(\?|$)/i.test(m.url)
  )
    return [];
  const fallback = defaults[m.id || ""] || {};
  const dimensions = row.poster?.dimensions;
  const ratio = video
    ? dimensions?.width && dimensions.height
      ? dimensions.width / dimensions.height
      : fallback.ratio
    : Number(m.width) / Number(m.height);
  const title = row.title?.trim() || m.text?.trim() || fallback.title || "";
  return [
    {
      id: index + "-" + (m.id || m.url),
      url: m.url,
      video,
      poster: video ? row.poster?.url || fallback.poster || "" : m.url,
      ratio: ratio && Number.isFinite(ratio) && ratio > 0 ? ratio : 16 / 9,
      title,
      caption: row.caption?.trim() || "",
      category:
        row.category?.trim() ||
        fallback.category ||
        (video ? "Motion" : "Visual Studies"),
      year: row.year ? String(row.year) : "",
      collection: row.collection?.trim() || fallback.collection || "",
      featured: row.featured ?? fallback.featured ?? false,
      alt:
        m.alt ||
        title ||
        "Archive " + (video ? "video" : "image") + " " + (index + 1),
    },
  ];
}
export function thumb(src: string, width: number) {
  if (!src.startsWith("https://images.prismic.io/")) return src;
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", "74");
  url.searchParams.set("auto", "format,compress");
  return url.href;
}
