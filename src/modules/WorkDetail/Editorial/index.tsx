import type { Content } from "@prismicio/client";
import { PrismicRichText } from "@prismicio/react";
import style from "./style.module.scss";

type Editorial = Content.ProjectSliceSliceEditorialText["primary"];
type Rule = Content.ProjectSliceSliceDivider["primary"];

export function EditorialText({ data }: { data: Editorial }) {
  const { heading, body, caption } = data;
  if (!heading && !body?.length && !caption) return null;
  return (
    <section className={style.editorial}>
      {heading && <h2>{heading}</h2>}
      <div className={style.content}>
        <PrismicRichText field={body} />
        {caption && <small>{caption}</small>}
      </div>
    </section>
  );
}

export function Divider({ spacing }: Rule) {
  return <hr className={style.divider} data-spacing={spacing || "None"} />;
}
