/** Reads and checks the API's settings; a missing or wrong value stops start-up with a clear message. */
export interface Config {
  databaseUrl: string;
  port: number;
  /** Send the session cookie only over HTTPS. Turn on whenever the API is served over HTTPS. */
  cookieSecure: boolean;
  sessionDays: number;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const problems: string[] = [];

  const databaseUrl = env.DATABASE_URL ?? '';
  if (!/^postgres(ql)?:\/\/.+/.test(databaseUrl)) problems.push('DATABASE_URL must be a postgres:// connection string');

  const port = Number(env.PORT ?? '8787');
  if (!Number.isInteger(port) || port < 1 || port > 65535) problems.push('PORT must be a number between 1 and 65535');

  const secure = (env.COOKIE_SECURE ?? 'false').toLowerCase();
  if (secure !== 'true' && secure !== 'false') problems.push('COOKIE_SECURE must be true or false');

  const sessionDays = Number(env.SESSION_DAYS ?? '30');
  if (!Number.isInteger(sessionDays) || sessionDays < 1 || sessionDays > 365) problems.push('SESSION_DAYS must be between 1 and 365');

  if (problems.length) throw new Error(`Invalid configuration:\n- ${problems.join('\n- ')}`);
  return { databaseUrl, port, cookieSecure: secure === 'true', sessionDays };
}
