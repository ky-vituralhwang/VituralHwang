export const aspectRatios = ["Auto", "16:9", "9:16", "4:5", "1:1", "2.39:1"] as const;
export type VideoRatio = typeof aspectRatios[number];
export type VideoKind = "youtube" | "vimeo" | "direct" | "threads" | "instagram";

function urlFrom(value?: string) {
  try {
    const url = new URL(value?.trim() || "");
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch { return null; }
}

export function youtubeSource(value?: string) {
  const u = urlFrom(value);
  if (!u) return null;
  const isShort = u.pathname.startsWith("/shorts/");
  const id = u.hostname === "youtu.be" ? u.pathname.split("/")[1]
    : ["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(u.hostname)
      ? (isShort || u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : u.searchParams.get("v"))
      : null;
  return id && /^[\w-]{11}$/.test(id) ? { kind: "youtube" as const, url: u.href, id, isShort } : null;
}

export function threadsSource(value?: string) {
  const u = urlFrom(value);
  if (!u || !["threads.com","www.threads.com","threads.net","www.threads.net"].includes(u.hostname)) return null;
  const path = u.pathname.match(/^\/@[\w.]+\/post\/[\w-]+(?=\/|$)|^\/t\/[\w-]+(?=\/|$)/);
  return path ? { kind: "threads" as const, url: u.href, permalink: "https://www.threads.com" + path[0] } : null;
}

export function instagramSource(value?: string) {
  const u = urlFrom(value);
  if (!u || !["instagram.com", "www.instagram.com", "m.instagram.com"].includes(u.hostname)) return null;
  const path = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)(?:\/embed(?:\/captioned)?)?\/?$/);
  if (!path) return null;
  const permalink = `https://www.instagram.com/${path[1]}/${path[2]}/`;
  return {kind: "instagram" as const, url: permalink, permalink};
}

function vimeoSource(value?: string) {
  const u = urlFrom(value);
  if (!u || !["vimeo.com","www.vimeo.com","player.vimeo.com"].includes(u.hostname)) return null;
  const match = u.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
  if (!match) return null;
  const hash = u.searchParams.get("h") || match[2];
  const embed = new URL("https://player.vimeo.com/video/" + match[1]);
  if (hash) embed.searchParams.set("h", hash);
  embed.searchParams.set("autoplay", "1");
  return {kind:"vimeo" as const, url:u.href, embed:embed.href};
}

function directSource(value?: string) {
  const u = urlFrom(value);
  return u && /\.(mp4|webm|ogg|ogv|m4v)(?:$)/i.test(u.pathname)
    ? {kind:"direct" as const, url:u.href} : null;
}

export function videoSources(videoUrl?: string, threadsUrl?: string) {
  const main = youtubeSource(videoUrl) || vimeoSource(videoUrl) || directSource(videoUrl) || threadsSource(videoUrl) || instagramSource(videoUrl);
  const thread = threadsSource(threadsUrl);
  return [...(main ? [main] : []), ...(thread && main?.kind !== "threads" ? [thread] : [])];
}

export type VideoSource = ReturnType<typeof videoSources>[number];
export function resolveRatio(value: string | null | undefined, source: VideoSource): Exclude<VideoRatio,"Auto"> {
  const ratio = value?.trim();
  if (ratio && ratio !== "Auto" && aspectRatios.includes(ratio as VideoRatio)) return ratio as Exclude<VideoRatio,"Auto">;
  return source.kind === "youtube" && source.isShort ? "9:16" : "16:9";
}

export function videoLink(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "url" in value && typeof value.url === "string") return value.url;
  return undefined;
}

export function videoConfig(primary: unknown) {
  const p = (primary || {}) as Record<string, unknown>;
  return {
    heading: typeof p.heading === "string" && p.heading.trim() ? p.heading.trim() : "Watch the project.",
    videoUrl: videoLink(p.video_url),
    threadsUrl: videoLink(p.threads_url),
    ratio: typeof p.aspect_ratio === "string" ? p.aspect_ratio : "Auto",
    poster: videoLink(p.poster),
  };
}
