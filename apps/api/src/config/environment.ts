export interface ApiEnvironment {
  host: string;
  port: number;
  webOrigins: string[];
}

/** Fail during startup instead of silently running with an invalid environment. */
export function readEnvironment(env: NodeJS.ProcessEnv): ApiEnvironment {
  const rawPort = env.PORT ?? "4000";
  if (
    !/^\d+$/.test(rawPort) ||
    Number(rawPort) < 1 ||
    Number(rawPort) > 65535
  ) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }
  const host = env.HOST?.trim() ?? "127.0.0.1";
  if (!host) throw new Error("HOST must not be empty.");
  const webOrigins = (env.WEB_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  for (const origin of webOrigins) {
    let url: URL;
    try {
      url = new URL(origin);
    } catch {
      throw new Error("WEB_ORIGINS must contain valid HTTP(S) origins.");
    }
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== origin) {
      throw new Error(
        "WEB_ORIGINS must contain exact HTTP(S) origins without paths.",
      );
    }
  }
  return { host, port: Number(rawPort), webOrigins: [...new Set(webOrigins)] };
}
