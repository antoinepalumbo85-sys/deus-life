import { SubTabs } from "./SubTabs";

export function SchoolTabs() {
  return <SubTabs label="Scolarité" items={[
    { href: "/scolarite", label: "Aperçu" },
    { href: "/scolarite/edt", label: "Emploi du temps" },
    { href: "/scolarite/devoirs", label: "Devoirs" },
    { href: "/scolarite/memo", label: "Mémo" },
  ]} />;
}
