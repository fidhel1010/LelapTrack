/**
 * LelapTrack API: accounts (username + password), sessions in an httpOnly cookie, and each
 * user's profile and sleep logs. Every data query is scoped to the signed-in user's id.
 * Run with `docker compose up` (see docker-compose.yml). The `migrate` service prepares the
 * schema first; this process connects as the restricted lelaptrack_api role and runs no DDL.
 */
import { SQL } from 'bun';
import { clearFailures, clearedCookie, hashToken, isLockedOut, newToken, readToken, recordFailure, sessionCookie } from './auth.ts';
import { loadConfig, type Config } from './config.ts';
import {
  HttpError,
  parseActivity,
  parseAdminList,
  parseCredentials,
  parseIds,
  parseLogs,
  parsePasswordChange,
  parseProfile,
  parseRoleChange,
  parseUsername,
} from './validate.ts';

let config: Config;
try {
  config = loadConfig(process.env);
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

const sql = new SQL(config.databaseUrl);

/** Usernames in ADMIN_USERNAMES are admins; more can be made admin from the admin panel. */
const adminUsernames = parseAdminList(process.env.ADMIN_USERNAMES);
if (adminUsernames.length) {
  await sql`update users set role = 'admin' where username in ${sql(adminUsernames)} and role <> 'admin'`;
}

const sessionSeconds = config.sessionDays * 24 * 60 * 60;
/** Checked when a username does not exist, so a wrong username takes as long as a wrong password. */
const dummyHash = await Bun.password.hash('lelaptrack-timing-guard');

type Role = 'user' | 'admin';

interface User {
  id: string;
  username: string;
  displayName: string;
  role: Role;
}

const toUser = (row: { id: string; username: string; display_name: string; role: Role }): User => ({
  id: row.id,
  username: row.username,
  displayName: row.display_name,
  role: row.role,
});

type Handler = (req: Request) => Promise<Response>;

const json = (data: unknown, init?: ResponseInit) => Response.json(data, init);

/**
 * JSON goes to Postgres as text and is cast to jsonb in SQL (`${JSON.stringify(x)}::text::jsonb`);
 * a bare `::jsonb` makes the driver send it as a JSON string, which would be stored double-encoded.
 */

/** Turns thrown HttpErrors into JSON responses and hides other errors from the client. */
const handle =
  (fn: Handler): Handler =>
  async (req) => {
    try {
      return await fn(req);
    } catch (err) {
      if (err instanceof HttpError) return json({ code: err.code, message: err.message }, { status: err.status });
      console.error(err);
      return json({ code: 'server_error', message: 'Something went wrong' }, { status: 500 });
    }
  };

/**
 * Changes must carry a header a plain HTML form or a cross-site page cannot add without
 * the browser asking this API first (which it never allows), so another site cannot act
 * with the user's cookie.
 */
function requireAppHeader(req: Request) {
  if (req.headers.get('x-lelaptrack') !== '1') throw new HttpError(403, 'forbidden', 'Missing X-LelapTrack header');
}

async function body(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, 'bad_request', 'Body must be JSON');
  }
}

async function currentUser(req: Request): Promise<User | null> {
  const token = readToken(req);
  if (!token) return null;
  const [row] = await sql`
    select u.id, u.username, u.display_name, u.role
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${hashToken(token)} and s.expires_at > now()`;
  return row ? toUser(row) : null;
}

async function requireUser(req: Request): Promise<User> {
  const user = await currentUser(req);
  if (!user) throw new HttpError(401, 'not_signed_in', 'Sign in first');
  return user;
}

/** The role is read from the database on every request, so a demoted admin loses access at once. */
async function requireAdmin(req: Request): Promise<User> {
  const user = await requireUser(req);
  if (user.role !== 'admin') throw new HttpError(403, 'not_admin', 'Admins only');
  return user;
}

/** A readable one-time password: 12 characters without look-alikes (0/O, 1/l/I). */
function temporaryPassword(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => alphabet[b % alphabet.length]).join('');
}

