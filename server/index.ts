/**
 * LelapTrack API: accounts (username + password), sessions in an httpOnly cookie, and each
 * user's profile and sleep logs. Every data query is scoped to the signed-in user's id
 * (except admin endpoints which require role = 'admin').
 * Run with `docker compose up` (see docker-compose.yml). The `migrate` service prepares the
 * schema first; this process connects as the restricted lelaptrack_api role and runs no DDL.
 */
import { SQL } from 'bun';
import { clearFailures, clearedCookie, hashToken, isLockedOut, newToken, readToken, recordFailure, sessionCookie } from './auth.ts';
import { loadConfig, type Config } from './config.ts';
import { HttpError, parseCredentials, parseIds, parseLogs, parsePasswordChange, parseProfile } from './validate.ts';

let config: Config;
try {
  config = loadConfig(process.env);
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

const sql = new SQL(config.databaseUrl);

const sessionSeconds = config.sessionDays * 24 * 60 * 60;
/** Checked when a username does not exist, so a wrong username takes as long as a wrong password. */
const dummyHash = await Bun.password.hash('lelaptrack-timing-guard');

interface User {
  id: string;
  username: string;
  displayName: string;
  role: 'user' | 'admin';
}

type Handler = (req: Request) => Promise<Response>;

const json = (data: unknown, init?: ResponseInit) => Response.json(data, init);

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
  return row ? { id: row.id, username: row.username, displayName: row.display_name, role: row.role } : null;
}

async function requireUser(req: Request): Promise<User> {
  const user = await currentUser(req);
  if (!user) throw new HttpError(401, 'not_signed_in', 'Sign in first');
  return user;
}

async function requireAdmin(req: Request): Promise<User> {
  const user = await requireUser(req);
  if (user.role !== 'admin') throw new HttpError(403, 'forbidden', 'Admin only');
  return user;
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
        const [row] = await sql`
          insert into users (username, password_hash, display_name)
          values (${username}, ${hash}, ${displayName || username})
          on conflict (username) do nothing
          returning id, username, display_name, role`;
        if (!row) throw new HttpError(409, 'user_already_exists');
        return startSession({ id: row.id, username: row.username, displayName: row.display_name, role: row.role });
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
        return startSession({ id: row.id, username: row.username, displayName: row.display_name, role: row.role });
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
          await sql`
            insert into sleep_logs (user_id, id, entry_date, data, updated_at)
            select ${user.id}, e->>'id', (e->>'date')::date, e, now()
            from jsonb_array_elements(${JSON.stringify(logs)}::text::jsonb) as e
            on conflict (user_id, id) do update
              set entry_date = excluded.entry_date, data = excluded.data, updated_at = now()`;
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

    '/api/admin/overview': {
      GET: handle(async (req) => {
        await requireAdmin(req);
        const users = await sql`
          select id, username, display_name, role, created_at
          from users
          order by created_at desc`;
        const logs = await sql`
          select l.user_id, u.username, l.id, l.entry_date, l.data, l.updated_at
          from sleep_logs l
          join users u on u.id = l.user_id
          order by l.updated_at desc
          limit 50`;
        return json({ users, logs });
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