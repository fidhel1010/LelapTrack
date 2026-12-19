import { SQL } from 'bun';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

export const MIGRATIONS_DIR = join(import.meta.dir, '..', 'db', 'migrations');

/** Applies every db/migrations/*.sql file that has not run yet, each in its own transaction, in name order. */
export async function migrate(sql: SQL, dir = MIGRATIONS_DIR) {
  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  const done = new Set((await sql`select name from schema_migrations`).map((r: { name: string }) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  for (const name of files) {
    if (done.has(name)) continue;
    const text = await Bun.file(join(dir, name)).text();
    await sql.begin(async (tx) => {
      await tx.unsafe(text);
      await tx`insert into schema_migrations (name) values (${name})`;
    });
    console.log(`Applied migration ${name}`);
  }
}
