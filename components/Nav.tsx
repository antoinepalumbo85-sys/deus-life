"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RefreshButton } from "./Shortcuts";
import { IconGear, IconHome, IconMoon, IconSkills, IconStudy, Logo } from "./Icons";

const items = [
  { href: "/", label: "Accueil", Icon: IconHome },
  { href: "/scolarite", label: "Scolarité", Icon: IconStudy },
  { href: "/competences", label: "Compétences", Icon: IconSkills },
  { href: "/routines", label: "Routines", Icon: IconMoon },
];

export function SideNav() {
  const path = usePathname();
  return (
    <nav className="side" aria-label="Navigation principale">
      <div className="brand"><Logo /><span>Deus</span></div>
      <div className="pill">
        {items.map(({ href, label, Icon }, i) => (
          <Link key={href} href={href} aria-label={label} title={`${label} (${i + 1})`} className={`navlink ${(href === "/" ? path === "/" : path.startsWith(href)) ? "on" : ""}`}><Icon /></Link>
        ))}
      </div>
      <div className="pill">
        <Link href="/reglages" aria-label="Réglages et connexions" title="Réglages (5)" className={`navlink ${path === "/reglages" ? "on" : ""}`}><IconGear /></Link>
      </div>
      <div className="pill"><RefreshButton /></div>
      <p className="hint" style={{ fontSize: 11, textAlign: "center", color: "var(--muted)", marginTop: "auto" }}><kbd>?</kbd><br />raccourcis</p>
    </nav>
  );
}

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="Navigation">
      {[...items, { href: "/reglages", label: "Réglages", Icon: IconGear }].map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-label={label} className={`navlink ${(href === "/" ? path === "/" : path.startsWith(href)) ? "on" : ""}`}><Icon /></Link>
      ))}
    </nav>
  );
}
