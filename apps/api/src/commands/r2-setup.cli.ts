import "dotenv/config";
import {
  S3Client,
  HeadBucketCommand,
  CreateBucketCommand,
  GetBucketLifecycleConfigurationCommand,
  PutBucketLifecycleConfigurationCommand,
  PutBucketCorsCommand,
} from "@aws-sdk/client-s3";
import { StorageConfig } from "../modules/listings/storage.config.js";

/** Dry run by default. No credentials, presigned URLs or response bodies are printed. */
async function main() {
  const config = new StorageConfig();
  const origins = (process.env.WEB_ORIGINS || "http://localhost:3100")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  for (const value of origins) {
    const url = new URL(value);
    if (url.origin !== value || !["http:", "https:"].includes(url.protocol))
      throw new Error("Invalid WEB_ORIGINS");
  }
  console.log(
    "Plan: one public media bucket; browser upload CORS for configured origins; expire staging/v2/ after one day. No expiry on optimized media/.",
  );
  if (!process.argv.includes("--apply")) {
    console.log(
      "Dry run only. Use --apply after setting R2 credentials and MEDIA_ENABLED=true.",
    );
    return;
  }
  config.assertReady(false);
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_SETUP_ACCESS_KEY_ID || config.accessKeyId,
      secretAccessKey:
        process.env.R2_SETUP_SECRET_ACCESS_KEY || config.secretAccessKey,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    maxAttempts: 2,
  });
  try {
    const Bucket = config.bucket;
    try {
      await client.send(new HeadBucketCommand({ Bucket }));
    } catch (error) {
      if (
        (error as { $metadata?: { httpStatusCode?: number } }).$metadata
          ?.httpStatusCode !== 404
      )
        throw error;
      await client.send(new CreateBucketCommand({ Bucket }));
    }
    await client.send(
      new PutBucketCorsCommand({
        Bucket,
        CORSConfiguration: {
          CORSRules: [
            {
              AllowedOrigins: origins,
              AllowedMethods: ["PUT"],
              AllowedHeaders: ["Content-Type", "Cache-Control"],
              ExposeHeaders: ["ETag"],
              MaxAgeSeconds: 3600,
            },
            {
              AllowedOrigins: ["*"],
              AllowedMethods: ["GET", "HEAD"],
              AllowedHeaders: ["Range"],
              ExposeHeaders: [
                "Content-Length",
                "Content-Range",
                "Accept-Ranges",
              ],
              MaxAgeSeconds: 86400,
            },
          ],
        },
      }),
    );
    let existing;
    try {
      existing = await client.send(
        new GetBucketLifecycleConfigurationCommand({
          Bucket: config.bucket,
        }),
      );
    } catch (error) {
      if ((error as { name?: string }).name !== "NoSuchLifecycleConfiguration")
        throw error;
    }
    await client.send(
      new PutBucketLifecycleConfigurationCommand({
        Bucket: config.bucket,
        LifecycleConfiguration: {
          Rules: [
            ...(existing?.Rules || []).filter(
              (r) => r.ID !== "dwell-staging-v2-24h",
            ),
            {
              ID: "dwell-staging-v2-24h",
              Status: "Enabled",
              Filter: { Prefix: "staging/v2/" },
              Expiration: { Days: 1 },
              AbortIncompleteMultipartUpload: { DaysAfterInitiation: 1 },
            },
          ],
        },
      }),
    );
    console.log(
      "R2 bucket, CORS and staging retention configured. Enable public access via a custom domain or a development r2.dev URL in the Dashboard. Only staging/v2/ expires; media/ is retained.",
    );
  } finally {
    client.destroy();
  }
}
main().catch(() => {
  console.error(
    "R2 setup failed. Check credentials, bucket permissions and configuration; details omitted.",
  );
  process.exitCode = 1;
});
