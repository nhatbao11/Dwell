import { Injectable } from "@nestjs/common";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createReadStream, createWriteStream } from "node:fs";
import { createHash } from "node:crypto";
import { StorageConfig } from "./storage.config.js";
/** One public bucket: temporary source and immutable optimized media have separate keys. */
@Injectable()
export class StorageService {
  private client?: S3Client;
  constructor(private readonly config: StorageConfig) {}
  assertReady() {
    this.config.assertReady();
  }
  private connection() {
    this.config.assertReady();
    this.client ??= new S3Client({
      region: "auto",
      endpoint: `https://${this.config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
      },
      maxAttempts: 2,
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
    return this.client;
  }
  async uploadUrl(key: string, mime: string, size: number) {
    // Signing happens locally and makes zero requests to R2.
    return getSignedUrl(
      this.connection(),
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
        ContentType: mime,
        ContentLength: size,
        CacheControl: "no-store",
      }),
      {
        expiresIn: 300,
        signableHeaders: new Set(["content-type", "content-length"]),
      },
    );
  }
  publicUrl(key: string) {
    return this.config.publicUrl(key);
  }
  async verifyUpload(key: string, size: number, mime: string) {
    const result = await this.connection().send(
      new HeadObjectCommand({ Bucket: this.config.bucket, Key: key }),
      { abortSignal: AbortSignal.timeout(10000) },
    );
    return (
      result.ContentLength === size &&
      result.ContentType?.split(";")[0] === mime
    );
  }
  async download(key: string, expectedSize: number) {
    const result = await this.connection().send(
      new GetObjectCommand({ Bucket: this.config.bucket, Key: key }),
      { abortSignal: AbortSignal.timeout(60000) },
    );
    const body = result.Body;
    if (!(body instanceof Readable)) throw new Error("Expected Node stream");
    if (result.ContentLength !== expectedSize) {
      body.destroy();
      throw new Error("Unexpected object size");
    }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const part of body) {
      const chunk = Buffer.from(part as Uint8Array);
      size += chunk.length;
      if (size > expectedSize) {
        body.destroy();
        throw new Error("Object too large");
      }
      chunks.push(chunk);
    }
    if (size !== expectedSize) throw new Error("Incomplete object");
    return Buffer.concat(chunks);
  }
  async put(key: string, body: Buffer, mime: string) {
    await this.connection().send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
        Body: body,
        ContentType: mime,
        CacheControl: "public, max-age=86400, s-maxage=604800, immutable",
      }),
      { abortSignal: AbortSignal.timeout(60000) },
    );
  }
  async downloadToFile(key: string, expectedSize: number, path: string) {
    const result = await this.connection().send(
      new GetObjectCommand({ Bucket: this.config.bucket, Key: key }),
      { abortSignal: AbortSignal.timeout(60000) },
    );
    const source = result.Body;
    if (!(source instanceof Readable)) throw new Error("Expected Node stream");
    if (result.ContentLength !== expectedSize) {
      source.destroy();
      throw new Error("Unexpected object size");
    }
    const hash = createHash("sha256");
    let bytes = 0;
    const meter = new Transform({
      transform(chunk: Buffer, _encoding, callback) {
        bytes += chunk.length;
        if (bytes > expectedSize)
          return callback(new Error("Object too large"));
        hash.update(chunk);
        callback(null, chunk);
      },
    });
    await pipeline(source, meter, createWriteStream(path), {
      signal: AbortSignal.timeout(60000),
    });
    if (bytes !== expectedSize) throw new Error("Incomplete object");
    return hash.digest("hex");
  }
  async putFile(key: string, path: string, size: number, mime: string) {
    const body = createReadStream(path);
    try {
      await this.connection().send(
        new PutObjectCommand({
          Bucket: this.config.bucket,
          Key: key,
          Body: body,
          ContentLength: size,
          ContentType: mime,
          CacheControl: "public, max-age=86400, s-maxage=604800, immutable",
        }),
        { abortSignal: AbortSignal.timeout(60000) },
      );
    } finally {
      body.destroy();
    }
  }
  async remove(key: string) {
    await this.connection().send(
      new DeleteObjectCommand({ Bucket: this.config.bucket, Key: key }),
      { abortSignal: AbortSignal.timeout(10000) },
    );
  }
  async removeMany(keys: string[]) {
    if (!keys.length) return;
    const result = await this.connection().send(
      new DeleteObjectsCommand({
        Bucket: this.config.bucket,
        Delete: { Quiet: true, Objects: keys.map((Key) => ({ Key })) },
      }),
    );
    if (result.Errors?.length) throw new Error("Media cleanup incomplete");
  }
}
