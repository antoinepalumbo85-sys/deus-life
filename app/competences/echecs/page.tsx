import { AppShell } from "@/components/AppShell";
import { ChessCard } from "@/components/ChessCard";
import { SkillTabs } from "@/components/SkillTabs";
import { cached } from "@/lib/data";
import { fetchChess, type Chess } from "@/lib/chess";

export const dynamic = "force-dynamic";

export default async function Echecs() {
  const chess = await cached<Chess | null>("chess", fetchChess);
  const c = chess.value;
  return (
    <AppShell>
      <header className="head">
        <div><h1>Compétences</h1><p className="sub">Échecs · {c ? `chess.com / ${c.user}` : "chess.com"}</p></div>
      </header>
      <SkillTabs />
      <ChessCard chess={c} error={chess.error} />
    </AppShell>
  );
}
