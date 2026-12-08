import { mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

export interface Sql {
  query<T = Record<string, unknown>>(sql: string, parameters?: unknown[]): Promise<{ rows: T[] }>;
}
interface Session extends Sql {
  exec(sql: string): Promise<unknown>;
}
interface Store extends Sql {
  transaction<T>(work: (client: Session) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
type PgClient = Sql & { release(): void };
type PgPool = Sql & { connect(): Promise<PgClient>; end(): Promise<void> };
const state = globalThis as typeof globalThis & { knowlyStore?: Promise<Store> };

async function open(): Promise<Store> {
  if (process.env.DATABASE_URL) {
    const { Pool } = require("pg") as { Pool: new (o: { connectionString: string; max: number }) => PgPool };
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 8 });
    return {
      query: (sql, params) => pool.query(sql, params),
      close: () => pool.end(),
      async transaction(work) {
        const conn = await pool.connect();
        try {
          await conn.query("BEGIN");
          const result = await work({ query: (sql, params) => conn.query(sql, params), exec: sql => conn.query(sql) });
          await conn.query("COMMIT");
          return result;
        } catch (error) {
          await conn.query("ROLLBACK");
          throw error;
        } finally {
          conn.release();
        }
      }
    };
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_DB !== "1") {
    throw new Error("Set DATABASE_URL to a PostgreSQL database. Local production previews require ALLOW_LOCAL_DB=1.");
  }
  const location = process.env.PGLITE_DIR || path.resolve(".data/personal-lms");
  if (location !== "memory://") await mkdir(location, { recursive: true, mode: 0o700 });
  const embedded = new PGlite(location);
  await embedded.waitReady;
  return {
    query: (sql, params) => embedded.query(sql, params),
    transaction: work => embedded.transaction(tx => work({
      query: (sql, params) => tx.query(sql, params), exec: sql => tx.exec(sql)
    })),
    close: () => embedded.close()
  };
}

async function start(): Promise<Store> {
  const store = await open();
  try {
    const folder = path.resolve("db/migrations");
    const names = (await readdir(folder)).filter(name => /^\d+[-_].+\.sql$/.test(name)).sort();
    await store.transaction(async tx => {
      if (process.env.DATABASE_URL) await tx.query("SELECT pg_advisory_xact_lock(627914822)");
      await tx.exec("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
      const { rows } = await tx.query<{ name: string }>("SELECT name FROM schema_migrations");
      const applied = new Set(rows.map(row => row.name));
      for (const file of names) {
        if (applied.has(file)) continue;
        await tx.exec(await readFile(path.join(folder, file), "utf8"));
        await tx.query("INSERT INTO schema_migrations(name) VALUES ($1)", [file]);
      }
      if (!applied.has("seed-foundations-v1")) {
        await tx.exec(await readFile(path.resolve("db/seed.sql"), "utf8"));
        await tx.query("INSERT INTO schema_migrations(name) VALUES ('seed-foundations-v1')");
      }
    });
    return store;
  } catch (error) {
    await store.close();
    throw error;
  }
}

function database(): Promise<Store> {
  return state.knowlyStore ??= start().catch(error => {
    delete state.knowlyStore;
    throw error;
  });
}

export async function ready(): Promise<void> { await database(); }
export const db: Sql = {
  async query<T>(sql: string, parameters: unknown[] = []) {
    return (await database()).query<T>(sql, parameters);
  }
};
export async function query<T = Record<string, unknown>>(sql: string, parameters: unknown[] = []): Promise<T[]> {
  return (await db.query<T>(sql, parameters)).rows;
}
export async function transaction<T>(work: (client: Sql) => Promise<T>): Promise<T> {
  return (await database()).transaction(work);
}
export async function closeDatabase(): Promise<void> {
  if (!state.knowlyStore) return;
  const store = await state.knowlyStore;
  await store.close();
  delete state.knowlyStore;
}
