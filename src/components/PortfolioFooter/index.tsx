import s from "./style.module.scss";

const email = "vituralhwang@gmail.com";

export default function PortfolioFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.contact}>
        <div><small>HOANG ANH KY</small>Multidisciplinary Creative,<br/>Strategist</div>
        <div><small>EMAIL</small><a href={`mailto:${email}`}>{email}</a></div>
      </div>
      <div className={s.signature}>
        <span>© {new Date().getFullYear()} VITURALHWANG.</span>
        <a href={`mailto:${email}`}>Open for Collaboration</a>
        <span>ALL RIGHTS RESERVED.</span>
      </div>
      <div className={s.wordmark} aria-label="VituralHwang">
        {Array.from("VITURALHWANG", (letter,i) => <span aria-hidden="true" key={i}>{letter}</span>)}
      </div>
    </footer>
  );
}
