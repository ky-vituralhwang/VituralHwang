import { isFilled, type LinkToMediaField, type Content } from "@prismicio/client";
import WorkImage from "../WorkDetail/WorkImage";
import {assetDimensions} from "../../base/MediaImage/policy";
import css from "./style.module.scss";

type Settings = { ratio?: string | null; custom_ratio?: number | null };
export function aspect(data: Settings) {
  const [w,h] = (data.ratio || "").split(":").map(Number);
  const ratio = data.ratio === "Custom" ? data.custom_ratio : w / h;
  return ratio && Number.isFinite(ratio) && ratio > 0 ? ratio : 16/9;
}

type Project = Content.ProjectListingSliceDefaultPrimaryFeatureProjectsItem["project"];
export function projectCards(data: Settings & { project_1: Project; project_2?: Project; project_3?: Project }) {
  return [data.project_1,data.project_2,data.project_3].flatMap(project =>
    project && isFilled.contentRelationship(project) && !project.isBroken && project.url && project.data
      ? [{project, aspect_ratio: aspect(data)}] : []);
}

type MediaSettings = Settings & {
  media_1: LinkToMediaField; media_2?: LinkToMediaField; media_3?: LinkToMediaField;
  fit?: string | null; full_bleed?: boolean | null; gap?: number | null;
};
export function MediaGrid({data}: {data: MediaSettings}) {
  const files = [data.media_1,data.media_2,data.media_3].flatMap(file =>
    file && isFilled.linkToMedia(file) && (file.kind === "image" || /\.(mp4|webm|mov|m4v|ogv)(?:[?#]|$)/i.test(file.url)) ? [file] : []);
  if (!files.length) return null;
  return <div className={css.media} data-inset={data.full_bleed === false}
    style={{gap: Math.max(0,data.gap || 0)}}>
    {files.map((file,i) => <div key={i} style={{aspectRatio: aspect(data)}}>
      {file.kind === "image" ?
        <WorkImage fill {...assetDimensions(file)} coverRatio={data.fit === "Contain"?undefined:aspect(data)} sizes={`(max-width: 740px) 100vw, ${Math.ceil(100/files.length)}vw`} src={file.url} alt={file.name || ""} style={{objectFit:data.fit === "Contain" ? "contain" : "cover"}}/> :
        <video muted autoPlay loop playsInline preload="metadata" src={file.url} style={{objectFit:data.fit === "Contain" ? "contain" : "cover"}}/>}
    </div>)}
  </div>;
}
