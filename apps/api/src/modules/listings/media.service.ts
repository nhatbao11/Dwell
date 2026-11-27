import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  type OnModuleDestroy,
} from "@nestjs/common";
import { Worker } from "bullmq";
import { Redis } from "ioredis";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, stat, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
import { fileTypeFromBuffer, fileTypeFromFile } from "file-type";
import { PrismaService } from "../../database/prisma.service.js";
import {
  IMAGE_STAGING_PREFIX,
  MEDIA_STAGING_PREFIX,
  mediaObjectKey,
} from "./storage.config.js";
import { MediaQueueConfig } from "./media-queue.config.js";
import { MediaWorkerCapacity } from "./media-worker-capacity.js";
import { StorageService } from "./storage.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { UploadDto } from "./listings.dto.js";

const exec = promisify(execFile);
import { MediaJobQueue, MEDIA_QUEUE, IMAGE_QUEUE } from "./media-job.queue.js";
import { SubmissionCoordinator } from "./submission-coordinator.service.js";
@Injectable()
export class MediaService implements OnModuleDestroy {
  private readonly logger = new Logger(MediaService.name);
  private readonly workers: Worker[] = [];
  private cleanupRunning = false;
  private consumer?: Redis;
  private cleanupTimer?: NodeJS.Timeout;
  private submissionTimer?: NodeJS.Timeout;
  constructor(
    private readonly db: PrismaService,
    private readonly storage: StorageService,
    private readonly redis: MediaQueueConfig,
    private readonly jobs: MediaJobQueue,
    private readonly submissions: SubmissionCoordinator,
  ) {}
  async create(ownerId: string, input: UploadDto) {
    this.storage.assertReady();
    const [asset] = await this.db.$transaction((tx) =>
      this.reserveBatch(ownerId, [input], tx),
    );
    if (asset.status === "READY")
      return {
        id: asset.id,
        existing: true,
        asset: await this.describe(asset),
      };
    if (asset.status === "PROCESSING")
      return { id: asset.id, existing: true, expiresAt: asset.expiresAt };
    return {
      id: asset.id,
      uploadUrl: await this.storage.uploadUrl(
        asset.stagingKey,
        asset.mime,
        asset.size,
      ),
      headers: { "Content-Type": asset.mime, "Cache-Control": "no-store" },
      expiresIn: 300,
      expiresAt: asset.expiresAt,
    };
  }
  /** One owner lock, quota check, global budget reservation and bulk insert per submission. */
  async reserveBatch(
    ownerId: string,
    inputs: UploadDto[],
    tx: Prisma.TransactionClient,
  ) {
    if (!inputs.length) return [];
    this.storage.assertReady();
    for (const input of inputs)
      if (
        !["video/mp4", "video/quicktime"].includes(input.mime) &&
        input.size > 10 * 1024 * 1024
      )
        throw new BadRequestException("Ảnh tối đa 10 MB.");
    await tx.$queryRaw`SELECT id FROM dwell.users WHERE id=${ownerId} FOR UPDATE`;
    const existing = await tx.mediaAsset.findMany({
      where: {
        ownerId,
        fingerprint: { in: inputs.map((v) => v.fingerprint) },
        OR: [
          { status: "READY", mediaKey: { not: null } },
          {
            status: { in: ["PENDING", "PROCESSING"] },
            stagingKey: { startsWith: MEDIA_STAGING_PREFIX },
            // A fresh signed PUT must not outlive an almost-expired staging record.
            expiresAt: { gt: new Date(Date.now() + 10 * 60000) },
          },
        ],
      },
      orderBy: { createdAt: "desc" },
    });
    const matches = (
      a: { fingerprint: string | null; mime: string; size: number },
      b: UploadDto,
    ) =>
      a.fingerprint === b.fingerprint && a.mime === b.mime && a.size === b.size;
    const fresh = inputs.filter(
      (v, index) =>
        !existing.some((a) => matches(a, v)) &&
        inputs.findIndex((other) => matches(other, v)) === index,
    );
    if (fresh.length) {
      if (!process.env.REDIS_URL)
        throw new ServiceUnavailableException(
          "Worker media chưa được cấu hình.",
        );
      const volume = await tx.mediaAsset.aggregate({
        where: { ownerId, createdAt: { gt: new Date(Date.now() - 86400000) } },
        _count: { _all: true },
        _sum: { size: true },
      });
      if (
        (volume._sum.size || 0) + fresh.reduce((n, v) => n + v.size, 0) >
        1024 * 1024 * 1024
      )
        throw new BadRequestException("Đã đạt giới hạn upload 1 GB/ngày.");
      if (volume._count._all + fresh.length > 100)
        throw new BadRequestException("Đã đạt giới hạn 100 tệp/ngày.");
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(437705943)`;
      const [budget] = await tx.$queryRaw<
        { bytes: bigint }[]
      >`SELECT COALESCE(sum(stored_bytes * CASE WHEN storage_key IS NOT NULL AND public_key IS NOT NULL THEN 2 ELSE 1 END + CASE WHEN staging_deleted_at IS NULL THEN size ELSE 0 END + CASE WHEN status IN ('PENDING','PROCESSING') THEN CASE WHEN kind='VIDEO' THEN 26214400 ELSE 4456448 END ELSE 0 END),0)::bigint AS bytes FROM dwell.media_assets`;
      const cap = Number(process.env.MEDIA_STORAGE_BUDGET_BYTES || 8000000000);
      const reserve = fresh.reduce(
        (n, v) =>
          n + v.size + (v.mime.startsWith("video/") ? 25 : 4.25) * 1024 * 1024,
        0,
      );
      if (
        !Number.isFinite(cap) ||
        cap < 1 ||
        Number(budget.bytes) + reserve > cap
      )
        throw new BadRequestException(
          "Đã đạt ngân sách media của môi trường này.",
        );
      const data = fresh.map((v) => {
        const kind = v.mime.startsWith("video/") ? "VIDEO" : "IMAGE";
        return {
          ...v,
          id: randomUUID(),
          ownerId,
          kind,
          stagingKey: `${kind === "IMAGE" ? IMAGE_STAGING_PREFIX : MEDIA_STAGING_PREFIX}${ownerId}/${randomUUID()}`,
          expiresAt: new Date(Date.now() + 3600000),
        };
      });
      await tx.mediaAsset.createMany({ data });
      existing.push(
        ...(await tx.mediaAsset.findMany({
          where: { id: { in: data.map((v) => v.id) } },
        })),
      );
    }
    return inputs.map((v) => existing.find((a) => matches(a, v))!);
  }
  async complete(ownerId: string, id: string) {
    const asset = await this.db.mediaAsset.findFirst({
      where: { id, ownerId },
    });
    if (!asset) throw new NotFoundException();
    if (!asset.mediaKey && !asset.stagingKey.startsWith(MEDIA_STAGING_PREFIX))
      throw new BadRequestException(
        "Media thuộc cấu hình lưu trữ cũ. Tải lại tệp để dùng bucket hiện tại.",
      );
    if (["READY", "PROCESSING"].includes(asset.status))
      return { accepted: true };
    if (asset.expiresAt <= new Date() || asset.status === "REJECTED")
      throw new BadRequestException("Upload đã hết hạn hoặc tệp không hợp lệ.");
    await this.jobs.enqueue(
      id,
      3500,
      asset.stagingKey.startsWith(IMAGE_STAGING_PREFIX)
        ? IMAGE_QUEUE
        : MEDIA_QUEUE,
    );
    return { accepted: true };
  }
  async get(ownerId: string, id: string) {
    const asset = await this.db.mediaAsset.findFirst({
      where: { id, ownerId },
    });
    if (!asset) throw new NotFoundException();
    return this.describe(asset);
  }
  async batch(ownerId: string, ids: string[]) {
    const assets = await this.db.mediaAsset.findMany({
      where: { ownerId, id: { in: ids } },
    });
    if (assets.length !== ids.length) throw new NotFoundException();
    return Promise.all(assets.map((asset) => this.describe(asset)));
  }
  async describe(asset: {
    id: string;
    name: string;
    kind: string;
    status: string;
    mediaKey: string | null;
    thumbnailKey?: string | null;
    width: number | null;
    height: number | null;
    seconds: number | null;
    size: number;
    fingerprint: string | null;
  }) {
    return {
      id: asset.id,
      name: asset.name,
      kind: asset.kind,
      status: asset.status,
      width: asset.width,
      height: asset.height,
      seconds: asset.seconds,
      size: asset.size,
      fingerprint: asset.fingerprint,
      thumbnailUrl:
        asset.status === "READY" && asset.thumbnailKey
          ? this.storage.publicUrl(asset.thumbnailKey)
          : null,
      url:
        asset.status === "READY" && asset.mediaKey
          ? this.storage.publicUrl(asset.mediaKey)
          : null,
    };
  }
  async validate(id: string) {
    const asset = await this.db.mediaAsset.findUnique({ where: { id } });
    if (!asset || asset.status === "READY" || asset.status === "REJECTED")
      return;
    // Legacy uploads remain untouched until their original bucket/data migration is reviewed.
    if (!asset.stagingKey.startsWith(MEDIA_STAGING_PREFIX)) return;
    if (asset.expiresAt <= new Date()) {
      await this.db.mediaAsset.update({
        where: { id },
        data: { status: "REJECTED" },
      });
      await this.discardStaging(asset).catch(() => undefined);
      return;
    }
    await this.db.mediaAsset.update({
      where: { id },
      data: { status: "PROCESSING" },
    });
    const directory =
      asset.kind === "VIDEO"
        ? await mkdtemp(join(tmpdir(), "dwell-media-"))
        : undefined;
    try {
      const file = directory ? join(directory, "input.mp4") : undefined;
      const input = file
        ? undefined
        : await this.storage.download(asset.stagingKey, asset.size);
      const fingerprint = file
        ? await this.storage.downloadToFile(asset.stagingKey, asset.size, file)
        : createHash("sha256").update(input!).digest("hex");
      let outputFile: string | undefined;
      let thumbnail: Buffer | undefined;
      let body: Buffer | undefined,
        mime: string,
        width: number,
        height: number,
        seconds: number | null = null;
      try {
        if (fingerprint !== asset.fingerprint)
          throw new Error("Fingerprint mismatch");
        const type = file
          ? await fileTypeFromFile(file)
          : await fileTypeFromBuffer(input!);
        // Browsers often infer MIME from the filename. Decode supported images by
        // their actual bytes; the original is never published, only the encoded WebP.
        const supportedImage = [
          "image/jpeg",
          "image/png",
          "image/webp",
        ].includes(type?.mime ?? "");
        if (
          asset.kind === "IMAGE" ? !supportedImage : type?.mime !== asset.mime
        )
          throw new Error("Invalid file type");
        if (asset.kind === "IMAGE") {
          const image = sharp(input!, {
            limitInputPixels: 40000000,
            animated: false,
          });
          const metadata = await image.metadata();
          width = metadata.width;
          height = metadata.height;
          const optimized = await image
            .rotate()
            .resize({
              width: 1920,
              height: 1920,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 80 })
            .toBuffer({ resolveWithObject: true });
          body = optimized.data;
          width = optimized.info.width;
          height = optimized.info.height;
          mime = "image/webp";
          thumbnail = await sharp(body)
            .resize({
              width: 640,
              height: 640,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 72 })
            .toBuffer();
          if (thumbnail.length > 256 * 1024)
            throw new Error("Thumbnail exceeds budget");
        } else {
          const { stdout } = await exec(
            process.env.FFPROBE_PATH || "ffprobe",
            [
              "-v",
              "error",
              "-protocol_whitelist",
              "file,pipe",
              "-show_format",
              "-show_streams",
              "-of",
              "json",
              file!,
            ],
            { timeout: 30000, maxBuffer: 1024 * 1024 },
          );
          const result = JSON.parse(stdout) as {
            format: { duration: string };
            streams: {
              codec_type: string;
              codec_name: string;
              width: number;
              height: number;
            }[];
          };
          const stream = result.streams.find((s) => s.codec_type === "video");
          const duration = Number(result.format.duration);
          seconds = Number.isFinite(duration) ? duration : null;
          if (
            !stream ||
            !["h264", "hevc"].includes(stream.codec_name) ||
            Math.max(stream.width, stream.height) < 1280 ||
            Math.min(stream.width, stream.height) < 720 ||
            stream.width * stream.height > 3840 * 2160
          )
            throw new Error("Invalid video");
          const output = join(directory!, "output.mp4");
          await exec(
            process.env.FFMPEG_PATH || "ffmpeg",
            [
              "-nostdin",
              "-v",
              "error",
              "-protocol_whitelist",
              "file,pipe",
              "-i",
              file!,
              "-map",
              "0:v:0",
              "-map",
              "0:a:0?",
              "-vf",
              "scale=w='min(iw,if(gte(iw,ih),1280,720))':h='min(ih,if(gte(iw,ih),720,1280))':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,fps=30",
              "-c:v",
              "libx264",
              "-threads",
              "2",
              "-preset",
              "fast",
              "-crf",
              "26",
              "-maxrate",
              "2500k",
              "-bufsize",
              "5000k",
              "-pix_fmt",
              "yuv420p",
              "-c:a",
              "aac",
              "-b:a",
              "96k",
              "-movflags",
              "+faststart",
              "-map_metadata",
              "-1",
              output,
            ],
            { timeout: 180000, maxBuffer: 1024 * 1024 },
          );
          // FFmpeg auto-rotates before scaling; persist the actual encoded dimensions.
          const probe = await exec(
            process.env.FFPROBE_PATH || "ffprobe",
            [
              "-v",
              "error",
              "-select_streams",
              "v:0",
              "-show_entries",
              "stream=width,height",
              "-of",
              "json",
              output,
            ],
            { timeout: 30000, maxBuffer: 1024 * 1024 },
          );
          const encoded = (
            JSON.parse(probe.stdout) as {
              streams: { width: number; height: number }[];
            }
          ).streams[0];
          if (
            !encoded ||
            !Number.isFinite(encoded.width) ||
            !Number.isFinite(encoded.height)
          )
            throw new Error("Invalid encoded video");
          width = encoded.width;
          height = encoded.height;
          outputFile = output;
          mime = "video/mp4";
        }
      } catch (error) {
        if (
          error instanceof Error &&
          "code" in error &&
          error.code === "ENOENT"
        )
          throw error;
        await this.db.mediaAsset.update({
          where: { id },
          data: { status: "REJECTED" },
        });
        await this.discardStaging(asset).catch(() => undefined);
        return;
      }
      const outputSize = outputFile
        ? (await stat(outputFile)).size
        : body!.length;
      if (outputSize > (asset.kind === "VIDEO" ? 150 : 4) * 1024 * 1024) {
        await this.db.mediaAsset.update({
          where: { id },
          data: { status: "REJECTED" },
        });
        await this.discardStaging(asset).catch(() => undefined);
        return;
      }
      // Write the optimized object once. The still-valid staging PUT cannot replace this key.
      const key = mediaObjectKey(asset.id, asset.kind);
      if (outputFile)
        await this.storage.putFile(key, outputFile, outputSize, mime);
      else await this.storage.put(key, body!, mime);
      const thumbnailKey = thumbnail ? `media/${asset.id}.thumb.webp` : null;
      if (thumbnail && thumbnailKey)
        await this.storage.put(thumbnailKey, thumbnail, "image/webp");
      await this.db.mediaAsset.update({
        where: { id },
        data: {
          status: "READY",
          mediaKey: key,
          thumbnailKey,
          storedBytes: outputSize + (thumbnail?.length || 0),
          width,
          height,
          seconds,
          fingerprint,
        },
      });
      await this.discardStaging(asset).catch(() => undefined);
    } finally {
      if (directory) await rm(directory, { recursive: true, force: true });
    }
  }
  private async discardStaging(asset: { id: string; stagingKey: string }) {
    await this.storage.remove(asset.stagingKey);
    await this.db.mediaAsset.update({
      where: { id: asset.id },
      data: { stagingDeletedAt: new Date() },
    });
  }
  async cleanup() {
    const rows = await this.db.mediaAsset.findMany({
      where: {
        expiresAt: { lt: new Date() },
        stagingDeletedAt: null,
        stagingKey: { startsWith: MEDIA_STAGING_PREFIX },
      },
      take: 100,
      select: { id: true, stagingKey: true },
    });
    if (rows.length) {
      await this.storage.removeMany(rows.map((r) => r.stagingKey));
      await this.db.mediaAsset.updateMany({
        where: { id: { in: rows.map((r) => r.id) } },
        data: { stagingDeletedAt: new Date() },
      });
      await this.db.mediaAsset.updateMany({
        where: { id: { in: rows.map((r) => r.id) }, status: { not: "READY" } },
        data: { status: "REJECTED" },
      });
    }
  }
  async startWorker() {
    const capacity = new MediaWorkerCapacity();
    this.storage.assertReady();
    await exec(process.env.FFPROBE_PATH || "ffprobe", ["-version"], {
      timeout: 10000,
      maxBuffer: 1024 * 1024,
    });
    await exec(process.env.FFMPEG_PATH || "ffmpeg", ["-version"], {
      timeout: 10000,
      maxBuffer: 1024 * 1024,
    });
    if (!process.env.REDIS_URL)
      throw new Error("REDIS_URL is required for media worker");
    this.consumer = new Redis(this.redis.workerConnection());
    this.consumer.on("error", () => undefined);
    // Existing grants retain the legacy queue; new images have a separate lane.
    for (const queue of [MEDIA_QUEUE, IMAGE_QUEUE]) {
      const worker = new Worker(
        queue,
        async (job) =>
          capacity.run(async () => {
            await this.validate(String(job.data.id));
            await this.submissions
              .assetFinished(String(job.data.id))
              .catch((error: unknown) => this.logger.error(error));
          }),
        {
          connection: this.consumer,
          concurrency: Math.min(queue === IMAGE_QUEUE ? 2 : 1, capacity.limit),
          drainDelay: 30,
          stalledInterval: 300000,
        },
      );
      this.workers.push(worker);
      worker.on("error", (error) =>
        this.logger.error(`Media worker ${queue}: ${error.message}`),
      );
      worker.on("failed", (job, error) => {
        this.logger.warn(`Media job ${job?.id} failed: ${error.message}`);
        if (job && job.attemptsMade >= (job.opts.attempts || 1))
          void this.db.mediaAsset
            .updateMany({
              where: { id: String(job.data.id), status: { not: "READY" } },
              data: { status: "REJECTED" },
            })
            .catch((error: unknown) => this.logger.error(error));
      });
      await worker.waitUntilReady();
    }
    const clean = async () => {
      if (this.cleanupRunning) return;
      this.cleanupRunning = true;
      try {
        await this.cleanup();
      } catch (error) {
        this.logger.error("Media cleanup failed", error);
      } finally {
        this.cleanupRunning = false;
      }
    };
    await clean();
    await this.submissions
      .reconcile()
      .catch((error: unknown) => this.logger.error(error));
    this.submissionTimer = setInterval(() => {
      void this.submissions
        .reconcile()
        .catch((error: unknown) => this.logger.error(error));
    }, 15000);
    this.submissionTimer.unref();
    this.cleanupTimer = setInterval(
      () => {
        void clean();
      },
      15 * 60 * 1000,
    );
    this.cleanupTimer.unref();
  }
  async onModuleDestroy() {
    if (this.submissionTimer) clearInterval(this.submissionTimer);
    if (this.cleanupTimer) clearInterval(this.cleanupTimer);
    const workers = this.workers.splice(0);
    const consumer = this.consumer;
    this.consumer = undefined;
    await Promise.all(workers.map((worker) => worker.close()));
    consumer?.disconnect();
  }
}
