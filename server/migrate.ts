/**
 * One-off job run by the `migrate` service before the API starts, as the database owner:
 * applies db/migrations and keeps the API's own login role (lelaptrack_api) up to date.
 * The API connects as that role, which may only read and change rows in the app's tables:
 * it cannot create, alter or drop anything, so a bug in the API cannot destroy the schema.
 */
import { SQL } from 'bun';
import { migrate } from './db.ts';

export const API_ROLE = 'lelaptrack_api';
/** Restricted so the password can be put in the DDL below, which does not accept parameters. */
export const API_PASSWORD_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

export function apiRoleStatements(password: string, database: string): string[] {
  if (!API_PASSWORD_PATTERN.test(password)) throw new Error('API_DB_PASSWORD must be 16–128 letters, digits, - or _');
  if (!/^[a-z0-9_]+$/.test(database)) throw new Error('Unexpected database name');
  return [
    `do $$ begin
       if not exists (select from pg_roles where rolname = '${API_ROLE}') then
         create role ${API_ROLE} login;
       end if;
     end $$`,
    `alter role ${API_ROLE} with login nosuperuser nocreatedb nocreaterole noinherit password '${password}'`,
    `grant connect on database ${database} to ${API_ROLE}`,
    `grant usage on schema public to ${API_ROLE}`,
    `revoke create on schema public from public, ${API_ROLE}`,
    `grant select, insert, update, delete on all tables in schema public to ${API_ROLE}`,
    `revoke all on schema_migrations from ${API_ROLE}`,
  ];
}

if (import.meta.main) {
  const url = process.env.DATABASE_URL ?? '';
  const apiPassword = process.env.API_DB_PASSWORD ?? '';
  try {
    if (!/^postgres(ql)?:\/\/.+/.test(url)) throw new Error('DATABASE_URL must be a postgres:// connection string');
    const sql = new SQL(url);
    await migrate(sql);
    const [{ db }] = await sql`select current_database() as db`;
    for (const statement of apiRoleStatements(apiPassword, db)) await sql.unsafe(statement);
    console.log(`Migrations done; role ${API_ROLE} can read and write rows only`);
    await sql.close();
  } catch (err) {
    console.error(`Migration failed: ${(err as Error).message}`);
    process.exit(1);
  }
}
