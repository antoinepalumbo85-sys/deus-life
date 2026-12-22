import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { SchoolTabs } from "@/components/SchoolTabs";
import { HomeworkList } from "@/components/HomeworkList";
import { cached } from "@/lib/data";
import { fetchHomeworkDetails, isConnected, type HomeworkDetail } from "@/lib/ecoledirecte";
import { today } from "@/lib/log";

export const dynamic = "force-dynamic";

export default async function Devoirs() {
  const on = await isConnected();
  const hw = on ? await cached<HomeworkDetail[]>("homework-details", fetchHomeworkDetails) : { value: null, error: undefined };
  const d = today();
  const items = (hw.value ?? []).filter((h) => h.date >= d);
  return (
    <AppShell>
      <header className="head">
        <div><h1>Scolarité</h1><p className="sub">Devoirs et contrôles · cahier de textes ÉcoleDirecte</p></div>
      </header>
      <SchoolTabs />
      {!on ? <section className="card"><p className="empty"><Link href="/reglages">Connecte ÉcoleDirecte</Link> pour voir tes devoirs.</p></section>
        : hw.error && !hw.value ? <p className="err">{hw.error}</p>
        : <HomeworkList items={items} today={d} />}
    </AppShell>
  );
}
