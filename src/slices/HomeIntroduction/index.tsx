"use client";

import { useRef } from "react";
import Link from "next/link";
import { useUpdateEffect } from "react-haiku";
import { useLenis } from "@/base/Lenis";
import type { HomeIntroductionPrimary } from "../../../prismicio-types";
import styles from "./style.module.scss";

export function HomeIntroduction({ content }: { content: HomeIntroductionPrimary }) {
  const section = useRef<HTMLElement>(null);
  const lenis = useLenis();
  useUpdateEffect(() => {
    if (window.location.hash === "#summary" && section.current) {
      lenis?.scrollTo(section.current, { offset: -72 });
    }
  }, [lenis]);

  return (
    <section ref={section} id="summary" className={styles.introduction} data-slice-type="home_introduction">
      <div className={styles.identity}>
        {content.byline && <p className={styles.byline}>{content.byline}</p>}
        <h2>{content.title}{content.title_second && <span>{content.title_second}</span>}</h2>
      </div>
      <div className={styles.copy}>
        {content.description && <p className={styles.description}>{content.description}</p>}
        {content.focus && <p className={styles.focus}>{content.focus}</p>}
        {content.cta_label && <Link href="/about" className={styles.cta}>{content.cta_label} <span aria-hidden="true">↗</span></Link>}
      </div>
    </section>
  );
}

export default function HomeIntroductionSlice({ slice }: { slice: { primary: HomeIntroductionPrimary } }) {
  return <HomeIntroduction content={slice.primary} />;
}
