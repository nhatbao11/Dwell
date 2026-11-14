import assert from "node:assert/strict";
import { test } from "node:test";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, writeFile, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { MediaService } from "../dist/modules/listings/media.service.js";

const exec = promisify(execFile);
test(
  "real ffmpeg: HD input and Full HD/HEVC/rotated input produce HD output; short video accepts and sub-HD video rejects",
  {
    skip: process.env.RUN_MEDIA_VIDEO_TESTS !== "1",
    timeout: 300000,
  },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "dwell-video-test-"));
    try {
      for (const [
        name,
        size,
        codec,
        rotation,
        seconds,
        expectedWidth,
        expectedHeight,
      ] of [
        ["landscape", "1920x1080", "libx264", false, 30, 1280, 720],
        ["portrait", "1080x1920", "libx264", false, 30, 720, 1280],
        ["rotated", "1920x1080", "libx264", true, 30, 720, 1280],
        ["hevc", "1080x1920", "libx265", false, 30, 720, 1280],
        ["hd", "1280x720", "libx264", false, 30, 1280, 720],
        ["hd-portrait", "720x1280", "libx264", false, 30, 720, 1280],
        ["mov-h264", "1280x720", "libx264", false, 30, 1280, 720],
        ["mov-hevc", "720x1280", "libx265", false, 30, 720, 1280],
        ["too-small", "960x540", "libx264", false, 30, null, null],
        ["short", "1920x1080", "libx264", false, 2, 1280, 720],
      ]) {
        if (
          process.env.MEDIA_VIDEO_CASES &&
          !process.env.MEDIA_VIDEO_CASES.split(",").includes(name)
        )
          continue;
        const isMov = name.startsWith("mov-");
        const path = join(directory, `source-${name}.${isMov ? "mov" : "mp4"}`);
        await exec(
          process.env.FFMPEG_PATH || "ffmpeg",
          [
            "-nostdin",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            `color=c=blue:s=${size}:r=30`,
            "-t",
            String(seconds),
            "-c:v",
            codec,
            ...(codec === "libx265"
              ? ["-x265-params", "pools=1:frame-threads=1:log-level=error"]
              : []),
            "-threads",
            "2",
            "-preset",
            "ultrafast",
            "-pix_fmt",
            "yuv420p",
            path,
          ],
          { timeout: 60000 },
        );
        let input = path;
        if (rotation) {
          input = join(directory, "rotated.mp4");
          await exec(process.env.FFMPEG_PATH || "ffmpeg", [
            "-v",
            "error",
            "-i",
            path,
            "-c",
            "copy",
            "-metadata:s:v:0",
            "rotate=90",
            input,
          ]);
        }
        const source = await readFile(input);
        const asset = {
          id: `test-${name}`,
          ownerId: "test-owner",
          status: "PENDING",
          kind: "VIDEO",
          mime: isMov ? "video/quicktime" : "video/mp4",
          size: source.length,
          fingerprint: createHash("sha256").update(source).digest("hex"),
          stagingKey: "staging/v2/test",
          expiresAt: new Date(Date.now() + 3600000),
        };
        let reads = 0,
          writes = 0,
          removed = 0;
        const storage = {
          async downloadToFile(_key, expectedSize, target) {
            reads++;
            assert.equal(expectedSize, source.length);
            await writeFile(target, source);
            return asset.fingerprint;
          },
          async putFile(key, target, size, mime) {
            writes++;
            assert.equal(mime, "video/mp4");
            assert.equal((await stat(target)).size, size);
            assert.ok(size < 25 * 1024 * 1024);
            assert.equal(key, `media/${asset.id}.mp4`);
            const probe = await exec(process.env.FFPROBE_PATH || "ffprobe", [
              "-v",
              "error",
              "-show_streams",
              "-of",
              "json",
              target,
            ]);
            const stream = JSON.parse(probe.stdout).streams.find(
              (s) => s.codec_type === "video",
            );
            assert.equal(stream.codec_name, "h264");
            assert.equal(stream.sample_aspect_ratio, "1:1");
            assert.equal(stream.width, expectedWidth, name);
            assert.equal(stream.height, expectedHeight, name);
            assert.ok(
              !stream.side_data_list?.some(
                (s) => Math.abs(s.rotation || 0) % 360,
              ),
              "rotation must be baked into pixels",
            );
          },
          async remove() {
            removed++;
          },
        };
        const db = {
          mediaAsset: {
            async findUnique() {
              return { ...asset };
            },
            async update({ data }) {
              Object.assign(asset, data);
              return asset;
            },
          },
        };
        const service = new MediaService(db, storage, {});
        await service.validate(asset.id);
        assert.equal(reads, 1);
        if (expectedWidth !== null) {
          assert.equal(asset.status, "READY", name);
          assert.equal(asset.width, expectedWidth);
          assert.equal(asset.height, expectedHeight);
          assert.equal(asset.seconds, seconds);
          assert.equal(writes, 1);
          await service.validate(asset.id);
          assert.equal(reads, 1);
          assert.equal(writes, 1);
        } else {
          assert.equal(asset.status, "REJECTED");
          assert.equal(writes, 0);
        }
        assert.equal(removed, 1);
      }
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  },
);
