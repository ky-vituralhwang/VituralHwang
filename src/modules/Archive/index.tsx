"use client";
import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { thumb, type Entry } from "./media";
import style from "./style.module.scss";

const batch = 12;
const icons = {
  Gallery: "M1 1h7v7H1zM10 1h7v10h-7zM1 10h7v7H1zM10 13h7v4h-7z",
  Index:
    "M1 1h4v4H1zM7 1h4v4H7zM13 1h4v4h-4zM1 7h4v4H1zM7 7h4v4H7zM13 7h4v4h-4zM1 13h4v4H1zM7 13h4v4H7zM13 13h4v4h-4z",
  Featured:
    "M9 1l2.2 5 5.4.6-4 3.7 1.1 5.5-4.7-2.8-4.7 2.8 1.1-5.5-4-3.7 5.4-.6z",
  Shuffle:
    "M1 4h3c4 0 5 10 10 10h3m-3-3 3 3-3 3M1 14h3c4 0 5-10 10-10h3m-3-3 3 3-3 3",
  Select: "M4 7l5 5 5-5",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}
function ExternalViewer({ x }: { x: Entry }) {
  const [failed, setFailed] = useState(false);
  return x.embed && !x.direct && !failed ? (
    <div className="external-viewer">
      <iframe
        src={x.embed}
        title={x.alt}
        allow="fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        onError={() => setFailed(true)}
      />
      <a href={x.url} target="_blank" rel="noopener noreferrer">
        Can&apos;t view this embed? Open on {x.provider} ↗
      </a>
    </div>
  ) : (
    <a
      className="external-fallback"
      href={x.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {x.poster && <img src={x.poster} alt={x.alt} />}
      <span>Open on {x.provider} ↗</span>
    </a>
  );
}
function Viewer({
  rows,
  start,
  close,
}: {
  rows: Entry[];
  start: number;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState(start),
    x = rows[n];
  const [failed, setFailed] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const root = document.documentElement,
      old = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      el.close();
      root.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      data-lenis-prevent=""
      className="lightbox"
      aria-label="Artwork viewer"
      onCancel={close}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "VIDEO") return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          setN(
            Math.max(
              0,
              Math.min(rows.length - 1, n + (e.key === "ArrowLeft" ? -1 : 1)),
            ),
          );
        }
      }}
    >
      <div className="light-top">
        <span aria-live="polite">
          {n + 1} / {rows.length}
        </span>
        <span id="light-collection">{x.collection}</span>
        <button className="close" aria-label="Close viewer" onClick={close}>
          ×
        </button>
      </div>
      <div className="light-main">
        <button
          aria-label="Previous artwork"
          className="light-arrow"
          disabled={!n}
          onClick={() => setN(n - 1)}
        >
          ‹
        </button>
        <div id="light-media" key={x.id}>
          {failed === x.id ? (
            <span>Media unavailable. Try opening the original.</span>
          ) : x.provider ? (
            <ExternalViewer x={x} />
          ) : x.video ? (
            <video
              controls
              playsInline
              muted
              preload="metadata"
              poster={x.poster || undefined}
              src={x.url}
              onError={() => setFailed(x.id)}
              aria-label={x.alt}
            />
          ) : (
            <img src={x.url} alt={x.alt} onError={() => setFailed(x.id)} />
          )}
        </div>
        <button
          aria-label="Next artwork"
          className="light-arrow"
          disabled={n === rows.length - 1}
          onClick={() => setN(n + 1)}
        >
          ›
        </button>
      </div>
      <div className="light-bottom">
        <div>
          {x.title && <h2>{x.title}</h2>}
          {x.caption && <p>{x.caption}</p>}
          <span id="light-meta">
            {[x.provider, x.role, x.category, x.year]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
        <a href={x.url} target="_blank" rel="noopener noreferrer">
          Open original
        </a>
      </div>
    </dialog>
  );
}
function HoverVideo({ url }: { url: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // Mount only on hover; stop playback as soon as the preview unmounts.
    video.muted = true;
    video.src = url;
    video.play().catch(() => setPlaying(false));
    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [url]);
  return (
    <video
      ref={ref}
      className={"hover-preview" + (playing ? " is-playing" : "")}
      muted
      playsInline
      loop
      preload="none"
      aria-hidden="true"
      onPlaying={() => setPlaying(true)}
      onError={() => setPlaying(false)}
    />
  );
}
function Thumbnail({
  x,
  dense,
  preview,
}: {
  x: Entry;
  dense: boolean;
  preview: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const sizes = dense
    ? "(max-width:740px) 34vw, (max-width:1050px) 25vw, 20vw"
    : "(max-width:390px) 100vw, (max-width:740px) 50vw, 33vw";
  return (
    <>
      {x.poster && !broken ? (
        <img
          src={thumb(x.poster, 720)}
          srcSet={
            x.poster.startsWith("https://images.prismic.io/")
              ? [320, 480, 720, 960]
                  .map((w) => thumb(x.poster, w) + " " + w + "w")
                  .join(", ")
              : undefined
          }
          sizes={sizes}
          loading="lazy"
          decoding="async"
          alt={x.alt}
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="no-poster">
          {x.provider
            ? "Open on " + x.provider
            : x.video
              ? "Open video"
              : "Open image"}
        </span>
      )}
      {preview && x.video && !x.provider && <HoverVideo url={x.url} />}
      {(x.video || x.provider) && (
        <span className="play" aria-hidden="true">
          {x.provider ? "↗" : "▶"}
        </span>
      )}
      {x.featured && (
        <span className="item-mark" aria-label="Featured">
          ★
        </span>
      )}
    </>
  );
}
export default function ArchiveModule({ items }: { items: Entry[] }) {
  const [order, setOrder] = useState<Entry[] | null>(null),
    [category, setCategory] = useState(""),
    [kind, setKind] = useState(""),
    [collection, setCollection] = useState(""),
    [year, setYear] = useState(""),
    [featured, setFeatured] = useState(false),
    [dense, setDense] = useState(false),
    [limit, setLimit] = useState(batch),
    [active, setActive] = useState<number | null>(null),
    [hovered, setHovered] = useState<string | null>(null);
  useEffect(() => {
    const stop = () => setHovered(null);
    window.addEventListener("blur", stop);
    return () => window.removeEventListener("blur", stop);
  }, []);
  const options = (field: "category" | "collection" | "year") =>
    Array.from(new Set(items.map((x) => x[field]).filter(Boolean))).sort();
  const rows = (order ?? items).filter(
    (x) =>
      (!kind || (kind === "Projects" ? !!x.provider : !x.provider)) &&
      (!category || category === x.category) &&
      (!collection || collection === x.collection) &&
      (!year || year === x.year) &&
      (!featured || x.featured),
  );
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = grid.current!;
    if (dense || typeof ResizeObserver === "undefined") return;
    const cards = Array.from(node.children) as HTMLElement[];
    const heights = cards.map((el) =>
      Math.ceil(el.getBoundingClientRect().height),
    );
    node.style.gridAutoRows = "1px";
    cards.forEach((el, i) => {
      el.style.gridRowEnd = "span " + heights[i];
    });
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        el.style.gridRowEnd =
          "span " + Math.ceil(el.getBoundingClientRect().height);
      }
    });
    for (const child of Array.from(node.children)) observer.observe(child);
    return () => {
      observer.disconnect();
      node.style.gridAutoRows = "";
      cards.forEach((el) => {
        el.style.gridRowEnd = "";
      });
    };
  }, [dense, limit, category, kind, collection, year, featured, order, items]);
  function clear() {
    setCategory("");
    setKind("");
    setCollection("");
    setYear("");
    setFeatured(false);
    setLimit(batch);
  }
  function shuffle() {
    const arr = [...(order ?? items)];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setOrder(arr);
    setLimit(batch);
  }
  const reset = kind || category || collection || year || featured;
  return (
    <section className={style.archive}>
      <header className="masthead">
        <div>
          <h1>
            Archive<span>.</span>
          </h1>
          <p>Studies, experiments &amp; things made along the way.</p>
        </div>
        <span className="count">{items.length} works &amp; fragments</span>
      </header>
      <section className="controls" aria-label="Archive controls">
        <div className="filters">
          {["", ...options("category")].map((c) => (
            <button
              className="category"
              key={c}
              aria-pressed={category === c}
              onClick={() => {
                setCategory(c);
                setLimit(batch);
              }}
            >
              {c || "All"}
            </button>
          ))}
        </div>
        <div className="toolbar">
          <div className="secondary-filters">
            <label className="select-shell">
              <select
                aria-label="Content type"
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value);
                  setLimit(batch);
                }}
              >
                <option value="">All types</option>
                <option value="Projects">Projects</option>
                <option value="Experiments">Experiments</option>
              </select>
              <Icon name="Select" />
            </label>
            {(["collection", "year"] as const).map((field) => {
              const choices = options(field);
              if (!choices.length) return null;
              return (
                <label key={field} className="select-shell">
                  <select
                    aria-label={field}
                    value={field === "year" ? year : collection}
                    onChange={(e) => {
                      (field === "year" ? setYear : setCollection)(
                        e.target.value,
                      );
                      setLimit(batch);
                    }}
                  >
                    <option value="">All {field}s</option>
                    {(field === "year" ? choices.reverse() : choices).map(
                      (v) => (
                        <option key={v}>{v}</option>
                      ),
                    )}
                  </select>
                  <Icon name="Select" />
                </label>
              );
            })}
            <button
              className="filter-button"
              aria-pressed={featured}
              onClick={() => {
                setFeatured(!featured);
                setLimit(batch);
              }}
            >
              <Icon name="Featured" />
              Featured
            </button>
            <button className="filter-button" onClick={shuffle}>
              <Icon name="Shuffle" />
              Shuffle
            </button>
          </div>
          <div className="view-switch" role="group" aria-label="Layout">
            {(["Gallery", "Index"] as const).map((v) => (
              <button
                key={v}
                aria-pressed={dense === (v === "Index")}
                onClick={() => setDense(v === "Index")}
              >
                <Icon name={v} />
                {v}
              </button>
            ))}
          </div>
        </div>
      </section>
      <div className="results-bar">
        <span role="status">
          {rows.length} {rows.length === 1 ? "work" : "works"}
        </span>
        {reset && (
          <button className="quiet" onClick={clear}>
            Clear filters
          </button>
        )}
        {order && (
          <button className="order-status" onClick={() => setOrder(null)}>
            Reset order
          </button>
        )}
      </div>
      <div ref={grid} className={"gallery-grid" + (dense ? " index-grid" : "")}>
        {rows.slice(0, limit).map((x, i) => (
          <article key={x.id} className="entry">
            <button
              className="entry-thumb"
              style={{ aspectRatio: dense ? "4/3" : String(x.ratio) }}
              aria-label={
                "View " +
                (x.provider ? "project" : x.video ? "video" : "image") +
                ": " +
                x.alt
              }
              onPointerEnter={(e) => {
                if (
                  x.video &&
                  !x.provider &&
                  active === null &&
                  e.pointerType === "mouse" &&
                  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ) {
                  setHovered(x.id);
                }
              }}
              onPointerLeave={() =>
                setHovered((id) => (id === x.id ? null : id))
              }
              onPointerCancel={() =>
                setHovered((id) => (id === x.id ? null : id))
              }
              onClick={() => {
                setHovered(null);
                if (x.direct)
                  window.open(x.url, "_blank", "noopener,noreferrer");
                else setActive(i);
              }}
            >
              <Thumbnail
                x={x}
                dense={dense}
                preview={hovered === x.id && active === null}
              />
            </button>
            <div className="entry-meta">
              <h2 className="entry-title">{x.title}</h2>
              <span
                className={"entry-type" + (x.provider ? " external-type" : "")}
              >
                {x.provider || (x.video ? "Motion" : "Still")}
              </span>
            </div>
            <div className="entry-sub">
              <span className="entry-cat">{x.category}</span>
              {x.year}
              {x.role && <span>{x.role}</span>}
              {x.collection && (
                <button
                  className="entry-collection"
                  onClick={() => {
                    clear();
                    setCollection(x.collection);
                  }}
                >
                  {x.collection}
                </button>
              )}
            </div>
            {x.caption && <p className="entry-caption">{x.caption}</p>}
          </article>
        ))}
      </div>
      {!rows.length ? (
        <div className="empty">
          <h2>No matching works.</h2>
          {reset && <button onClick={clear}>Clear filters</button>}
        </div>
      ) : (
        <div className="more-wrap">
          {rows.length > limit && (
            <button onClick={() => setLimit(limit + batch)}>Load more</button>
          )}
          <span>
            {Math.min(rows.length, limit)} of {rows.length} works
          </span>
        </div>
      )}
      {active !== null && (
        <Viewer rows={rows} start={active} close={() => setActive(null)} />
      )}
    </section>
  );
}
