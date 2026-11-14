'use client';
import type {
  ListingAsset,
  ListingMediaRef,
  ListingWrite,
  OwnerListing,
  SubmissionGrant,
} from '@dwell/types';
import { accessRequest } from '@/lib/auth-session';
import type { LocalPhoto, LocalVideo } from '../wizard/model';
import { videoMime } from '../video-validation';
import { mediaFingerprint } from '../media-fingerprint';

export function ownerRequest<T>(
  path = '',
  method: 'GET' | 'POST' | 'PATCH' = 'GET',
  body?: unknown,
  signal?: AbortSignal,
) {
  return accessRequest<T>(path, method, body, { resource: 'landlord/listings', signal });
}
export async function saveListing(id: string | null, input: ListingWrite) {
  const result = await ownerRequest<OwnerListing>(id ? `/${id}` : '', id ? 'PATCH' : 'POST', input);
  return result.data!;
}
export function putSubmissionFile(
  file: File,
  grant: SubmissionGrant,
  signal: AbortSignal,
  report: (message: string) => void,
  progress?: (loaded: number, total: number) => void,
): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const finish = (error?: Error) => {
      signal.removeEventListener('abort', abort);
      if (error) reject(error);
      else resolve();
    };
    xhr.open('PUT', grant.uploadUrl!);
    xhr.timeout = 300000;
    for (const [key, value] of Object.entries(grant.headers || {}))
      xhr.setRequestHeader(key, value);
    xhr.upload.onprogress = (event) => {
      progress?.(event.loaded, event.total);
      if (event.lengthComputable)
        report(`Đang tải ${Math.round((event.loaded / event.total) * 100)}%`);
    };
    xhr.onerror = xhr.ontimeout = () =>
      finish(new Error('Upload chưa thành công. Bấm Gửi tin để thử lại; tệp đã tải được giữ.'));
    xhr.onabort = () => finish(new DOMException('Upload cancelled', 'AbortError'));
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? finish()
        : finish(new Error('Upload chưa thành công. Bấm Gửi tin để thử lại.'));
    signal.addEventListener('abort', abort, { once: true });
    xhr.send(file);
  });
}
/** Upload to R2 and dispatch media processing without creating or submitting a listing. */
export async function uploadBackgroundMedia(
  file: File,
  signal: AbortSignal,
  progress: (loaded: number) => void,
): Promise<{ id: string; expiresAt: number }> {
  signal.throwIfAborted();
  const fingerprint = await mediaFingerprint(file);
  signal.throwIfAborted();
  const response = await accessRequest<{
    id: string;
    asset?: ListingAsset;
    uploadUrl?: string;
    headers?: Record<string, string>;
    expiresAt?: string;
  }>(
    '',
    'POST',
    {
      name: file.name,
      mime: videoMime(file) || file.type,
      size: file.size,
      fingerprint,
    },
    { resource: 'landlord/media', signal },
  );
  const grant = response.data!;
  if (grant.uploadUrl)
    await putSubmissionFile(file, { ...grant, slot: '' }, signal, () => {}, progress);
  signal.throwIfAborted();
  if (!grant.asset)
    await accessRequest(
      `/${grant.id}/complete`,
      'POST',
      {},
      { resource: 'landlord/media', signal },
    );
  progress(file.size);
  return { id: grant.id, expiresAt: grant.asset ? Infinity : Date.parse(grant.expiresAt || '') };
}
export async function uploadMedia(
  file: File,
  report: (value: string) => void = () => {},
): Promise<string> {
  const fingerprint = await mediaFingerprint(file);
  const created = await accessRequest<{
    id: string;
    existing?: boolean;
    asset?: ListingAsset;
    uploadUrl?: string;
    headers?: Record<string, string>;
  }>(
    '',
    'POST',
    { name: file.name, mime: videoMime(file) || file.type, size: file.size, fingerprint },
    { resource: 'landlord/media' },
  );
  const grant = created.data!;
  if (grant.asset) return grant.asset.id;
  if (grant.uploadUrl) {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', grant.uploadUrl!);
      xhr.timeout = 120000;
      for (const [name, value] of Object.entries(grant.headers || {}))
        xhr.setRequestHeader(name, value);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable)
          report(`Đang tải ${Math.round((event.loaded / event.total) * 100)}%`);
      };
      const fail = () => reject(new Error('Upload chưa thành công. Bấm Lưu nháp để thử lại.'));
      xhr.onerror = xhr.ontimeout = xhr.onabort = fail;
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : fail());
      xhr.send(file);
    });
    await accessRequest(`/${grant.id}/complete`, 'POST', {}, { resource: 'landlord/media' });
  }
  return grant.id;
}

/** One batch request per ten files; polls PostgreSQL only, never R2. */
export async function waitForMedia(ids: string[], signal?: AbortSignal): Promise<ListingAsset[]> {
  let remaining = [...new Set(ids)];
  const ready: ListingAsset[] = [];
  const deadline = Date.now() + 300000;
  for (let attempt = 0; remaining.length && Date.now() < deadline; attempt++) {
    const next: string[] = [];
    for (let offset = 0; offset < remaining.length; offset += 10) {
      const result = await accessRequest<ListingAsset[]>(
        `?ids=${remaining.slice(offset, offset + 10).join(',')}`,
        'GET',
        undefined,
        {
          resource: 'landlord/media',
          cache: false,
          signal,
        },
      );
      for (const asset of result.data!) {
        if (asset.status === 'REJECTED')
          throw new Error(`Tệp ${asset.name} không đạt yêu cầu. Chọn lại tệp.`);
        if (asset.status !== 'READY') next.push(asset.id);
        else ready.push(asset);
      }
    }
    remaining = next;
    if (remaining.length)
      await new Promise<void>((resolve, reject) => {
        if (signal?.aborted) {
          reject(signal.reason);
          return;
        }
        const abort = () => {
          clearTimeout(timer);
          reject(signal?.reason);
        };
        const timer = setTimeout(
          () => {
            signal?.removeEventListener('abort', abort);
            resolve();
          },
          Math.min(1500 + attempt * 750, 7500),
        );
        signal?.addEventListener('abort', abort, { once: true });
      });
  }
  if (remaining.length)
    throw new Error('Media vẫn đang xử lý. Giữ trang mở và bấm gửi lại sau ít phút.');
  return ready;
}
export async function persistMedia(
  photos: (LocalPhoto | null)[],
  extras: LocalPhoto[],
  video: LocalVideo | null,
  prepare: (file: File) => Promise<string> = uploadMedia,
) {
  const items = [
    ...photos.map((value, i) => ({ value, slot: `photo-${i}` })),
    ...extras.map((value, i) => ({ value, slot: `extra-${i}` })),
    { value: video, slot: 'video' },
  ];
  const refs: ListingMediaRef[] = [];
  let cursor = 0;
  const run = async () => {
    while (cursor < items.length) {
      const { value, slot } = items[cursor++];
      if (!value) continue;
      if (!value.assetId) {
        if (!value.file) throw new Error('Tệp này chưa lưu trên máy chủ. Hãy chọn lại tệp.');
        value.assetId = await prepare(value.file);
      }
      refs.push({ assetId: value.assetId, slot });
    }
  };
  await Promise.all([run(), run()]);
  return refs.sort((a, b) => a.slot.localeCompare(b.slot));
}
