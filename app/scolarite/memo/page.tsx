import { AppShell } from "@/components/AppShell";
import { SchoolTabs } from "@/components/SchoolTabs";
import { MemoApp } from "@/components/MemoApp";
import { readJson } from "@/lib/store";
import type { MemoState } from "@/lib/memo";

export const dynamic = "force-dynamic";

export default async function Memo() {
  const state = await readJson<MemoState>("memo");
  return (
    <AppShell>
      <header className="head">
        <div><h1>Scolarité</h1><p className="sub">Mémo · cartes de révision façon Anki, synchronisées PC et téléphone</p></div>
      </header>
      <SchoolTabs />
      <MemoApp initial={state} />
    </AppShell>
  );
}
