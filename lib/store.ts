import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { Redis } from "@upstash/redis";

// Petit stockage clé → JSON.
// En ligne : Upstash Redis (offre gratuite, ajoutée depuis l'onglet Storage de Vercel).
// En local, sans variables Redis : fichiers dans .data/.

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const PREFIX = "deus:";
const localDir = path.join(process.cwd(), ".data");

export async function readJson<T = unknown>(key: string): Promise<T | null> {
  if (redis) return ((await redis.get<T>(PREFIX + key)) ?? null) as T | null;
  try {
    return JSON.parse(await fs.readFile(path.join(localDir, `${key}.json`), "utf8")) as T;
  } catch {
    return null;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  if (redis) {
    await redis.set(PREFIX + key, value);
    return;
  }
  await fs.mkdir(localDir, { recursive: true });
  await fs.writeFile(path.join(localDir, `${key}.json`), JSON.stringify(value, null, 2));
}