async function startSession(user: User): Promise<Response> {
  const token = newToken();
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${hashToken(token)}, ${user.id}, now() + ${`${config.sessionDays} days`}::interval)`;
  return json({ user }, { headers: { 'Set-Cookie': sessionCookie(token, sessionSeconds, config.cookieSecure) } });
}

const server = Bun.serve({
  port: config.port,
  hostname: '0.0.0.0',
  maxRequestBodySize: 5 * 1024 * 1024,
  routes: {
    '/api/health': {
      GET: handle(async () => {
        await sql`select 1`;
        return json({ ok: true });
      }),
    },

    '/api/auth/session': {
      GET: handle(async (req) => json({ user: await currentUser(req) })),
    },

    '/api/auth/signup': {
      POST: handle(async (req) => {
        requireAppHeader(req);
        const { username, password, displayName } = parseCredentials(await body(req), true);
        const hash = await Bun.password.hash(password);
        const role: Role = adminUsernames.includes(username) ? 'admin' : 'user';
        const [row] = await sql`
          insert into users (username, password_hash, display_name, role)
          values (${username}, ${hash}, ${displayName || username}, ${role})
          on conflict (username) do nothing
          returning id, username, display_name, role`;
        if (!row) throw new HttpError(409, 'user_already_exists');
        return startSession(toUser(row));
      }),
    },

    '/api/auth/login': {
      POST: handle(async (req) => {
        requireAppHeader(req);
        const { username, password } = parseCredentials(await body(req), false);
        if (isLockedOut(username)) throw new HttpError(429, 'rate_limited', 'Too many attempts, try again later');
        const [row] = await sql`select id, username, display_name, role, password_hash from users where username = ${username}`;
        const ok = await Bun.password.verify(password, row?.password_hash ?? dummyHash);
        if (!row || !ok) {
          recordFailure(username);
          throw new HttpError(401, 'invalid_credentials');
        }
        clearFailures(username);
        await sql`delete from sessions where expires_at < now()`;
        return startSession(toUser(row));
      }),
    },

    '/api/auth/logout': {
      POST: handle(async (req) => {
        requireAppHeader(req);
        const token = readToken(req);
        if (token) await sql`delete from sessions where token_hash = ${hashToken(token)}`;
        return json({ ok: true }, { headers: { 'Set-Cookie': clearedCookie(config.cookieSecure) } });
      }),
    },

    '/api/auth/password': {
      /** Changes the password and signs out every other device; this one stays signed in. */
      POST: handle(async (req) => {
        requireAppHeader(req);
        const user = await requireUser(req);
        const { currentPassword, newPassword } = parsePasswordChange(await body(req));
        if (isLockedOut(user.username)) throw new HttpError(429, 'rate_limited', 'Too many attempts, try again later');
        const [row] = await sql`select password_hash from users where id = ${user.id}`;
        if (!(await Bun.password.verify(currentPassword, row.password_hash))) {
          recordFailure(user.username);
          throw new HttpError(403, 'wrong_password');
        }
        clearFailures(user.username);
        const hash = await Bun.password.hash(newPassword);
        await sql.begin(async (tx) => {
          await tx`update users set password_hash = ${hash} where id = ${user.id}`;
          await tx`delete from sessions where user_id = ${user.id} and token_hash <> ${hashToken(readToken(req)!)}`;
        });
        return json({ ok: true });
      }),
    },

    '/api/data': {
      GET: handle(async (req) => {
        const user = await requireUser(req);
        const [profile] = await sql`select data from profiles where user_id = ${user.id}`;
        const logs = await sql`select data from sleep_logs where user_id = ${user.id} order by entry_date desc, id`;
        return json({ profile: profile?.data ?? null, logs: logs.map((r: { data: unknown }) => r.data) });
      }),
    },

    '/api/profile': {
      PUT: handle(async (req) => {
        requireAppHeader(req);
        const user = await requireUser(req);
        const profile = parseProfile(await body(req));
        await sql`
          insert into profiles (user_id, data, updated_at)
          values (${user.id}, ${JSON.stringify(profile)}::text::jsonb, now())
          on conflict (user_id) do update set data = excluded.data, updated_at = now()`;
        return json({ ok: true });
      }),
    },

    '/api/logs': {
      /** Creates or replaces the given logs. */
      PUT: handle(async (req) => {
        requireAppHeader(req);
        const user = await requireUser(req);
        const logs = parseLogs(await body(req));
        if (logs.length) {
          // A log that is new (not an edit) and for the last few days also shows up in the
          // activity log; older ones are a first sync or a restored backup, not new activity.
          // (xmax = 0) is true for rows this statement inserted rather than updated.
          await sql`
            with saved as (
              insert into sleep_logs (user_id, id, entry_date, data, updated_at)
              select ${user.id}, e->>'id', (e->>'date')::date, e, now()
              from jsonb_array_elements(${JSON.stringify(logs)}::text::jsonb) as e
              on conflict (user_id, id) do update
                set entry_date = excluded.entry_date, data = excluded.data, updated_at = now()
              returning id, entry_date, data, (xmax = 0) as inserted
            )
            insert into activity_logs (user_id, id, kind, detail)
            select ${user.id}, 'log:' || left(id, 96), 'sleep_log',
              left(concat_ws(' · ', concat(data->>'bedtime', '–', data->>'wakeTime'), data->>'freshnessLabel'), 120)
            from saved
            where inserted and entry_date >= current_date - 2
            on conflict (user_id, id) do nothing`;
        }
        return json({ ok: true, saved: logs.length });
      }),
      /** Deletes all of the user's logs. */
      DELETE: handle(async (req) => {
        requireAppHeader(req);
        const user = await requireUser(req);
        await sql`delete from sleep_logs where user_id = ${user.id}`;
        return json({ ok: true });
      }),
    },

    '/api/logs/delete': {
      POST: handle(async (req) => {
        requireAppHeader(req);
        const user = await requireUser(req);
        const ids = parseIds(await body(req));
        if (ids.length) {
          await sql`
            delete from sleep_logs
            where user_id = ${user.id} and id in (select jsonb_array_elements_text(${JSON.stringify(ids)}::text::jsonb))`;
        }
        return json({ ok: true });
      }),
    },

    '/api/activities': {
      /** The signed-in user's latest activities. */
      GET: handle(async (req) => {
        const user = await requireUser(req);
        const rows = await sql`
          select id, kind, detail, created_at from activity_logs
          where user_id = ${user.id} and kind <> 'sleep_log'
          order by created_at desc limit 50`;
        return json({
          activities: rows.map((r: any) => ({ id: r.id, kind: r.kind, detail: r.detail, at: new Date(r.created_at).toISOString() })),
        });
      }),
      /** Logs one activity (a coffee, exercise...). Sending the same id again changes nothing. */
      POST: handle(async (req) => {
        requireAppHeader(req);
        const user = await requireUser(req);
        const a = parseActivity(await body(req));
        await sql`
          insert into activity_logs (user_id, id, kind, detail, created_at)
          values (${user.id}, ${a.id}, ${a.kind}, ${a.detail}, coalesce(${a.at}::timestamptz, now()))
          on conflict (user_id, id) do nothing`;
        return json({ ok: true });
      }),
    },

    '/api/activities/delete': {
      /** Removes one of the user's own quick activities (for a mistaken tap). */
      POST: handle(async (req) => {
        requireAppHeader(req);
        const user = await requireUser(req);
        const ids = parseIds(await body(req));
        if (ids.length) {
          await sql`
            delete from activity_logs
            where user_id = ${user.id} and kind <> 'sleep_log'
              and id in (select jsonb_array_elements_text(${JSON.stringify(ids)}::text::jsonb))`;
        }
        return json({ ok: true });
      }),
    },

    '/api/admin/overview': {
      /** Everything the admin panel shows: counts for the last 24 hours, recent activity and the users. */
      GET: handle(async (req) => {
        await requireAdmin(req);
        const [stats] = await sql`
          select
            (select count(*) from users)::int as users,
            (select count(distinct user_id) from activity_logs where created_at > now() - interval '24 hours')::int as active,
            (select count(*) from activity_logs where created_at > now() - interval '24 hours')::int as activities,
            (select count(*) from activity_logs where kind = 'sleep_log' and created_at > now() - interval '24 hours')::int as journals`;
        const activities = await sql`
          select a.id, u.username, a.kind, a.detail, a.created_at
          from activity_logs a join users u on u.id = a.user_id
          order by a.created_at desc limit 200`;
        const users = await sql`
          select u.username, u.display_name, u.role, u.created_at,
            greatest(
              (select max(created_at) from activity_logs a where a.user_id = u.id),
              (select max(created_at) from sessions s where s.user_id = u.id)
            ) as last_active
          from users u
          order by last_active desc nulls last, u.created_at desc
          limit 500`;
        const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
        return json({
          stats,
          activities: activities.map((r: any) => ({ id: r.id, username: r.username, kind: r.kind, detail: r.detail, at: iso(r.created_at) })),
          users: users.map((r: any) => ({
            username: r.username,
            displayName: r.display_name,
            role: r.role,
            createdAt: iso(r.created_at),
            lastActive: iso(r.last_active),
          })),
        });
      }),
    },

    '/api/admin/role': {
      /** Makes a user admin or back to a regular user. Admins cannot change their own role, so one always remains. */
      POST: handle(async (req) => {
        requireAppHeader(req);
        const admin = await requireAdmin(req);
        const { username, role } = parseRoleChange(await body(req));
        if (username === admin.username) throw new HttpError(400, 'own_role', 'You cannot change your own role');
        const [row] = await sql`update users set role = ${role} where username = ${username} returning username`;
        if (!row) throw new HttpError(404, 'user_not_found');
        return json({ ok: true });
      }),
    },

    '/api/admin/reset-password': {
      /**
       * For a user who forgot their password (there is no email reset): sets a one-time password,
       * shown to the admin once, and signs the user out everywhere.
       */
      POST: handle(async (req) => {
        requireAppHeader(req);
        const admin = await requireAdmin(req);
        const username = parseUsername(await body(req));
        if (username === admin.username) throw new HttpError(400, 'own_account', 'Change your own password from the account page');
        const password = temporaryPassword();
        const hash = await Bun.password.hash(password);
        const updated = await sql.begin(async (tx) => {
          const [row] = await tx`update users set password_hash = ${hash} where username = ${username} returning id`;
          if (row) await tx`delete from sessions where user_id = ${row.id}`;
          return row;
        });
        if (!updated) throw new HttpError(404, 'user_not_found');
        clearFailures(username);
        return json({ ok: true, temporaryPassword: password });
      }),
    },

    '/api/account': {
      /** Deletes the account; its sessions, profile and logs go with it (on delete cascade). */
      DELETE: handle(async (req) => {
        requireAppHeader(req);
        const user = await requireUser(req);
        await sql`delete from users where id = ${user.id}`;
        return json({ ok: true }, { headers: { 'Set-Cookie': clearedCookie(config.cookieSecure) } });
      }),
    },
  },
  fetch: () => json({ code: 'not_found', message: 'Not found' }, { status: 404 }),
});

console.log(`LelapTrack API listening on port ${server.port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await server.stop();
    await sql.close();
    process.exit(0);
  });
}
