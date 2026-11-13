import type {
  OwnerListing,
  PreparedSubmission,
  SubmissionGrant,
  SubmissionPrepare,
  ListingDraft,
} from '@dwell/types';
type Item = { slot: string; file?: File; assetId?: string; size?: number };
export interface SubmissionProgress {
  stage: 'preparing' | 'uploading' | 'confirming';
  completedFiles: number;
  totalFiles: number;
  percent: number;
}
interface Transport {
  hash(file: File): Promise<string>;
  mime(file: File): string;
  prepare(body: SubmissionPrepare, signal: AbortSignal): Promise<PreparedSubmission>;
  put(
    file: File,
    grant: SubmissionGrant,
    signal: AbortSignal,
    report: (message: string) => void,
    progress?: (loaded: number, total: number) => void,
  ): Promise<void>;
  complete(id: string, signal: AbortSignal): Promise<OwnerListing>;
}
/** Final submission reuses explicitly staged files; never waits for media processing. */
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
    progress: (state: SubmissionProgress) => void = () => {},
  ) {
    const controller = new AbortController();
    const abort = () => controller.abort(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    const taskSignal = controller.signal;
    const sizes = new Map(
      input.items.map((item) => [item.slot, item.file?.size ?? item.size ?? 0]),
    );
    const loaded = new Map(
      input.items.map((item) => [item.slot, item.assetId ? sizes.get(item.slot)! : 0]),
    );
    const completed = new Set(input.items.filter((item) => item.assetId).map((item) => item.slot));
    const totalBytes = [...sizes.values()].reduce((sum, size) => sum + size, 0);
    const emit = (stage: SubmissionProgress['stage']) => {
      const percent = totalBytes
        ? Math.round((100 * [...loaded.values()].reduce((sum, size) => sum + size, 0)) / totalBytes)
        : Math.round((100 * completed.size) / Math.max(1, input.items.length));
      progress({ stage, completedFiles: completed.size, totalFiles: input.items.length, percent });
      return percent;
    };
    try {
      emit('preparing');
      report('Đang chuẩn bị tệp trên thiết bị…');
      const files: SubmissionPrepare['files'] = [];
      const media: SubmissionPrepare['media'] = [];
      // Hash at most three new files at once; selecting an image may already have cached its hash.
      let index = 0;
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (index < input.items.length) {
            taskSignal.throwIfAborted();
            const item = input.items[index++];
            if (item.assetId) media.push({ slot: item.slot, assetId: item.assetId });
            else if (item.file)
              files.push({
                slot: item.slot,
                name: item.file.name,
                mime: this.transport.mime(item.file),
                size: item.file.size,
                fingerprint: await this.transport.hash(item.file),
              });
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
      report('Đang kiểm tra thông tin và vị trí…');
      const prepared = await this.transport.prepare(this.attempt.body, taskSignal);
      checkpoint(prepared.listing);
      const grants = [...prepared.grants].sort(
        (a, b) => Number(b.slot === 'video') - Number(a.slot === 'video'),
      );
      let cursor = 0;
      const failures: unknown[] = [];
      report('Đang tải ảnh/video lên…');
      emit('uploading');
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (cursor < grants.length) {
            taskSignal.throwIfAborted();
            const grant = grants[cursor++];
            const item = input.items.find((v) => v.slot === grant.slot);
            try {
              if (grant.uploadUrl && !this.uploaded.has(grant.id) && !item?.assetId) {
                if (!item?.file) throw new Error('Chọn lại tệp cần upload.');
                await this.transport.put(
                  item.file,
                  grant,
                  taskSignal,
                  () => {},
                  (bytes) => {
                    loaded.set(grant.slot, Math.min(sizes.get(grant.slot) || 0, bytes));
                    const percent = emit('uploading');
                    report(
                      `Đã tải ${completed.size}/${input.items.length} tệp · ${percent}% dung lượng.`,
                    );
                  },
                );
                this.uploaded.add(grant.id);
              }
              loaded.set(grant.slot, sizes.get(grant.slot) || 0);
              completed.add(grant.slot);
              const percent = emit('uploading');
              report(
                `Đã tải ${completed.size}/${input.items.length} tệp · ${percent}% dung lượng.`,
              );
            } catch (error) {
              taskSignal.throwIfAborted();
              loaded.set(grant.slot, 0);
              emit('uploading');
              failures.push(
                error instanceof Error
                  ? new Error(`${item?.file?.name || grant.slot}: ${error.message}`)
                  : error,
              );
            }
          }
        }),
      );
      if (failures.length) throw failures[0];
      taskSignal.throwIfAborted();
      report('Đang xác nhận đã nhận đủ tệp…');
      emit('confirming');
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
