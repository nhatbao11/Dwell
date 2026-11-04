import { Injectable } from "@nestjs/common";
import {
  DEFAULT_IPV6_SUBNET_PREFIX,
  normalizeIp,
  ThrottlerGuard,
} from "@nestjs/throttler";
import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

function isValidIpAddress(candidate: string): boolean {
  if (!candidate || candidate.length > 64 || /[\r\n\s]/.test(candidate)) {
    return false;
  }
  const zoneIndex = candidate.indexOf("%");
  const bare = zoneIndex === -1 ? candidate : candidate.slice(0, zoneIndex);
  return isIP(bare) !== 0;
}

export function resolveTrustedClientTracker(
  req: {
    ip?: string;
    headers?: Record<string, string | string[] | undefined>;
  },
  proxySecret = process.env.PROXY_SHARED_SECRET,
  isVercel = process.env.VERCEL === "1",
  ipv6SubnetPrefix = DEFAULT_IPV6_SUBNET_PREFIX,
): string {
  const headers = req.headers || {};
  const clientIp =
    typeof headers["x-dwell-client-ip"] === "string"
      ? headers["x-dwell-client-ip"].trim()
      : "";
  const signature =
    typeof headers["x-dwell-proxy-signature"] === "string"
      ? headers["x-dwell-proxy-signature"].trim()
      : "";
  if (
    proxySecret &&
    isValidIpAddress(clientIp) &&
    /^[0-9a-f]{64}$/i.test(signature)
  ) {
    const expected = createHmac("sha256", proxySecret)
      .update(clientIp)
      .digest();
    const actual = Buffer.from(signature, "hex");
    if (
      expected.length === actual.length &&
      timingSafeEqual(expected, actual)
    ) {
      return `bff:${normalizeIp(clientIp, ipv6SubnetPrefix)}`;
    }
  }
  if (isVercel && typeof headers["x-real-ip"] === "string") {
    const edgeIp = headers["x-real-ip"].trim();
    if (isValidIpAddress(edgeIp)) {
      return `edge:${normalizeIp(edgeIp, ipv6SubnetPrefix)}`;
    }
  }
  const fallbackIp =
    typeof req.ip === "string" && isValidIpAddress(req.ip.trim())
      ? normalizeIp(req.ip.trim(), ipv6SubnetPrefix)
      : "unknown";
  return fallbackIp;
}

@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(
    req: Record<string, unknown>,
  ): Promise<string> {
    return resolveTrustedClientTracker(
      req as {
        ip?: string;
        headers?: Record<string, string | string[] | undefined>;
      },
      process.env.PROXY_SHARED_SECRET,
      process.env.VERCEL === "1",
      this.ipv6SubnetPrefix,
    );
  }
}
