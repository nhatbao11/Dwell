import { conversationDeliveryLabel } from './message-delivery';
import { CalendarDays, Search, SearchX, X } from '@/components/ui/icons';
import { LoadingState } from '@/components/ui/LoadingState';
import { useSession } from '@/lib/auth-session';
import { getViewingStatus } from '../../config/viewing-status';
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
  const { session } = useSession();
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  const unread = (thread: ContactThread) => thread.unread && !readIds.has(thread.id);
  const unreadTotal = threads.reduce(
    (total, thread) => total + (unread(thread) ? (thread.unreadCount ?? 1) : 0),
    0,
  );
  const options: { value: MessageFilter; label: string; count: number }[] = [
    { value: 'all', label: 'Tất cả', count: threads.length },
    { value: 'unread', label: 'Chưa đọc', count: unreadTotal },
  ];
  const visible = threads.filter(
    (thread) =>
      (filter === 'all' || unread(thread)) &&
      normalize(`${thread.ownerName} ${thread.room.title} ${thread.content}`).includes(
        normalize(query.trim()),
      ),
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
          {options.map((option) => {
            const isSelected = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onFilterChange(option.value)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors ${
                  isSelected
                    ? 'bg-navy font-semibold text-white shadow-2xs'
                    : 'bg-surface/80 font-medium text-muted hover:bg-surface hover:text-navy'
                }`}
              >
                {option.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10.5px] leading-none font-bold tabular-nums ${
                    isSelected
                      ? option.value === 'unread' && option.count > 0
                        ? 'bg-gold text-navy'
                        : 'bg-white/20 text-white'
                      : option.value === 'unread' && option.count > 0
                        ? 'bg-error text-white'
                        : 'bg-white text-navy'
                  }`}
                >
                  {option.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" aria-label="Danh sách hội thoại">
        {loading ? (
          <LoadingState label="Đang tải hội thoại…" className="h-full" />
        ) : visible.length ? (
          <ul className="divide-y divide-border/80">
            {visible.map((thread) => {
              const isUnread = unread(thread);
              const isSelected = activeId === thread.id;
              const badgeCount = Math.max(thread.unreadCount || 1, 1);
              const activeViewing =
                thread.viewing &&
                !['CANCELLED', 'DECLINED', 'COMPLETED'].includes(
                  (thread.viewing.communicationStatus ?? thread.viewing.status) as string,
                )
                  ? getViewingStatus(thread.viewing, session?.id)
                  : null;

              return (
                <li key={thread.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(thread.id)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`flex w-full gap-3 border-l-[3.5px] px-3.5 py-3 text-left transition-colors active:bg-surface sm:px-4 sm:py-3.5 ${
                      isUnread
                        ? isSelected
                          ? 'border-l-[#1D4ED8] bg-[#E2EDFF] lg:border-l-navy'
                          : 'border-l-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#E4EFFF]'
                        : isSelected
                          ? 'border-l-transparent bg-white hover:bg-surface/60 lg:border-l-gold lg:bg-surface/90'
                          : 'border-l-transparent bg-white hover:bg-surface/60'
                    }`}
                  >
                    <span className="relative mt-0.5 shrink-0">
                      <span
                        className={`flex size-10 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                          isUnread
                            ? 'bg-navy text-white shadow-2xs'
                            : 'border border-border bg-surface text-muted'
                        }`}
                      >
                        {thread.ownerInitials}
                      </span>
                      {isUnread && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-error ring-2 ring-white"
                        />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className={`truncate text-[14px] ${
                              isUnread ? 'font-bold text-navy' : 'font-medium text-ink/90'
                            }`}
                          >
                            {thread.ownerName}
                          </span>
                          {isUnread && (
                            <span
                              aria-label="Chưa đọc"
                              className="shrink-0 rounded-full bg-[#1D4ED8] px-1.5 py-0.5 text-[10px] leading-none font-bold text-white"
                            >
                              {`${badgeCount > 9 ? '9+' : badgeCount} tin nhắn mới`}
                            </span>
                          )}
                        </span>
                        <span
                          className={`shrink-0 text-[11.5px] tabular-nums ${
                            isUnread ? 'font-bold text-[#1D4ED8]' : 'text-muted'
                          }`}
                        >
                          {thread.listTimeLabel}
                        </span>
                      </span>

                      <span
                        className={`mt-0.5 block truncate text-[12px] leading-[17px] ${
                          isUnread ? 'font-medium text-navy/85' : 'text-[#667085]'
                        }`}
                      >
                        {thread.room.title}
                      </span>

                      <span className="mt-1 flex items-center justify-between gap-2">
                        <span
                          className={`block min-w-0 flex-1 truncate text-[12.5px] ${
                            isUnread ? 'font-semibold text-ink' : 'font-normal text-muted'
                          }`}
                        >
                          {thread.content || 'Chưa gửi tin nhắn'}
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          {activeViewing && (
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${activeViewing.className}`}
                            >
                              <CalendarDays size={10} className="shrink-0" />
                              <span>{activeViewing.shortLabel}</span>
                            </span>
                          )}
                          {!isUnread && !activeViewing && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                thread.needsReply
                                  ? 'bg-warning-soft text-[#92400E]'
                                  : 'text-muted/80'
                              }`}
                            >
                              {conversationDeliveryLabel(thread, audience)}
                            </span>
                          )}
                        </span>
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
