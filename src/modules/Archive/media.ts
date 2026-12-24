import legacy from "./legacy.json";

type Input = {
  content_type?: string | null;
  external_url?: string | null;
  aspect_ratio?: string | null;
  role?: string | null;
  display_mode?: string | null;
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
  provider?: string;
  embed?: string;
  role?: string;
  direct?: boolean;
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
export function externalSource(raw: string) {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    return null;
  const host = url.hostname;
  const path = url.pathname;
  let provider = "External";
  let embed = "";
  if (["instagram.com", "www.instagram.com"].includes(host)) {
    provider = "Instagram";
    const match = path.match(/^\/(p|reel|tv)\/([A-Za-z0-9_-]+)\/?$/);
    if (match)
      embed =
        "https://www.instagram.com/" + match[1] + "/" + match[2] + "/embed/";
  } else if (
    ["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)
  ) {
    provider = "Vimeo";
    const match =
      path.match(/^\/(?:video\/)?(\d+)(?:\/([A-Za-z0-9]+))?\/?$/) ||
      path.match(/^\/(?:channels\/[^/]+|groups\/[^/]+\/videos)\/(\d+)\/?$/);
    if (match) {
      const player = new URL("https://player.vimeo.com/video/" + match[1]);
      const hash = match[2] || url.searchParams.get("h");
      if (hash && /^[A-Za-z0-9]+$/.test(hash))
        player.searchParams.set("h", hash);
      embed = player.href;
    }
  } else if (
    [
      "facebook.com",
      "www.facebook.com",
      "m.facebook.com",
      "fb.watch",
      "fb.com",
      "www.fb.com",
    ].includes(host)
  ) {
    provider = "Facebook";
    const video =
      /\/(?:videos|reel)\/[^/]+/.test(path) ||
      (path === "/watch/" && url.searchParams.has("v")) ||
      (path === "/watch" && url.searchParams.has("v"));
    const post =
      /\/posts\/[^/]+/.test(path) || /\/(?:permalink|story)\.php$/.test(path);
    if (host.endsWith("facebook.com") && (video || post)) {
      const player = new URL(
        "https://www.facebook.com/plugins/" +
          (video ? "video.php" : "post.php"),
      );
      player.searchParams.set("href", url.href);
      if (video) player.searchParams.set("show_text", "false");
      embed = player.href;
    }
  }
  return { url: url.href, provider, embed };
}
function normalizeExternal(row: Input, index: number): Entry[] {
  const source = externalSource(row.external_url || "");
  if (!source) return [];
  const poster = row.poster?.url || "";
  const d = row.poster?.dimensions;
  const ratios: Record<string, number> = {
    "16:9": 16 / 9,
    "4:5": 4 / 5,
    "1:1": 1,
    "9:16": 9 / 16,
  };
  const original =
    d?.width && d.height
      ? d.width / d.height
      : source.provider === "Instagram"
        ? 4 / 5
        : 16 / 9;
  const title = row.title?.trim() || "";
  return [
    {
      ...source,
      id: index + "-external-" + source.url,
      video: false,
      poster,
      ratio: ratios[row.aspect_ratio || ""] || original,
      title,
      caption: row.caption?.trim() || "",
      category: row.category?.trim() || "External Projects",
      year: row.year ? String(row.year) : "",
      collection: row.collection?.trim() || "",
      featured: row.featured ?? false,
      role: row.role?.trim() || "",
      direct: row.display_mode === "Open original",
      alt: title || source.provider + " project " + (index + 1),
    },
  ];
}
export function normalizeEntry(row: Input, index: number): Entry[] {
  if (row.content_type === "External Project")
    return normalizeExternal(row, index);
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
