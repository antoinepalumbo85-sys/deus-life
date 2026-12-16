import "server-only";
import { promises as fs } from "fs";
import path from "path";

// Petit stockage clé → JSON.
// En ligne (Netlify) : Netlify Blobs. En local : fichiers dans .data/.

type Json = unknown;

async function netlifyStore() {
  try {
    const { getStore } = await import("@netlify/blobs");
    return getStore("deus-life");
  } catch {
    return null;
  }
}

const localDir = path.join(process.cwd(), ".data");

export async function readJson<T = Json>(key: string): Promise<T | null> {
  const store = await netlifyStore().catch(() => null);
  if (store) {
    try {
      return ((await store.get(key, { type: "json" })) as T) ?? null;
    } catch {
      /* hors Netlify : on bascule sur le disque */
    }
  }
  try {
    const raw = await fs.readFile(path.join(localDir, `${key}.json`), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function writeJson(key: string, value: Json): Promise<void> {
  const store = await netlifyStore().catch(() => null);
  if (store) {
    try {
      await store.setJSON(key, value);
      return;
    } catch {
      /* hors Netlify */
    }
  }
  await fs.mkdir(localDir, { recursive: true });
  await fs.writeFile(path.join(localDir, `${key}.json`), JSON.stringify(value, null, 2));
}
