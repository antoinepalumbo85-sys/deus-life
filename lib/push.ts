import * as webpush from "web-push";
import type { PushSubscription } from "web-push";
import { readJson, writeJson } from "./store";

// Les clés VAPID sont créées par l'app elle-même au premier usage : rien à configurer.
type Vapid = { publicKey: string; privateKey: string };

export async function vapid(): Promise<Vapid> {
  const saved = await readJson<Vapid>("vapid");
  if (saved?.publicKey) return saved;
  const keys = webpush.generateVAPIDKeys();
  await writeJson("vapid", keys);
  return keys;
}

const SUBS = "push-subs";

export async function addSubscription(sub: PushSubscription) {
  const list = (await readJson<PushSubscription[]>(SUBS)) ?? [];
  if (!list.some((s) => s.endpoint === sub.endpoint)) list.push(sub);
  await writeJson(SUBS, list);
}

export async function removeSubscription(endpoint: string) {
  const list = (await readJson<PushSubscription[]>(SUBS)) ?? [];
  await writeJson(SUBS, list.filter((s) => s.endpoint !== endpoint));
}

export async function subscriptionCount() {
  return ((await readJson<PushSubscription[]>(SUBS)) ?? []).length;
}

export async function sendAll(title: string, body: string, url = "/") {
  const list = (await readJson<PushSubscription[]>(SUBS)) ?? [];
  if (!list.length) return 0;
  const k = await vapid();
  webpush.setVapidDetails("https://deus-life.vercel.app", k.publicKey, k.privateKey);
  const payload = JSON.stringify({ title, body, url });
  const dead: string[] = [];
  let ok = 0;
  await Promise.all(
    list.map(async (s) => {
      try {
        await webpush.sendNotification(s, payload, { TTL: 3600, urgency: "high" });
        ok++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) dead.push(s.endpoint);
      }
    }),
  );
  if (dead.length) await writeJson(SUBS, list.filter((s) => !dead.includes(s.endpoint)));
  return ok;
}
