import { Injectable, ServiceUnavailableException } from "@nestjs/common";

/** R2 credentials are server-only. No AWS credential-provider fallback. */
@Injectable()
export class StorageConfig {
  readonly accountId = process.env.R2_ACCOUNT_ID || "";
  readonly accessKeyId = process.env.R2_ACCESS_KEY_ID || "";
  readonly secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || "";
  readonly bucket = process.env.R2_BUCKET || "";
  readonly publicOrigin = process.env.R2_PUBLIC_ORIGIN || "";
  readonly enabled = process.env.MEDIA_ENABLED === "true";
  assertReady(requirePublicOrigin = true) {
    if (
      !this.enabled ||
      !/^[a-f0-9]{32}$/i.test(this.accountId) ||
      !this.accessKeyId ||
      !this.secretAccessKey ||
      !this.bucket.trim()
    ) {
      throw new ServiceUnavailableException("Kho media R2 chưa được cấu hình.");
    }
    if (requirePublicOrigin) this.publicUrl("media/config-check");
  }
  publicUrl(key: string) {
    let origin: URL;
    try {
      origin = new URL(this.publicOrigin);
    } catch {
      throw new ServiceUnavailableException(
        "Tên miền media chưa được cấu hình.",
      );
    }
    if (origin.protocol !== "https:" || origin.origin !== this.publicOrigin)
      throw new ServiceUnavailableException(
        "Tên miền media chưa được cấu hình.",
      );
    return `${origin.origin}/${key.split("/").map(encodeURIComponent).join("/")}`;
  }
}

// Versioned staging separates new grants from unfinished jobs in the former buckets.
export const MEDIA_STAGING_PREFIX = "staging/v2/";
export const IMAGE_STAGING_PREFIX = `${MEDIA_STAGING_PREFIX}images/`;
export const mediaObjectKey = (id: string, kind: string) =>
  `media/${id}.${kind === "VIDEO" ? "mp4" : "webp"}`;
