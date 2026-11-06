import type {
  OwnerListing,
  PreparedSubmission,
  SubmissionGrant,
  SubmissionPrepare,
  ListingDraft,
} from '@dwell/types';
type Item = { slot: string; file?: File; assetId?: string };
interface Transport {
  hash(file: File): Promise<string>;
  mime(file: File): string;
  prepare(body: SubmissionPrepare, signal: AbortSignal): Promise<PreparedSubmission>;
  put(
    file: File,
    grant: SubmissionGrant,
    signal: AbortSignal,
    report: (message: string) => void,
  ): Promise<void>;
  complete(id: string, signal: AbortSignal): Promise<OwnerListing>;
}
/** Explicit final-step submission only. No media polling, per-file API calls or FFmpeg wait. */
export class SubmissionUploader {
  private attempt?: { key: string; body: SubmissionPrepare };
  private readonly uploaded = new Set<string>();
  private readonly transport: Transport;
  constructor(transport: Transport) {
    this.transport = transport;
  }
  reset() {
    this.attempt = undefined;
    this.uploaded.clear();
  }
  async run(
    input: {
      listingId: string | null;
      version: number;
      draft: ListingDraft;
      cover: number;
      items: Item[];
    },
    signal: AbortSignal,
    report: (message: string) => void,
    checkpoint: (listing: OwnerListing) => void,
  ) {
    const controller = new AbortController();
    const abort = () => controller.abort(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    const taskSignal = controller.signal;
    try {
      report('Đang kiểm tra thông tin và vị trí trước khi upload…');
      const files: SubmissionPrepare['files'] = [];
      const media: SubmissionPrepare['media'] = [];
      // Hash at most three new files at once; selecting an image may already have cached its hash.
      let index = 0;
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (index < input.items.length) {
            taskSignal.throwIfAborted();
            const item = input.items[index++];
            if (item.file)
              files.push({
                slot: item.slot,
                name: item.file.name,
                mime: this.transport.mime(item.file),
                size: item.file.size,
                fingerprint: await this.transport.hash(item.file),
              });
            else if (item.assetId) media.push({ slot: item.slot, assetId: item.assetId });
            else throw new Error('Chọn lại tệp chưa lưu sau khi tải lại trang.');
          }
        }),
      );
      files.sort((a, b) => a.slot.localeCompare(b.slot));
      media.sort((a, b) => a.slot.localeCompare(b.slot));
      const key = JSON.stringify({ draft: input.draft, cover: input.cover, files, media });
      if (this.attempt?.key !== key)
        this.attempt = {
          key,
          body: {
            requestId: crypto.randomUUID(),
            ...(input.listingId ? { listingId: input.listingId } : {}),
            version: input.version,
            draft: input.draft,
            cover: input.cover,
            files,
            media,
          },
        };
      taskSignal.throwIfAborted();
      const prepared = await this.transport.prepare(this.attempt.body, taskSignal);
      checkpoint(prepared.listing);
      const grants = [...prepared.grants].sort(
        (a, b) => Number(b.slot === 'video') - Number(a.slot === 'video'),
      );
      let cursor = 0;
      let count = 0;
      report('Đang tải ảnh/video lên…');
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (cursor < grants.length) {
            taskSignal.throwIfAborted();
            const grant = grants[cursor++];
            if (grant.uploadUrl && !this.uploaded.has(grant.id)) {
              const file = input.items.find((v) => v.slot === grant.slot)?.file;
              if (!file) throw new Error('Chọn lại tệp cần upload.');
              await this.transport.put(file, grant, taskSignal, (message) =>
                report(`${file.name}: ${message}`),
              );
              this.uploaded.add(grant.id);
            }
            report(`Đã nhận ${++count}/${grants.length} tệp. Đang hoàn tất upload…`);
          }
        }),
      );
      taskSignal.throwIfAborted();
      report('Đang xác nhận đã nhận đủ tệp…');
      const accepted = await this.transport.complete(prepared.requestId, taskSignal);
      if (['media_failed', 'changes_requested', 'rejected'].includes(accepted.moderationStatus)) {
        this.attempt = undefined;
        throw new Error(accepted.reason || 'Có tệp cần thay trước khi gửi lại.');
      }
      return accepted;
    } catch (error) {
      controller.abort();
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        ['SUBMISSION_EXPIRED', 'SUBMISSION_CHANGED'].includes(String(error.code))
      )
        this.attempt = undefined;
      throw error;
    } finally {
      signal.removeEventListener('abort', abort);
    }
  }
}
