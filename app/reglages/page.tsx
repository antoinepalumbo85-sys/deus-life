import { headers } from "next/headers";
import { AppShell } from "@/components/AppShell";
import { ChessUser } from "@/components/ChessUser";
import { getChessUser } from "@/lib/chess";
import { PushToggle } from "@/components/PushToggle";
import { EdConnect } from "@/components/EdConnect";
import { isConnected } from "@/lib/ecoledirecte";
import { stravaConfigured, stravaConnected } from "@/lib/strava";

export const dynamic = "force-dynamic";

export default async function Reglages({ searchParams }: { searchParams: Promise<{ strava?: string }> }) {
  const sp = await searchParams;
  const [ed, strava, h, chessUser] = await Promise.all([isConnected(), stravaConnected(), headers(), getChessUser()]);
  const origin = `https://${h.get("x-forwarded-host") ?? h.get("host") ?? "deus-life.vercel.app"}`;

  return (
    <AppShell>
      <header className="head"><div><h1>Réglages</h1><p className="sub">Connexions de l'app</p></div></header>

      <div className="row">
        <section className="card f1">
          <h2>ÉcoleDirecte</h2>
          <p className="hint" style={{ margin: "6px 0 16px" }}>
            Notes et devoirs. Ton mot de passe sert une seule fois et n'est jamais enregistré : l'app garde seulement un jeton de connexion.
          </p>
          <EdConnect connected={ed} />
        </section>

        <section className="card f1">
          <h2>Strava</h2>
          <p className="hint" style={{ margin: "6px 0 16px" }}>Ta Suunto envoie tes séances sur Strava. L'app les lit ensuite toute seule.</p>
          {sp.strava === "ok" && <p style={{ color: "#2F9E5B", fontWeight: 700, marginBottom: 12 }}>Strava est connecté.</p>}
          {sp.strava && sp.strava !== "ok" && <p className="err" style={{ marginBottom: 12 }}>La connexion Strava n'a pas abouti.</p>}
          {!stravaConfigured() ? (
            <p className="empty">Il manque STRAVA_CLIENT_ID et STRAVA_CLIENT_SECRET dans les variables Vercel.</p>
          ) : (
            <a className={`btn ${strava ? "ghost" : "dark"}`} style={{ display: "inline-flex", alignItems: "center" }} href="/api/strava/connect">
              {strava ? "Reconnecter Strava" : "Connecter Strava"}
            </a>
          )}
        </section>
      </div>

      <section className="card">
        <h2>Échecs</h2>
        <p className="hint" style={{ margin: "6px 0 16px" }}>Ton classement chess.com, via son API publique : pas de mot de passe.</p>
        <ChessUser initial={chessUser} />
      </section>

      <section className="card">
        <h2>Notifications</h2>
        <p className="hint" style={{ margin: "6px 0 16px" }}>22:00 coupe les écrans · 22:30 au lit · séance 30 min avant · nouvelle note · devoirs pour demain (18:00).</p>
        <PushToggle />
      </section>

      <section className="card">
        <h2>Raccourci Sommeil (iPhone)</h2>
        <p className="hint" style={{ margin: "6px 0 12px" }}>Le sommeil est enregistré automatiquement quand ton mode Sommeil s'active et se désactive.</p>
        <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.5 }}>
          <li>Dans l'app Raccourcis, onglet Automatisation, crée une automatisation « Sommeil » → « Quand le mode Sommeil s'active », avec « Exécuter immédiatement ».</li>
          <li>Ajoute l'action « Obtenir le contenu de l'URL » : <code style={{ wordBreak: "break-all" }}>{origin}/api/sleep?type=bed</code>, méthode POST, en-tête <code>x-deus-token</code> = ton jeton SHORTCUT_TOKEN.</li>
          <li>Crée une deuxième automatisation « Quand le mode Sommeil se désactive » avec la même action, mais <code>type=wake</code>.</li>
        </ol>
      </section>
    </AppShell>
  );
}
