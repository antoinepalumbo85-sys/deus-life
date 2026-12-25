"use client";
import { useEffect, useState } from "react";

type State = "loading" | "unsupported" | "install" | "denied" | "off" | "on";

function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
      const ios = /iPhone|iPad/.test(navigator.userAgent);
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setState(ios && !standalone ? "install" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.ready;
      setState((await reg.pushManager.getSubscription()) ? "on" : "off");
    })();
  }, []);

  async function enable() {
    setMsg("");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("denied");
      const reg = await navigator.serviceWorker.ready;
      const { publicKey } = await (await fetch("/api/push/subscribe")).json();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
      await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub) });
      setState("on");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function disable() {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
      await sub.unsubscribe();
    }
    setState("off");
  }

  async function test() {
    const r = await (await fetch("/api/push/test", { method: "POST" })).json();
    setMsg(r.sent ? "Envoyée, elle arrive dans quelques secondes." : "Aucun appareil abonné.");
  }

  if (state === "loading") return <p className="hint">Vérification…</p>;
  if (state === "install") return <p className="empty">Sur iPhone, ajoute d'abord l'app à l'écran d'accueil (Safari, Partager, « Sur l'écran d'accueil »), puis ouvre-la depuis l'icône.</p>;
  if (state === "unsupported") return <p className="empty">Ce navigateur ne gère pas les notifications.</p>;
  if (state === "denied") {
    const ios = typeof navigator !== "undefined" && /iPhone|iPad/.test(navigator.userAgent);
    return <p className="empty">{ios ? "Notifications refusées. Réactive-les dans Réglages iPhone, Notifications, Deus Life." : "Notifications bloquées pour ce site. Autorise-les via l'icône à gauche de l'adresse, puis recharge la page."}</p>;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {state === "off" ? (
        <button className="btn dark" onClick={enable}>Activer les notifications</button>
      ) : (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn yellow" onClick={test}>Envoyer un test</button>
          <button className="btn ghost" onClick={disable}>Désactiver</button>
        </div>
      )}
      {msg && <p className="hint">{msg}</p>}
    </div>
  );
}
