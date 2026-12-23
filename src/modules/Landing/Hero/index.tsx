import Image from "next/image";
import Link from "next/link";
import { Content, isFilled } from "@prismicio/client";
import s from "./style.module.scss";

type HeroData = Content.LandingPageDocument["data"] & {
  client_name?: string | null;
  intro?: string | null;
};

export default function LandingHero({data}: {data: HeroData}) {
  const {client_name, intro, profile_link_url, label_big_text, image_under_title: image} = data;
  const profile = isFilled.link(profile_link_url) && profile_link_url.url;
  return (
    <section className={s.hero}>
      <div className={s.brand}>
        <strong>Hoang Anh Ky</strong>
        <Link href={profile || "/about"}>About me</Link>
      </div>
      <div className={s.intro}>
        <div>
          <small>{client_name ? "Selected work for " + client_name : "Selected work"}</small>
          <h1>{label_big_text || "Hoang Anh Ky"}</h1>
        </div>
        {intro && <p>{intro}</p>}
      </div>
      {isFilled.image(image) && <Image unoptimized src={image.url} alt={image.alt || ""} {...image.dimensions} />}
    </section>
  );
}
