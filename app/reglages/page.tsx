import { headers } from "next/headers";
import { AppShell } from "@/components/AppShell";
import { ChessUser } from "@/components/ChessUser";
import { getChessUser } from "@/lib/chess";
import { CopyField } from "@/components/CopyField";
import { shortcutToken } from "@/lib/sleep";
import { PushToggle } from "@/components/PushToggle";
import { EdConnect } from "@/components/EdConnect";
import { isConnected } from "@/lib/ecoledirecte";
import { stravaConfigured, stravaConnected } from "@/lib/strava";

export const dynamic = "force-dynamic";

export default async function Reglages({ searchParams }: { searchParams: Promise<{ strava?: string }> }) {
  const sp = await searchParams;
  const [ed, strava, h, chessUser, token] = await Promise.all([isConnected(), stravaConnected(), headers(), getChessUser(), shortcutToken()]);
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
        <p className="hint" style={{ margin: "6px 0 16px" }}>22:00 coupe les écrans · 22:30 au lit · séance 30 à 45 min avant · nouvelle note · devoirs pour demain (18:00).</p>
        <PushToggle />
      </section>

      <section className="card">
        <h2>Raccourci Sommeil (iPhone, facultatif)</h2>
        <p className="hint" style={{ margin: "6px 0 12px" }}>Sans Raccourci, utilise les boutons « Je me couche / Je me lève » dans Routines. Avec, c'est automatique quand le mode Sommeil s'active et se désactive.</p>
        <ol style={{ margin: "0 0 12px", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.5 }}>
          <li>App Raccourcis, onglet <strong>Automatisation</strong>, bouton +, puis <strong>Sommeil</strong> (ou <strong>Concentration</strong> › Sommeil). Coche « Lorsque le mode Sommeil commence » et choisis <strong>Exécuter immédiatement</strong>.</li>
          <li>Nouvelle automatisation vide › Ajouter une action › <strong>Obtenir le contenu de l'URL</strong>. Colle l'adresse « Coucher » ci-dessous. Rien d'autre à régler.</li>
          <li>Refais pareil avec « Lorsque le mode Sommeil se termine » et l'adresse « Lever ».</li>
          <li>Pour tester : appuie sur ▶︎ dans l'automatisation, puis regarde Routines.</li>
        </ol>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <CopyField label="Coucher" value={`${origin}/api/sleep?type=bed&token=${token}`} />
          <CopyField label="Lever" value={`${origin}/api/sleep?type=wake&token=${token}`} />
        </div>
      </section>
    </AppShell>
  );
}
