import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import path from "node:path";
async function connect() {
  const url = process.env.DATABASE_URL;
  if (
    url &&
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)
  )
    throw Error("Local databases only");
  const pg = url ? postgres(url, { max: 1 }) : null;
  const embedded = pg ? null : new PGlite(path.resolve(".scanners"));
  async function query(sql: string, params: string[] = []) {
    if (pg)
      return Array.from(await pg.unsafe<{ value: string }[]>(sql, params));
    return (await embedded!.query<{ value: string }>(sql, params)).rows;
  }
  await query(
    "CREATE TABLE IF NOT EXISTS scanner_data (key text primary key, value text not null)",
  );
  return query;
}
const shared = globalThis as typeof globalThis & {
  scannerDB?: ReturnType<typeof connect>;
};
export async function database() {
  return (shared.scannerDB ??= connect().catch((e: unknown) => {
    shared.scannerDB = undefined;
    throw e;
  }));
}
