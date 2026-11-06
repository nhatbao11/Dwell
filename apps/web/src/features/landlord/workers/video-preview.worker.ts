/** Compiled to a classic, same-origin worker by prepare-video-preview.mjs. */
(() => {
  interface Core {
    FS: {
      mkdir(path: string): void;
      filesystems: { WORKERFS: unknown };
      mount(fs: unknown, options: unknown, path: string): void;
      readFile(path: string, options?: { encoding: string }): Uint8Array | string;
    };
    ffprobe(...args: string[]): void;
    exec(...args: string[]): void;
    ret: number;
    reset(): void;
    setTimeout(ms: number): void;
    setProgress(callback: (event: { progress: number }) => void): void;
  }
  const scope = self as unknown as {
    location: Location;
    importScripts(url: string): void;
    createFFmpegCore(options: { mainScriptUrlOrBlob: string }): Promise<Core>;
    onmessage: ((event: MessageEvent<{ file: File }>) => void) | null;
    postMessage(data: unknown, transfer?: Transferable[]): void;
  };
  scope.onmessage = async ({ data: { file } }) => {
    try {
      const coreURL = new URL('/media-preview/ffmpeg-0.12.10/ffmpeg-core.js', scope.location.href)
        .href;
      scope.importScripts(coreURL);
      const core = await scope.createFFmpegCore({
        mainScriptUrlOrBlob: `${coreURL}#${btoa(JSON.stringify({ wasmURL: coreURL.replace('.js', '.wasm') }))}`,
      });
      // WORKERFS reads slices from the browser File, avoiding a second full input copy in WASM RAM.
      core.FS.mkdir('/input');
      core.FS.mount(
        core.FS.filesystems.WORKERFS,
        { blobs: [{ name: 'source', data: file }] },
        '/input',
      );
      core.setTimeout(150_000);
      core.ffprobe(
        '-v',
        'error',
        '-protocol_whitelist',
        'file,pipe',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height:format=duration',
        '-of',
        'json',
        '-o',
        '/probe.json',
        '/input/source',
      );
      // core 0.12.10 may leave ret=-1 after a successful ffprobe. Validate its JSON output below.
      core.reset();
      const probe = JSON.parse(core.FS.readFile('/probe.json', { encoding: 'utf8' }) as string);
      const metadata = {
        seconds: Number(probe.format?.duration),
        width: Number(probe.streams?.[0]?.width),
        height: Number(probe.streams?.[0]?.height),
      };
      if (!Number.isFinite(metadata.seconds) || !metadata.width || !metadata.height)
        throw new Error('No video stream');
      scope.postMessage({ type: 'metadata', ...metadata });
      if (metadata.width * metadata.height > 3840 * 2160)
        throw new Error('Video exceeds 4K input limit');
      core.setProgress(({ progress }) =>
        scope.postMessage({
          type: 'progress',
          percent: Math.max(0, Math.min(99, Math.round(progress * 100))),
        }),
      );
      core.setTimeout(150_000);
      // This is a small local preview only. The original remains unchanged for final submission.
      core.exec(
        '-protocol_whitelist',
        'file,pipe',
        '-i',
        '/input/source',
        '-t',
        '61',
        '-map',
        '0:v:0',
        '-map',
        '0:a:0?',
        '-vf',
        "scale=w='min(640,iw)':h='min(640,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
        '-r',
        '24',
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-crf',
        '28',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '64k',
        '-movflags',
        '+faststart',
        '/preview.mp4',
      );
      if (core.ret !== 0) throw new Error('Preview conversion failed');
      const bytes = core.FS.readFile('/preview.mp4') as Uint8Array<ArrayBuffer>;
      scope.postMessage({ type: 'complete', bytes: bytes.buffer }, [bytes.buffer]);
    } catch (error) {
      console.warn('Local video preview conversion failed', error);
      scope.postMessage({ type: 'error' });
    }
  };
})();
