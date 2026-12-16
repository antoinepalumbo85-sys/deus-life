"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { skills } from "@/lib/skills";

export function SkillTabs() {
  const path = usePathname();
  return (
    <nav className="subtabs" aria-label="Compétences">
      {skills.map((s) => {
        const on = path === `/competences/${s.slug}`;
        return <Link key={s.slug} href={`/competences/${s.slug}`} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>{s.label}</Link>;
      })}
    </nav>
  );
}
