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
  poster?: string;
  label: string;
  fit?: "cover" | "contain";
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || !url) return;
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden) {
        v.pause();
        return;
      }
      if (!v.hasAttribute("src")) v.src = url;
      v.muted = true;
      // A blocked autoplay must not introduce a control or interrupt the layout.
      v.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      v.pause();
    };
  }, [url]);
  return (
    <div className="media clip">
      <video
        ref={ref}
        aria-label={label}
        muted
        loop
        playsInline
        preload="none"
        poster={poster}
        style={{ objectFit: fit }}
      />
    </div>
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
  preview = false,
}: {
  data: Pick<Content.VirtuallightPageDocument["data"], "slices">;
  preview?: boolean;
}) {
  const [image, setImage] = useState("");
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
  const hero = "Intro.mp4";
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
  const legacyMedia = (filename: string) => ({
    url: source(filename),
    poster: "/vituralight/" + filename + ".webp",
  });
  const lines = (value: import("@prismicio/client").RichTextField) =>
    (value || []).flatMap((block) =>
      "text" in block && block.text ? [block.text] : [],
    );
  const mediaURL = (field: import("@prismicio/client").LinkToMediaField) =>
    field && "url" in field ? field.url : undefined;
  const posterURL = (
    field: import("@prismicio/client").ImageField,
    video?: string,
  ) => {
    if (field?.url) return field.url;
    const known = ["Intro.mp4", ...defaults.map(([, f]) => f)];
    const file = known.find((f) => video?.split("?")[0].endsWith(f));
    return file ? "/vituralight/" + file + ".webp" : undefined;
  };
  type Entry = {
    title: string;
    description: string;
    url?: string;
    poster?: string;
  };
  type Section = {
    kind:
      | "hero"
      | "overview"
      | "workflow"
      | "practice"
      | "development"
      | "recognition"
      | "contact";
    key: string;
    title: string[];
    description: string[];
    eyebrow?: string;
    attribution?: string;
    url?: string;
    poster?: string;
    entries?: Entry[];
    developmentMedia?: { src: string; video: boolean }[];
    caption?: string;
    members?: { name: string; description: string }[];
    email?: string;
    buttonLabel?: string;
  };
  const legacy: Section[] = [
    {
      kind: "hero",
      key: "hero",
      title: heading,
      description: [
        heroCopy?.description ||
          "A lighting visualization solution designed for real-world creative production.",
      ],
      eyebrow: "CREATIVE TECHNOLOGY / LIGHTING",
      attribution: "Developed by Hoang Anh Ky",
      ...legacyMedia(hero),
    },
    {
      kind: "overview",
      key: "overview",
      title: ["Designed by a visual artist,", "for visual artists."],
      description: [
        "Lighting is part of the creative process, not just a technical step.",
        "VituraLight grew out of the need for a flexible, accessible way to visualize lighting during development, location recce and fast-paced shoots — without relying on a complex setup for every decision.",
      ],
    },
    {
      kind: "workflow",
      key: "workflow",
      title: ["From idea", "to the set."],
      description: [
        "Three stages where a more accessible lighting workflow can make room for experimentation.",
      ],
      entries: [
        {
          title: "Pre-production",
          description:
            "Explore lighting ideas during recce and visual development.",
          ...legacyMedia("MVPCase_1.mp4"),
        },
        {
          title: "On-set production",
          description:
            "Adapt visual decisions to the pace and conditions of a shoot.",
          ...legacyMedia("Arcan.mp4"),
        },
        {
          title: "Visual experimentation",
          description: "Explore light, color and motion as creative material.",
          ...legacyMedia("MVPCase_3.mp4"),
        },
      ],
    },
    {
      kind: "practice",
      key: "practice",
      title: ["In practice."],
      description: [
        "A selection of footage from the MVP and early production explorations.",
      ],
      eyebrow: "FIELD STUDIES",
      entries: studies.map(([title, file, description]) => ({
        title,
        description,
        ...legacyMedia(file),
      })),
    },
    {
      kind: "development",
      key: "development",
      title: ["Built through", "experimentation."],
      description: [
        "Behind VituraLight is an ongoing exploration of accessible light-mapping, hardware design and creative control.",
      ],
      developmentMedia: images.map((src) => ({ src, video: false })),
      caption: "VituraLight · Circuit design studies",
    },
    {
      kind: "recognition",
      key: "recognition",
      title: ["Recognized by", "creative peers."],
      description: [
        "Early industry interest in VituraLight's practical potential.",
      ],
      members,
    },
    {
      kind: "contact",
      key: "contact",
      title: ["Let's work", "with light."],
      description: [
        "For creative projects, lighting exploration and production collaboration.",
      ],
      eyebrow: "COLLABORATION",
      email: "vituralhwang@gmail.com",
      buttonLabel: "Get in touch",
    },
  ];
  const entry = (e: {
    title: string | null;
    description: import("@prismicio/client").RichTextField;
    video: import("@prismicio/client").LinkToMediaField;
    poster: import("@prismicio/client").ImageField;
  }): Entry => {
    const url = mediaURL(e.video);
    return {
      title: e.title || "",
      description: lines(e.description).join(" "),
      url,
      poster: posterURL(e.poster, url),
    };
  };
  const sections: Section[] = data.slices.flatMap((slice): Section[] => {
    switch (slice.slice_type) {
      case "vituralight_hero": {
        const p = slice.primary,
          url = mediaURL(p.video);
        return [
          {
            kind: "hero",
            key: slice.id,
            title: lines(p.title),
            description: lines(p.description),
            eyebrow: p.eyebrow || "",
            attribution: p.attribution || "",
            url,
            poster: posterURL(p.poster, url),
          },
        ];
      }
      case "vituralight_overview":
        return [
          {
            kind: "overview",
            key: slice.id,
            title: lines(slice.primary.title),
            description: lines(slice.primary.description),
          },
        ];
      case "vituralight_workflow":
        return [
          {
            kind: "workflow",
            key: slice.id,
            title: lines(slice.primary.title),
            description: lines(slice.primary.description),
            entries: (slice.primary.entries || []).map(entry),
          },
        ];
      case "vituralight_field_studies":
        return [
          {
            kind: "practice",
            key: slice.id,
            title: lines(slice.primary.title),
            description: lines(slice.primary.description),
            eyebrow: slice.primary.eyebrow || "",
            entries: (slice.primary.entries || []).map(entry),
          },
        ];
      case "vituralight_development":
        return [
          {
            kind: "development",
            key: slice.id,
            title: lines(slice.primary.title),
            description: lines(slice.primary.description),
            developmentMedia: (slice.primary.images || []).flatMap(({ image }) => {
              if (!image || !("url" in image) || !image.url) return [];
              const video = image.kind === "video" ||
                /\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(image.url) ||
                /\.(mp4|webm|mov|m4v)$/i.test(image.name || "");
              return [{ src: image.url, video }];
            }),
            caption: slice.primary.caption || "",
          },
        ];
      case "vituralight_recognition":
        return [
          {
            kind: "recognition",
            key: slice.id,
            title: lines(slice.primary.title),
            description: lines(slice.primary.description),
            members: (slice.primary.members || []).map((m) => ({
              name: m.name || "",
              description: m.description || "",
            })),
          },
        ];
      case "vituralight_contact":
        return [
          {
            kind: "contact",
            key: slice.id,
            title: lines(slice.primary.title),
            description: lines(slice.primary.description),
            eyebrow: slice.primary.eyebrow || "",
            email: slice.primary.email || "",
            buttonLabel: slice.primary.button_label || "",
          },
        ];
      default:
        return [];
    }
  });
  const design = sections.length || preview ? sections : legacy;
  const titleLines = (value: string[], accent = false) =>
    value.map((line, i) => (
      <span key={i}>
        {i > 0 && <br />}
        {accent && i === value.length - 1 && line.endsWith(".") ? (
          <>
            {line.slice(0, -1)}
            <span className="accent">.</span>
          </>
        ) : (
          line
        )}
      </span>
    ));
  const descriptionText = (section: Section) => section.description.join(" ");
  const sectionID = (kind: Section["kind"]) =>
    kind === "hero" ? "overview" : kind === "overview" ? "problem" : kind;
  const has = (kind: Section["kind"]) => design.some((s) => s.kind === kind);
  const sectionHead = (section: Section) => (
    <div className="section-head">
      <h2>{titleLines(section.title)}</h2>
      <p>{descriptionText(section)}</p>
    </div>
  );
  return (
    <div className="vlProduction" id="top">
      {!preview && (
        <header className="page-nav">
          <a className="brand" href="#top">
            VituraLight<span className="mark"></span>
          </a>
          <nav aria-label="Sections">
            {has("hero") && <a href="#overview">Overview</a>}
            {has("workflow") && <a href="#workflow">Workflow</a>}
            {has("practice") && <a href="#practice">In practice</a>}
            {has("development") && <a href="#development">Development</a>}
          </nav>
          {has("contact") && (
            <a className="nav-contact" href="#contact">
              Contact
            </a>
          )}
        </header>
      )}
      {design.map((section, index) => {
        const id =
          design.findIndex((s) => s.kind === section.kind) === index
            ? sectionID(section.kind)
            : sectionID(section.kind) + "-" + index;
        switch (section.kind) {
          case "hero":
            return (
              <section key={section.key} className="hero" id={id}>
                <div className="hero-copy">
                  <div>
                    {section.eyebrow && (
                      <p className="eyebrow">{section.eyebrow}</p>
                    )}
                    <h1>{titleLines(section.title, true)}</h1>
                  </div>
                  <div className="hero-intro">
                    <p>{descriptionText(section)}</p>
                    {section.attribution && <span>{section.attribution}</span>}
                  </div>
                </div>
                <div className="hero-media">
                  <Clip
                    key={section.url}
                    url={section.url}
                    poster={section.poster}
                    label="VituraLight film"
                  />
                </div>
              </section>
            );
          case "overview":
            return (
              <section key={section.key} className="section split" id={id}>
                <h2>{titleLines(section.title)}</h2>
                <div className="body-copy">
                  {section.description.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </section>
            );
          case "workflow":
            return (
              <section key={section.key} className="section" id={id}>
                {sectionHead(section)}
                <div className="workflow-grid">
                  {section.entries?.map((e, i) => (
                    <article key={i}>
                      <Clip
                        key={e.url}
                        url={e.url}
                        poster={e.poster}
                        label={e.title}
                      />
                      <h3>{e.title}</h3>
                      <p>{e.description}</p>
                    </article>
                  ))}
                </div>
              </section>
            );
          case "practice":
            return (
              <FieldStudies
                key={section.key}
                id={id}
                heading={sectionHead(section)}
                eyebrow={section.eyebrow}
                entries={section.entries || []}
              />
            );
          case "development":
            return (
              <section
                key={section.key}
                className="section development"
                id={id}
              >
                {sectionHead(section)}
                <div className="circuit-grid">
                  {section.developmentMedia?.map(({ src, video }, i) => video ? (
                    <Clip
                      key={src + i}
                      url={src}
                      label={"Circuit design video " + (i + 1)}
                      fit="contain"
                    />
                  ) : (
                    <button
                      className="media"
                      key={i}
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
                {section.caption && (
                  <p className="caption">{section.caption}</p>
                )}
              </section>
            );
          case "recognition":
            return (
              <section
                key={section.key}
                className="section recognition split"
                id={id}
              >
                <h2>{titleLines(section.title)}</h2>
                <div>
                  <p className="muted">{descriptionText(section)}</p>
                  {section.members?.map((m, i) => (
                    <div key={i} className="person">
                      <strong>{m.name}</strong>
                      <span>{m.description}</span>
                    </div>
                  ))}
                </div>
              </section>
            );
          case "contact":
            return (
              <section key={section.key} className="section contact" id={id}>
                {section.eyebrow && (
                  <p className="eyebrow">{section.eyebrow}</p>
                )}
                <h2>{titleLines(section.title, true)}</h2>
                <div className="contact-row">
                  <p>{descriptionText(section)}</p>
                  {section.email && section.buttonLabel && (
                    <a className="cta" href={"mailto:" + section.email}>
                      {section.buttonLabel}
                    </a>
                  )}
                </div>
                {section.email && (
                  <a className="email" href={"mailto:" + section.email}>
                    {section.email}
                  </a>
                )}
              </section>
            );
        }
      })}
      {!preview && (
        <div className="end">
          <a href="#top">Back to top ↑</a>
        </div>
      )}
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

function FieldStudies({
  id,
  heading,
  eyebrow,
  entries,
}: {
  id: string;
  heading: React.ReactNode;
  eyebrow?: string;
  entries: {
    title: string;
    description: string;
    url?: string;
    poster?: string;
  }[];
}) {
  const [current, setCurrent] = useState(0);
  const active = Math.min(current, Math.max(0, entries.length - 1));
  const e = entries[active];
  const step = (delta: number) =>
    setCurrent((active + delta + entries.length) % entries.length);
  return (
    <section className="section" id={id}>
      {heading}
      {e && (
        <>
          <div className="showcase">
            <div className="showcase-main">
              <Clip
                key={e.url || active}
                url={e.url}
                poster={e.poster}
                label={e.title}
                fit="contain"
              />
            </div>
            <div className="showcase-info">
              {eyebrow && <p className="eyebrow">{eyebrow}</p>}
              <h3 aria-live="polite">{e.title}</h3>
              <p>{e.description}</p>
              <div className="study-tabs">
                {entries.map((item, i) => (
                  <button
                    key={i}
                    aria-pressed={i === active}
                    onClick={() => setCurrent(i)}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="thumbs">
            {entries.map((item, i) => (
              <button
                key={i}
                aria-label={"Select " + item.title}
                aria-pressed={i === active}
                onClick={() => setCurrent(i)}
              >
                {item.poster ? (
                  <img loading="lazy" src={item.poster} alt="" />
                ) : (
                  <span aria-hidden="true">▶</span>
                )}
              </button>
            ))}
          </div>
          <div className="pager">
            <button onClick={() => step(-1)} disabled={entries.length < 2}>
              Back
            </button>
            <span aria-live="polite">
              {active + 1} / {entries.length}
            </span>
            <button onClick={() => step(1)} disabled={entries.length < 2}>
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}
