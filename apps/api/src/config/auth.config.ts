import { Injectable } from "@nestjs/common";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
export const TOKEN_ISSUER = "dwell-api";
export const ACCESS_AUDIENCE = "dwell-clients";
export const REFRESH_AUDIENCE = "dwell-refresh";

export function readAuthSecrets(env: NodeJS.ProcessEnv) {
  const accessSecret = env.JWT_ACCESS_SECRET;
  const refreshSecret = env.JWT_REFRESH_SECRET;
  if (
    !accessSecret ||
    !refreshSecret ||
    Buffer.byteLength(accessSecret) < 32 ||
    Buffer.byteLength(refreshSecret) < 32
  ) {
    throw new Error(
      "JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must each contain at least 32 bytes.",
    );
  }
  if (accessSecret === refreshSecret)
    throw new Error("Access and refresh JWT secrets must be different.");
  return { accessSecret, refreshSecret };
}

@Injectable()
export class AuthConfig {
  readonly accessSecret: string;
  readonly refreshSecret: string;
  constructor() {
    const secrets = readAuthSecrets(process.env);
    this.accessSecret = secrets.accessSecret;
    this.refreshSecret = secrets.refreshSecret;
  }
}
