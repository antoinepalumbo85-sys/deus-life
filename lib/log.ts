import "server-only";
import { readJson, writeJson } from "./store";

// Journal des gestes manuels (1 tap) : douche froide, humeur, énergie, blocs focus.
export type DayLog = {
  shower?: boolean; mood?: number; energy?: number; focusBlocks?: number;
  reading?: boolean; stretch?: boolean; screens?: boolean; water?: number; pushups?: number;
};
export const WATER_GOAL = 8; // verres par jour
export const PUSHUPS_GOAL = 150; // pompes par jour
export type Log = Record<string, DayLog>; // clé = AAAA-MM-JJ

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

export async function getLog(): Promise<Log> {
  return (await readJson<Log>("daily-log")) ?? {};
}

export async function updateToday(patch: Partial<DayLog>) {
  const log = await getLog();
  const d = today();
  log[d] = { ...log[d], ...patch };
  await writeJson("daily-log", log);
  return log[d];
}
