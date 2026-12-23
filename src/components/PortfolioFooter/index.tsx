import { createClient } from "@/prismicio";
import s from "./style.module.scss";

export default async function PortfolioFooter() {
  const {data} = await createClient().getSingle("global_setting");
  const email = data.email || "vituralhwang@gmail.com";
  const wordmark = data.wordmark || "VITURALHWANG";
  return (
    <footer className={s.footer}>
      <div className={s.contact}>
        <div><small>{data.display_name || "HOANG ANH KY"}</small>{data.role || <>Multidisciplinary Creative,<br/>Strategist</>}</div>
        <div><small>EMAIL</small><a href={`mailto:${email}`}>{email}</a></div>
      </div>
      <div className={s.signature}>
        <span>© {new Date().getFullYear()} {wordmark}.</span>
        <a href={`mailto:${email}`}>{data.contact_cta || "Open for Collaboration"}</a>
        <span>{data.rights || "ALL RIGHTS RESERVED."}</span>
      </div>
      <div className={s.wordmark} aria-label={wordmark} style={{fontSize: Math.min(6.1, 87 / Array.from(wordmark).length) + "vw"}}>
        {Array.from(wordmark, (letter,i) => <span aria-hidden="true" key={i}>{letter}</span>)}
      </div>
    </footer>
  );
}
