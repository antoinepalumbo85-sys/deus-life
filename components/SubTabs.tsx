"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function SubTabs({ items, label }: { items: { href: string; label: string }[]; label: string }) {
  const path = usePathname();
  const ref = useRef<HTMLElement>(null);
  // Sur téléphone, l'onglet actif reste visible même si la barre défile.
  useEffect(() => { const a = ref.current?.querySelector<HTMLElement>("a.on"); if (a && ref.current) ref.current.scrollLeft = a.offsetLeft - 12; }, [path]);
  return (
    <nav ref={ref} className="subtabs" aria-label={label}>
      {items.map((s) => {
        const on = path === s.href;
        return <Link key={s.href} href={s.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>{s.label}</Link>;
      })}
    </nav>
  );
}
