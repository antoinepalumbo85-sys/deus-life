"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconGear, IconHome, IconMoon, IconRun, IconStudy, Logo } from "./Icons";

const items = [
  { href: "/", label: "Accueil", Icon: IconHome },
  { href: "/etudes", label: "Études", Icon: IconStudy },
  { href: "/sport", label: "Sport", Icon: IconRun },
  { href: "/routines", label: "Routines", Icon: IconMoon },
];

export function SideNav() {
  const path = usePathname();
  return (
    <nav className="side" aria-label="Navigation principale">
      <div className="brand"><Logo /><span>Deus</span></div>
      <div className="pill">
        {items.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-label={label} className={`navlink ${path === href ? "on" : ""}`}><Icon /></Link>
        ))}
      </div>
      <div className="pill">
        <Link href="/reglages" aria-label="Réglages et connexions" className={`navlink ${path === "/reglages" ? "on" : ""}`}><IconGear /></Link>
      </div>
    </nav>
  );
}

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="Navigation">
      {[...items, { href: "/reglages", label: "Réglages", Icon: IconGear }].map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-label={label} className={`navlink ${path === href ? "on" : ""}`}><Icon /></Link>
      ))}
    </nav>
  );
}
