import { redirect } from "next/navigation";
import { skills } from "@/lib/skills";
export default function Competences() { redirect(`/competences/${skills[0].slug}`); }
