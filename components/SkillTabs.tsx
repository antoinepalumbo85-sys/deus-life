import { SubTabs } from "./SubTabs";
import { skills } from "@/lib/skills";

export function SkillTabs() {
  return <SubTabs label="Compétences" items={skills.map((s) => ({ href: `/competences/${s.slug}`, label: s.label }))} />;
}
