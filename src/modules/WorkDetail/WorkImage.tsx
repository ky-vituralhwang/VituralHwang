"use client";

import { getImageProps } from "next/image";
import { useCallback, useState, type CSSProperties } from "react";

type Props = {
  src: string;
  alt: string;
  sizes: string;
  width?: number;
  height?: number;
  className?: string;
  style?: CSSProperties;
  cover?: boolean;
  thumbnail?: boolean;
  fill?: boolean;
  fallbackLabel?: string;
  preview?: string;
  onThumbnail?: (src: string, resolved: string) => void;
};

// Only reuse the exact thumbnail the browser already decoded for this slide.
// A late response from a different slide cannot replace the selected preview.
export function useThumbnails() {
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const remember = useCallback((src: string, resolved: string) => {
    setPreviews(old => old[src] === resolved ? old : {...old, [src]: resolved});
  }, []);
  return {previews, remember};
}

const small = [80, 120, 160, 200, 256, 320, 400, 512];
const large = [384, 480, 640, 768, 960, 1080, 1280, 1440, 1696, 1920, 2240, 2560, 3200];

// Size the existing Prismic edit, preserving its crop and aspect ratio.
function variants(src: string, thumbnail: boolean, width?: number) {
  if (!src.startsWith("https://images.prismic.io/")) return;
  const url = new URL(src);
  if (!/\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname) || url.searchParams.has("s")) return;
  const params = url.searchParams;
  const w = Number(params.get("w")), h = Number(params.get("h"));
  if (h && !w) return;
  const widths = thumbnail ? small : large;
  const max = Math.min(width || Infinity, w || Infinity, widths[widths.length - 1]);
  const candidates = [...widths.filter(n => n < max), max];
  params.set("auto", "format,compress");
  params.delete("dpr");
  if (!params.has("fit") && !h) params.set("fit", "max");
  if (thumbnail) params.set("q", "74");
  const variant = (size: number) => {
    params.set("w", String(size));
    if (h) params.set("h", String(Math.max(1, Math.round(size * h / w))));
    return url.href;
  };
  return {
    srcSet: candidates.map(n => variant(n) + " " + n + "w").join(", "),
    src: variant(Math.min(max, thumbnail ? 200 : 1280))
  };
}

// Reset recovery when a carousel changes its source, including rapid navigation.
export default function WorkImage(props: Props) {
  return <Asset key={props.src} {...props}/>;
}

function Asset({src, alt, sizes, width, height, className, style, cover, thumbnail, fill, fallbackLabel, preview, onThumbnail}: Props) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const ready = useCallback((node: HTMLImageElement) => {
    if (onThumbnail) onThumbnail(src, node.currentSrc);
    else if (preview) setLoaded(true);
  }, [src, preview, onThumbnail]);
  const fail = useCallback(() => {
    setAttempt(current => current === attempt ? attempt + 1 : current);
  }, [attempt]);
  const checkInitialLoad = useCallback((node: HTMLImageElement | null) => {
    // A server-rendered image can fail before React attaches its error handler.
    if (!node?.complete || !node.currentSrc) return;
    if (node.naturalWidth) ready(node);
    else fail();
  }, [ready, fail]);
  const resized = variants(src, !!thumbnail, width);
  const lastAttempt = resized ? 2 : 1;
  const layout: CSSProperties = fill ? {position:"absolute", inset:0, width:"100%", height:"100%", ...style} : {...style};
  if (attempt > lastAttempt) {
    if (preview) {
      // eslint-disable-next-line @next/next/no-img-element
      return <img className={className} alt={alt} style={layout} src={preview}/>;
    }
    return <span className={className} role={alt ? "img" : undefined} aria-label={alt || undefined}>
      {fallbackLabel || alt}
    </span>;
  }

  let source: {src:string; srcSet?:string} = {src};
  if (resized && attempt === 0) source = resized;
  if (resized && attempt === 1) {
    // A failed CDN request gets a separate route via the site's image optimizer.
    // The final attempt uses the original CMS URL (often already cached).
    const {props} = getImageProps({src, alt, fill:true, sizes});
    source = {src:props.src, srcSet:props.srcSet};
  }
  if (preview && !loaded) {
    layout.backgroundImage = "url(" + JSON.stringify(preview) + ")";
    layout.backgroundSize = "var(--gallery-fit, contain)";
    layout.backgroundPosition = "center";
    layout.backgroundRepeat = "no-repeat";
  }
  // Native srcset lets us bound thumbnail widths independently of the Next.js device list.
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={attempt} className={className} alt={alt} width={width} height={height}
    style={layout}
    loading={cover ? "eager" : "lazy"} fetchPriority={cover ? "high" : thumbnail ? "low" : "auto"}
    decoding="async" sizes={source.srcSet ? sizes : undefined} srcSet={source.srcSet} src={source.src}
    onError={fail} onLoad={event => ready(event.currentTarget)}
    ref={checkInitialLoad}/>;
}
