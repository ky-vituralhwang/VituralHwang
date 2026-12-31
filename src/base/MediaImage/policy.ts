// Single quality policy for portfolio artwork. The CDN performs at most one
// resize/encode; the original CMS edit remains the safe fallback.
export type MediaRequest = {
  src: string;
  sizes: string;
  width?: number;
  height?: number;
  thumbnail?: boolean;
  original?: boolean;
  // Only supply when the media is cropped to a known aspect ratio.
  coverRatio?: number;
  containRatio?: number;
};
export type ImageSource = {src: string; srcSet?: string; sizes?: string};
const mainWidths = [320,480,640,800,960,1280,1600,1920,2400,2560,2880,3200,3840,4096,5120,6144,7680];
const thumbWidths = [160,240,320,400,480,640,800,960,1280];
const numeric = (v: unknown) => {
  const n = typeof v === "number" || typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
};
export function assetDimensions(asset: unknown): {width?:number;height?:number} {
  if (!asset || typeof asset !== "object") return {};
  const a = asset as Record<string,unknown>;
  const d = a.dimensions && typeof a.dimensions === "object" ? a.dimensions as Record<string,unknown> : a;
  return {width:numeric(d.width),height:numeric(d.height)};
}
function cdnUrl(src: string) {
  try {
    const u = new URL(src);
    if (u.protocol === "https:" && u.hostname === "images.prismic.io" &&
        /\.(?:jpe?g|png|webp|avif)$/i.test(u.pathname) && !u.searchParams.has("s")) return u;
  } catch {}
}
function scaleSizes(sizes: string, factor: number) {
  // Scale only the length at the end of each sizes entry, never its media query.
  return sizes.split(",").map(entry => entry.trim()).filter(entry => entry !== "auto")
    .map(entry => entry.replace(/([\d.]+)(px|vw)$/,(_,n,unit)=>Math.ceil(Number(n)*factor)+unit)).join(", ") || "100vw";
}
export function displaySizes(request: MediaRequest) {
  const w = numeric(request.width), h = numeric(request.height);
  const crop = w && h && request.coverRatio ? Math.max(1,w/h/request.coverRatio) : w && h && request.containRatio ? Math.min(1,w/h/request.containRatio) : 1;
  // A deliberate sharpness margin for cinematic stills and fine graphics;
  // native srcset selection additionally accounts for device pixel ratio.
  return scaleSizes(request.sizes || "100vw", (request.thumbnail ? 1.15 : 1.5)*crop);
}
export function primarySource(request: MediaRequest): ImageSource {
  const {src,thumbnail,original} = request;
  const u = cdnUrl(src);
  if (!u || original) return {src};
  const p = u.searchParams;
  const existingW = numeric(p.get("w")), existingH = numeric(p.get("h"));
  // Preserve signed, height-only, or DPR-dependent edits exactly.
  if ((existingH && !existingW) || p.has("dpr")) return {src};
  p.set("auto","format");
  p.set("q",thumbnail ? "90" : "94");
  // Without dimensions, never guess a small resolution for the hero/active image.
  // Media-link fields do not always contain intrinsic dimensions.
  const sourceWidth = numeric(request.width) || existingW;
  if (!sourceWidth && !thumbnail) return {src:u.href};
  const cap = Math.floor(Math.min(sourceWidth || Infinity,existingW || Infinity,thumbnail ? 1280 : Infinity));
  if (cap < 1) return {src};
  const widths = (thumbnail ? thumbWidths : mainWidths).filter(w=>w<cap);
  widths.push(cap);
  if (!p.has("fit") && !existingH) p.set("fit","max");
  function variant(w:number) {
    p.set("w",String(w));
    if (existingH && existingW) p.set("h",String(Math.max(1,Math.round(existingH*w/existingW))));
    return u!.href;
  }
  return {srcSet:widths.map(w=>variant(w)+" "+w+"w").join(", "),sizes:displaySizes(request),src:variant(Math.min(cap,thumbnail?480:1920))};
}
export function canUseNextFallback(src:string) {
  return !!cdnUrl(src);
}
