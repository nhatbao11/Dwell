import { createRequire } from 'node:module';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { transpileModule, ScriptTarget, ModuleKind } from 'typescript';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'public/media-preview/ffmpeg-0.12.10');
await mkdir(output, { recursive: true });
const core = require.resolve('@ffmpeg/core');
await copyFile(core, join(output, 'ffmpeg-core.js'));
await copyFile(join(dirname(core), 'ffmpeg-core.wasm'), join(output, 'ffmpeg-core.wasm'));
await writeFile(
  join(output, 'NOTICE.txt'),
  '@ffmpeg/core 0.12.10, GPL-2.0-or-later. Unmodified build.\nSource and build scripts: https://github.com/ffmpegwasm/ffmpeg.wasm/tree/main/packages/core\nhttps://github.com/ffmpegwasm/ffmpeg.wasm/blob/main/LICENSE\n',
);
const source = await readFile(
  join(root, 'src/features/landlord/workers/video-preview.worker.ts'),
  'utf8',
);
const { outputText } = transpileModule(source, {
  compilerOptions: { target: ScriptTarget.ES2020, module: ModuleKind.None },
});
await writeFile(join(root, 'public/media-preview-worker.js'), outputText);
