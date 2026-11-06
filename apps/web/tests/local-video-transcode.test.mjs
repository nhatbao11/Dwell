import assert from 'node:assert/strict';
import { test } from 'node:test';
import { transcodeLocalVideo } from '../src/features/landlord/local-video-transcode.ts';

test('local conversion retains original metadata, caches by File, and releases workers on success, failure and cancellation', async (t) => {
  const original = globalThis.Worker;
  const workers = [];
  class WorkerStub {
    terminated = false;
    constructor(url) {
      assert.equal(url, '/media-preview-worker.js');
      workers.push(this);
    }
    postMessage(data) {
      this.input = data;
    }
    terminate() {
      this.terminated = true;
    }
    emit(data) {
      this.onmessage?.({ data });
    }
  }
  globalThis.Worker = WorkerStub;
  const controllers = [];
  const signal = () => {
    const controller = new AbortController();
    controllers.push(controller);
    return controller.signal;
  };
  t.after(() => {
    controllers.forEach((controller) => controller.abort());
    if (original === undefined) delete globalThis.Worker;
    else globalThis.Worker = original;
  });
  const file = new File(['original'], 'phone.mov', { type: 'video/quicktime' });
  const progress = [];
  const promise = transcodeLocalVideo(file, signal(), (value) => progress.push(value));
  assert.equal(workers[0].input.file, file);
  workers[0].emit({ type: 'metadata', seconds: 33, width: 2160, height: 3840 });
  workers[0].emit({ type: 'progress', percent: 50 });
  workers[0].emit({ type: 'complete', bytes: new Uint8Array([1, 2, 3]).buffer });
  const result = await promise;
  assert.deepEqual(result.metadata, { seconds: 33, width: 2160, height: 3840 });
  assert.equal(result.blob.type, 'video/mp4');
  assert.deepEqual(progress, [50]);
  assert.equal(workers[0].terminated, true);
  assert.equal(workers[0].onmessage, null);
  assert.equal(await transcodeLocalVideo(file, signal(), () => {}), result);
  assert.equal(workers.length, 1);

  const second = new File(['second'], 'phone.mov');
  const controller = new AbortController();
  const cancelled = transcodeLocalVideo(second, controller.signal, () => {});
  controller.abort();
  await assert.rejects(cancelled, { name: 'AbortError' });
  assert.equal(workers[1].terminated, true);
  assert.equal(workers[1].onmessage, null);
  const retry = transcodeLocalVideo(second, signal(), () => {});
  assert.equal(workers.length, 3); // Same filename does not reuse a different File's preview.
  workers[2].emit({ type: 'error' });
  await assert.rejects(retry, /conversion failed/);
  assert.equal(workers[2].terminated, true);

  await assert.rejects(
    transcodeLocalVideo(file, AbortSignal.abort(), () => {}),
    { name: 'AbortError' },
  );
  assert.equal(workers.length, 3);
});
