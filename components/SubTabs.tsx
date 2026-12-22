"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SubTabs({ items, label }: { items: { href: string; label: string }[]; label: string }) {
  const path = usePathname();
  return (
    <nav className="subtabs" aria-label={label}>
      {items.map((s) => {
        const on = path === s.href;
        return <Link key={s.href} href={s.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>{s.label}</Link>;
      })}
    </nav>
  );
}
