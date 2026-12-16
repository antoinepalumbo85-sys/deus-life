"use client";
import { usePathname } from "next/navigation";

// La clé change à chaque page : le contenu est remonté et rejoue son animation d'entrée.
export function Main({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return <main key={path} className="main">{children}</main>;
}
