// Session de l'app (un seul utilisateur) : cookie signé HMAC, compatible Web Crypto.
export const COOKIE = "deus_session";
const MAX_AGE_DAYS = 180;

async function hmac(msg: string) {
  const secret = process.env.SESSION_SECRET || "dev-secret-change-me";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return Buffer.from(new Uint8Array(sig)).toString("base64url");
}

export async function createSessionValue() {
  const exp = Date.now() + MAX_AGE_DAYS * 864e5;
  return `${exp}.${await hmac(String(exp))}`;
}

export async function isValidSession(value: string | undefined) {
  if (!value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return (await hmac(exp)) === sig;
}

export const maxAgeSeconds = MAX_AGE_DAYS * 86400;
