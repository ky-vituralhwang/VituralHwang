"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useDesktopMatch } from "@/hooks/useMediaQuery";
import style from "./style.module.scss";

export default function ProjectItem({ data }: { data: any }) {
  const {
    url,
    data: { title, thumbnail, feature_media, home_contribution, role },
  } = data.project;
  const contribution =
    home_contribution?.trim() ||
    (Array.isArray(role)
      ? role
          .map((block) => block.text?.trim())
          .filter(Boolean)
          .join(" · ")
      : "");
  const src = feature_media?.url;
  const item = useRef<HTMLAnchorElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const desktop = useDesktopMatch();

  useEffect(() => {
    const clip = video.current;
    if (!src || !clip || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!clip.hasAttribute("src")) clip.src = src;
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(clip);
    return () => observer.disconnect();
  }, [src]);

  useGSAP(
    () => {
      const card = item.current!;
      const clip = video.current;
      let active = false;
      let timer: ReturnType<typeof setTimeout>;
      const still = () => card.removeAttribute("data-playing");
      const playing = () => {
        if (active) card.setAttribute("data-playing", "true");
      };
      const reveal = (show: boolean) => {
        if (show === active) return;
        active = show;
        clearTimeout(timer);
        gsap.to(content.current, {
          autoAlpha: show ? 1 : 0,
          xPercent: show ? 0 : 15,
          duration: show ? 0.8 : 0.3,
          ease: show ? "expo.out" : "expo.in",
          overwrite: true,
        });
        if (!clip || !src) return;
        if (show) {
          if (!clip.hasAttribute("src")) clip.src = src;
          clip.currentTime = 0;
          clip.play().then(playing).catch(() => {
            if (clip.paused) still();
          });
        } else {
          still();
          timer = setTimeout(() => {
            clip.pause();
            clip.currentTime = 0;
          }, 500);
        }
      };
      gsap.set(content.current, { autoAlpha: 0, xPercent: 15 });
      clip?.addEventListener("playing", playing);
      clip?.addEventListener("error", still);
      const enter = () => reveal(true);
      const leave = () => reveal(false);
      const focus = () => {
        if (card.matches(":focus-visible")) enter();
      };
      if (desktop && !window.matchMedia("(hover: none)").matches) {
        card.addEventListener("mouseenter", enter);
        card.addEventListener("mouseleave", leave);
        card.addEventListener("focus", focus);
        card.addEventListener("blur", leave);
        if (card.matches(":hover")) enter();
      } else if (desktop !== null && desktop !== undefined) {
        ScrollTrigger.create({
          trigger: card,
          start: "top center+=30%",
          end: "bottom center-=20%",
          onToggle: (self) => reveal(self.isActive),
        });
      }
      return () => {
        clearTimeout(timer);
        active = false;
        if (content.current) gsap.killTweensOf(content.current);
        clip?.removeEventListener("playing", playing);
        clip?.removeEventListener("error", still);
        clip?.pause();
        still();
        card.removeEventListener("mouseenter", enter);
        card.removeEventListener("mouseleave", leave);
        card.removeEventListener("focus", focus);
        card.removeEventListener("blur", leave);
      };
    },
    { scope: item, dependencies: [desktop, src], revertOnUpdate: true },
  );

  const dims = thumbnail?.dimensions;
  return (
    <Link
      href={url}
      ref={item}
      className={style.projectItem}
      aria-label={[title, contribution, "View project"]
        .filter(Boolean)
        .join(" · ")}
      style={{
        aspectRatio:
          data.aspect_ratio ||
          (dims?.height ? dims.width / dims.height : 16 / 9),
      }}
    >
      <div className={style.projectItem__bg}>
        {thumbnail?.url && (
          <img
            loading="lazy"
            decoding="async"
            src={thumbnail.url}
            alt={thumbnail.alt || ""}
            className={style.projectItem__img}
          />
        )}
        {src && (
          <video
            key={src}
            muted
            playsInline
            loop
            preload="metadata"
            ref={video}
            className={style.projectItem__video}
          />
        )}
      </div>
      <div className={style.projectItem__content} ref={content}>
        <div>
          <div className={style.projectItem__content__title}>{title}</div>
          {contribution && (
            <div className={style.projectItem__content__sub}>
              {contribution}
            </div>
          )}
        </div>
        <span>View project ↗</span>
      </div>
    </Link>
  );
}
