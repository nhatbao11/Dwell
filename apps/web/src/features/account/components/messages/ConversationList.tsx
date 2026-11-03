import { Search, SearchX, X } from '@/components/ui/icons';
import type { ContactThread } from '../../types';

export type MessageFilter = 'all' | 'unread' | 'waiting';
export function ConversationList({
  threads,
  activeId,
  readIds,
  query,
  filter,
  onQueryChange,
  onFilterChange,
  onSelect,
}: {
  threads: ContactThread[];
  activeId: string;
  readIds: Set<string>;
  query: string;
  filter: MessageFilter;
  onQueryChange: (value: string) => void;
  onFilterChange: (value: MessageFilter) => void;
  onSelect: (id: string) => void;
}) {
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  const unread = (thread: ContactThread) => thread.unread && !readIds.has(thread.id);
  const waiting = (thread: ContactThread) =>
    thread.messages.filter((message) => message.delivery !== 'preview').at(-1)?.sender === 'tenant';
  const options: { value: MessageFilter; label: string; count: number }[] = [
    { value: 'all', label: 'Tất cả', count: threads.length },
    { value: 'unread', label: 'Chưa đọc', count: threads.filter(unread).length },
    { value: 'waiting', label: 'Chờ phản hồi', count: threads.filter(waiting).length },
  ];
  const visible = threads.filter(
    (thread) =>
      (filter === 'all' || (filter === 'unread' ? unread(thread) : waiting(thread))) &&
      normalize(`${thread.ownerName} ${thread.room.title}`).includes(normalize(query.trim())),
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border p-4">
        <label htmlFor="conversation-search" className="sr-only">
          Tìm người đăng hoặc tên tin
        </label>
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute top-3.5 left-3 text-muted" />
          <input
            id="conversation-search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm người đăng hoặc tên tin..."
            className="auth-input pr-10 pl-10"
          />
          {query && (
            <button
              type="button"
              aria-label="Xóa từ khóa"
              onClick={() => onQueryChange('')}
              className="absolute top-0 right-0 flex size-12 items-center justify-center text-muted"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Lọc hội thoại">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filter === option.value}
              onClick={() => onFilterChange(option.value)}
              className={`flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-2 text-[13px] font-medium ${filter === option.value ? 'bg-info-soft text-navy' : 'text-muted hover:bg-surface'}`}
            >
              {option.label}
              <span className="rounded bg-white px-1.5 tabular-nums">{option.count}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-caption leading-relaxed text-muted">
          Chờ phản hồi: tin cuối trong hội thoại do bạn gửi.
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" aria-label="Danh sách hội thoại">
        {visible.length ? (
          <ul className="divide-y divide-border">
            {visible.map((thread) => {
              const isUnread = unread(thread);
              const last = thread.messages.at(-1);
              return (
                <li key={thread.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(thread.id)}
                    aria-current={activeId === thread.id ? 'true' : undefined}
                    className={`flex w-full gap-3 border-l-[3px] px-3 py-4 text-left transition-colors ${activeId === thread.id ? 'border-navy bg-info-soft' : 'border-transparent hover:bg-surface'}`}
                  >
                    <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-semibold text-navy">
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
                      <span className="mt-1 block line-clamp-2 text-sm leading-5 text-muted">
                        {thread.room.title}
                      </span>
                      <span className="mt-2 flex items-center gap-2">
                        <span
                          className={`block min-w-0 flex-1 truncate text-sm ${isUnread ? 'font-medium text-navy' : 'text-muted'}`}
                        >
                          {last?.delivery === 'preview'
                            ? 'Bản dựng: '
                            : last?.sender === 'tenant'
                              ? 'Bạn: '
                              : ''}
                          {last?.text}
                        </span>
                        {isUnread && (
                          <span
                            aria-label="Chưa đọc"
                            className="size-2 shrink-0 rounded-full bg-gold"
                          />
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
              Không tìm thấy hội thoại phù hợp.
            </p>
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
          </div>
        )}
      </div>
    </div>
  );
}
