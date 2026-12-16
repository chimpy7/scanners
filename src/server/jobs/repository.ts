import { database } from "~/server/storage";
import type { Job } from "~/app/jobs";
import type { JobSettings, StoredState } from "./types";

const emptySettings: JobSettings = { cv: "", text: "", query: "", last: 0 };

function isJob(value: unknown): value is Job {
  return typeof value === "object" && value !== null && "id" in value;
}

export async function readState(): Promise<StoredState> {
  const sql = await database();
  const rows = await sql("SELECT value FROM scanner_data");
  const entries = rows.map((row) => JSON.parse(row.value) as unknown);
  return {
    settings:
      entries.find(
        (entry): entry is JobSettings =>
          typeof entry === "object" && entry !== null && "cv" in entry,
      ) ?? emptySettings,
    jobs: entries.filter(isJob),
  };
}

export async function saveValue(key: string, value: unknown) {
  const sql = await database();
  await sql(
    "INSERT INTO scanner_data VALUES ($1,$2) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    [key, JSON.stringify(value)],
  );
}

export async function saveSettings(settings: JobSettings) {
  return saveValue("settings", settings);
}

export async function saveJob(job: Job & { version?: string }) {
  return saveValue(job.id, job);
}

export async function saveProfile(profile: string[], cvText: string) {
  const sql = await database();
  await sql(
    "UPDATE scanner_data SET value=jsonb_set(value::jsonb, '{profile}', $1::jsonb)::text WHERE key='settings' AND value::jsonb->>'text'=$2",
    [JSON.stringify(profile), cvText],
  );
}
