"use client";
import { useEffect, useRef, useState } from "react";
import type { Content } from "@prismicio/client";
import "./production.scss";

function Clip({
  url,
  poster,
  label,
  fit = "cover",
}: {
  url?: string;
  poster: string;
  label: string;
  fit?: "cover" | "contain";
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v || !url) return;
    let visible = false,
      active = true;
    const sync = () => {
      if (!visible || document.hidden || paused) {
        v.pause();
        return;
      }
      if (!v.hasAttribute("src")) v.src = url;
      v.muted = true;
      v.play().catch((err) => {
        if (active && visible && !document.hidden && err.name !== "AbortError")
          setPaused(true);
      });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => {
      active = false;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      v.pause();
    };
  }, [url, paused]);
  return (
    <button
      type="button"
      className="media clip"
      aria-label={(paused ? "Play " : "Pause ") + label}
      onClick={() => setPaused(!paused)}
    >
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        poster={"/vituralight/" + poster + ".webp"}
        style={{ objectFit: fit }}
      />
      {paused && <span className="mini-play">▶</span>}
    </button>
  );
}
const defaults = [
  [
    "Arcan",
    "Arcan.mp4",
    "Production footage from the original VituraLight case study.",
  ],
  [
    "MVP study 01",
    "MVPCase_1.mp4",
    "Early footage from the minimum viable prototype.",
  ],
  [
    "MVP study 02",
    "MVPCase_2.mp4",
    "A further exploration from the prototype case study.",
  ],
  [
    "MVP study 03",
    "MVPCase_3.mp4",
    "Visual experimentation with the developing tool.",
  ],
  [
    "MVP study 04",
    "MVP_7_noslow.mp4",
    "An additional test from the MVP archive.",
  ],
  [
    "Arcan / Vsoul",
    "Arcan_Vsoul_1.mp4",
    "Footage from the Arcan / Vsoul case study.",
  ],
];
export default function VituralLightModule({
  data,
}: {
  data: Content.VirtuallightPageDocument["data"];
}) {
  const [current, setCurrent] = useState(0),
    [intro, setIntro] = useState(false),
    [image, setImage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  // Keep a study paired to its clip even if the editor moves a text block.
  const keys = [
    "8eeece85-ec69-4ba0-b389-b73dbdeedf05",
    "d4334c5d-7198-45fc-8845-ab539194eca8",
    "b256b08d-b339-462d-859b-d3e141ef1169",
    "1c414675-1a81-4cb7-a89c-7074e18809d0",
    "cab47386-0353-407d-b0e6-5302cf5586e3",
    "fec10d17-3059-46a1-802f-1417c34f9882",
    "727b1d60-e273-4f75-b2e0-c96631150703",
  ];
  const copy = data.slices.flatMap((slice) => {
    if (
      slice.slice_type !== "vituralight_slice" ||
      slice.variation !== "2Columns"
    )
      return [];
    return [
      {
        id: slice.id,
        title: slice.primary.title
          .map((b) => ("text" in b ? b.text : ""))
          .filter(Boolean),
        description: slice.primary.description
          .map((b) => ("text" in b ? b.text : ""))
          .join(" ")
          .trim(),
      },
    ];
  });
  // Some API versions do not preserve editor keys. The original layout has one legacy two-column block.
  const keyed = copy.some((block) =>
    keys.some((key) => block.id?.includes(key)),
  );
  const field = (index: number) =>
    keyed
      ? copy.find((block) => block.id?.includes(keys[index]))
      : copy.length === keys.length + 1
        ? copy[index === 0 ? 0 : index + 1]
        : undefined;
  const heroCopy = field(0);
  const heading = heroCopy?.title.length
    ? heroCopy.title
    : ["Light as a", "creative tool."];
  const studies = defaults.map(([name, f, desc], i) => {
    const entry = field(i + 1);
    return [
      entry?.title.join(" ").trim() || name,
      f,
      entry?.description || desc,
    ];
  });
  const [title, file, description] = studies[current];
  const step = (delta: number) =>
    setCurrent((i) => (i + delta + studies.length) % studies.length);
  const hero = intro ? "Intro.mp4" : "Arcan_Vsoul_1.mp4";
  const urls: string[] = [],
    images: string[] = [];
  const members: { name: string; description: string }[] = [];
  for (const slice of data.slices) {
    if (
      slice.slice_type === "vituralight_slice" &&
      slice.variation === "gridLayout"
    ) {
      for (const { media } of slice.primary.list_media) {
        if ("url" in media && media.url)
          (media.kind === "image" ? images : urls).push(media.url);
      }
    }
    if (slice.slice_type === "vituralight_recognized_potential") {
      for (const member of slice.primary.list_member)
        if (
          member.name &&
          member.description &&
          member.name !== "And other peers."
        )
          members.push({ name: member.name, description: member.description });
    }
  }
  const source = (filename: string) =>
    urls.find((url) => url.split("?")[0].endsWith(filename));
  return (
    <div className="vlProduction" id="top">
      <header className="page-nav">
        <a className="brand" href="#top">
          VituraLight<span className="mark"></span>
        </a>
        <nav aria-label="Sections">
          <a href="#overview">Overview</a>
          <a href="#workflow">Workflow</a>
          <a href="#practice">In practice</a>
          <a href="#development">Development</a>
        </nav>
        <a className="nav-contact" href="#contact">
          Contact
        </a>
      </header>
      <section className="hero" id="overview">
        <div className="hero-copy">
          <div>
            <p className="eyebrow">CREATIVE TECHNOLOGY / LIGHTING</p>
            <h1>
              {heading.map((line, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {i === heading.length - 1 && line.endsWith(".") ? (
                    <>
                      {line.slice(0, -1)}
                      <span className="accent">.</span>
                    </>
                  ) : (
                    line
                  )}
                </span>
              ))}
            </h1>
          </div>
          <div className="hero-intro">
            <p>
              {heroCopy?.description ||
                "A lighting visualization solution designed for real-world creative production."}
            </p>
            <span>Developed by Hoang Anh Ky</span>
            <button className="intro-link" onClick={() => setIntro(!intro)}>
              {intro ? "Watch production footage" : "Watch the introduction"}
            </button>
          </div>
        </div>
        <div className="hero-media">
          <Clip
            key={hero}
            url={source(hero)}
            poster={hero}
            label="VituraLight film"
          />
        </div>
      </section>
      <section className="section split" id="problem">
        <h2>
          Designed by a visual artist,
          <br />
          for visual artists.
        </h2>
        <div className="body-copy">
          <p>
            Lighting is part of the creative process, not just a technical step.
          </p>
          <p>
            VituraLight grew out of the need for a flexible, accessible way to
            visualize lighting during development, location recce and fast-paced
            shoots — without relying on a complex setup for every decision.
          </p>
        </div>
      </section>
      <section className="section" id="workflow">
        <div className="section-head">
          <h2>
            From idea
            <br />
            to the set.
          </h2>
          <p>
            Three stages where a more accessible lighting workflow can make room
            for experimentation.
          </p>
        </div>
        <div className="workflow-grid">
          <article>
            <Clip
              url={source("MVPCase_1.mp4")}
              poster="MVPCase_1.mp4"
              label="lighting exploration"
            />
            <h3>Pre-production</h3>
            <p>Explore lighting ideas during recce and visual development.</p>
          </article>
          <article>
            <Clip
              url={source("Arcan.mp4")}
              poster="Arcan.mp4"
              label="production footage"
            />
            <h3>On-set production</h3>
            <p>Adapt visual decisions to the pace and conditions of a shoot.</p>
          </article>
          <article>
            <Clip
              url={source("MVPCase_3.mp4")}
              poster="MVPCase_3.mp4"
              label="visual exploration"
            />
            <h3>Visual experimentation</h3>
            <p>Explore light, color and motion as creative material.</p>
          </article>
        </div>
      </section>
      <section className="section" id="practice">
        <div className="section-head">
          <h2>In practice.</h2>
          <p>
            A selection of footage from the MVP and early production
            explorations.
          </p>
        </div>

        <div className="showcase">
          <div className="showcase-main">
            <Clip
              key={file}
              url={source(file)}
              poster={file}
              label={title}
              fit="contain"
            />
          </div>
          <div className="showcase-info">
            <p className="eyebrow">FIELD STUDIES</p>
            <h3 aria-live="polite">{title}</h3>
            <p>{description}</p>
            <div className="study-tabs">
              {studies.map(([name], i) => (
                <button
                  key={studies[i][1]}
                  aria-pressed={i === current}
                  onClick={() => setCurrent(i)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="thumbs">
          {studies.map(([name, f], i) => (
            <button
              key={f}
              aria-label={"Select " + name}
              aria-pressed={i === current}
              onClick={() => setCurrent(i)}
            >
              <img loading="lazy" src={"/vituralight/" + f + ".webp"} alt="" />
            </button>
          ))}
        </div>
        <div className="pager">
          <button onClick={() => step(-1)}>Back</button>
          <span aria-live="polite">
            {current + 1} / {studies.length}
          </span>
          <button onClick={() => step(1)}>Next</button>
        </div>
      </section>
      <section className="section development" id="development">
        <div className="section-head">
          <h2>
            Built through
            <br />
            experimentation.
          </h2>
          <p>
            Behind VituraLight is an ongoing exploration of accessible
            light-mapping, hardware design and creative control.
          </p>
        </div>
        <div className="circuit-grid">
          {images.map((src, i) => (
            <button
              className="media"
              key={src}
              aria-label={"Enlarge circuit design " + (i + 1)}
              onClick={() => {
                setImage(src);
                dialog.current?.showModal();
              }}
            >
              <img
                src={src}
                loading="lazy"
                alt={"Circuit design study " + (i + 1)}
              />
            </button>
          ))}
        </div>
        <p className="caption">VituraLight · Circuit design studies</p>
      </section>
      <section className="section recognition split">
        <h2>
          Recognized by
          <br />
          creative peers.
        </h2>
        <div>
          <p className="muted">
            Early industry interest in VituraLight&apos;s practical potential.
          </p>
          {members.map((member) => (
            <div key={member.name} className="person">
              <strong>{member.name}</strong>
              <span>{member.description}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="section contact" id="contact">
        <p className="eyebrow">COLLABORATION</p>
        <h2>
          Let&apos;s work
          <br />
          with light<span className="accent">.</span>
        </h2>
        <div className="contact-row">
          <p>
            For creative projects, lighting exploration and production
            collaboration.
          </p>
          <a className="cta" href="mailto:vituralhwang@gmail.com">
            Get in touch
          </a>
        </div>
        <a className="email" href="mailto:vituralhwang@gmail.com">
          vituralhwang@gmail.com
        </a>
      </section>
      <div className="end">
        <a href="#top">Back to top ↑</a>
      </div>

      <dialog
        ref={dialog}
        aria-label="Circuit design"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <button onClick={() => dialog.current?.close()}>Close ×</button>
        {image && <img src={image} alt="Circuit design" />}
      </dialog>
    </div>
  );
}
