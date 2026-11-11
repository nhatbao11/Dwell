import { Search, SearchX, X } from '@/components/ui/icons';
import { LoadingState } from '@/components/ui/LoadingState';
import type { ContactThread } from '../../types';

export type MessageFilter = 'all' | 'unread';
export function ConversationList({
  threads,
  activeId,
  readIds,
  query,
  filter,
  onQueryChange,
  onFilterChange,
  onSelect,
  loading = false,
  audience = 'tenant',
}: {
  threads: ContactThread[];
  activeId: string;
  readIds: Set<string>;
  query: string;
  filter: MessageFilter;
  onQueryChange: (value: string) => void;
  onFilterChange: (value: MessageFilter) => void;
  onSelect: (id: string) => void;
  loading?: boolean;
  audience?: 'tenant' | 'landlord';
}) {
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  const unread = (thread: ContactThread) => thread.unread && !readIds.has(thread.id);
  const options: { value: MessageFilter; label: string; count: number }[] = [
    { value: 'all', label: 'Tất cả', count: threads.length },
    { value: 'unread', label: 'Chưa đọc', count: threads.filter(unread).length },
  ];
  const visible = threads.filter(
    (thread) =>
      (filter === 'all' || unread(thread)) &&
      normalize(`${thread.ownerName} ${thread.room.title}`).includes(normalize(query.trim())),
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b border-[#EDF0F4] px-3.5 pt-3 pb-2.5 sm:px-4 sm:pt-4 sm:pb-3">
        <label htmlFor="conversation-search" className="sr-only">
          {audience === 'tenant' ? 'Tìm người đăng hoặc tên tin' : 'Tìm người thuê hoặc tên tin'}
        </label>
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <input
            id="conversation-search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={
              audience === 'tenant'
                ? 'Tìm chủ nhà hoặc căn nhà...'
                : 'Tìm người thuê hoặc tin đăng...'
            }
            className="h-10 w-full rounded-lg border border-[#D4DAE3] bg-white pr-9 pl-9 text-base outline-none placeholder:text-[#98A2B3] focus:border-navy sm:text-[13px]"
          />
          {query && (
            <button
              type="button"
              aria-label="Xóa từ khóa"
              onClick={() => onQueryChange('')}
              className="absolute top-0 right-0 flex size-10 items-center justify-center text-muted hover:text-navy"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Lọc hội thoại">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filter === option.value}
              onClick={() => onFilterChange(option.value)}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors ${filter === option.value ? 'bg-navy font-semibold text-white' : 'bg-surface/80 text-muted hover:bg-surface hover:text-navy'}`}
            >
              {option.label}
              <span
                className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                  filter === option.value ? 'bg-white/20 text-white' : 'bg-white text-navy'
                }`}
              >
                {option.count}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" aria-label="Danh sách hội thoại">
        {loading ? (
          <LoadingState label="Đang tải hội thoại…" className="h-full" />
        ) : visible.length ? (
          <ul className="divide-y divide-border">
            {visible.map((thread) => {
              const isUnread = unread(thread);
              return (
                <li key={thread.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(thread.id)}
                    aria-current={activeId === thread.id ? 'true' : undefined}
                    className={`flex w-full gap-3 border-l-2 px-3.5 py-3 text-left transition-colors active:bg-surface sm:px-4 sm:py-3.5 ${activeId === thread.id ? 'border-transparent hover:bg-surface/60 lg:border-navy lg:bg-info-soft' : 'border-transparent hover:bg-surface/60'}`}
                  >
                    <span
                      className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold ${isUnread ? 'bg-navy text-white' : 'bg-info-soft text-[#254E8C]'}`}
                    >
                      {thread.ownerInitials}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-sm text-ink ${isUnread ? 'font-semibold' : 'font-medium'}`}
                        >
                          {thread.ownerName}
                        </span>
                        <span className="shrink-0 text-caption text-muted">
                          {thread.listTimeLabel}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] leading-[17px] text-[#475467]">
                        {thread.room.title}
                      </span>
                      <span className="mt-1 flex items-center gap-2">
                        <span
                          className={`block min-w-0 flex-1 truncate text-[12px] ${isUnread ? 'font-medium text-ink' : 'text-muted'}`}
                        >
                          {thread.content || 'Chưa gửi tin nhắn'}
                        </span>
                        {isUnread && (
                          <span
                            aria-label="Chưa đọc"
                            className="flex size-4 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-semibold text-white"
                          >
                            1
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-5 py-12 text-center">
            <SearchX size={28} className="mx-auto text-muted" />
            <p role="status" className="mt-3 text-sm text-muted">
              {query.trim() || filter !== 'all'
                ? 'Không tìm thấy hội thoại phù hợp.'
                : audience === 'tenant'
                  ? 'Bạn chưa có hội thoại liên hệ nào.'
                  : 'Chưa có người thuê nào nhắn về tin đăng.'}
            </p>
            {(query.trim() || filter !== 'all') && (
              <button
                type="button"
                className="text-link mt-3 text-sm text-navy"
                onClick={() => {
                  onQueryChange('');
                  onFilterChange('all');
                }}
              >
                Xem tất cả hội thoại
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
