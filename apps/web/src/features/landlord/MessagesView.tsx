'use client';

import { Alert } from '@/components/ui/Alert';
import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Search } from '@/components/ui/icons';
import { MessageBubble } from '@/features/account/components/messages/MessageBubble';
import { MessageComposer } from '@/features/account/components/messages/MessageComposer';
import { ViewingRequestAction } from '@/features/account/components/messages/ViewingRequestAction';
import { useLandlord } from './components/LandlordProvider';
import { OwnerViewingCard } from './components/OwnerViewingCard';
import { PageHeading } from './components/DashboardUI';
const normalize = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
export function MessagesView() {
  const { threads, setThreads, listings, markThreadRead } = useLandlord();
  const params = useSearchParams();
  const selected = threads.find((t) => t.id === params.get('conversation'));
  const thread = selected || threads[0];
  const mobileOpen = Boolean(selected);
  const [query, setQuery] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const requested = params.get('status');
  const status = requested === 'unread' || requested === 'waiting' ? requested : 'all';
  const scroll = useRef<HTMLDivElement>(null);
  const waiting = (t: typeof thread) =>
    t.messages.filter((m) => m.delivery !== 'preview').at(-1)?.sender === 'tenant';
  const unread = threads.filter((t) => t.unread).length;
  const room = listings.find((l) => l.id === thread?.roomId)?.room;
  const selectedId = selected?.id;
  useEffect(() => {
    if (selectedId) markThreadRead(selectedId);
  }, [selectedId, markThreadRead]);
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [thread?.id, thread?.messages.length, mobileOpen]);
  function select(id: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('conversation', id);
    window.history.replaceState(null, '', url.pathname + url.search);
    markThreadRead(id);
    setFeedback('');
  }
  function filter(value: string) {
    const url = new URL(window.location.href);
    if (value === 'all') url.searchParams.delete('status');
    else url.searchParams.set('status', value);
    window.history.replaceState(null, '', url.pathname + url.search);
  }
  function send() {
    const text = drafts[thread.id]?.trim();
    if (!text) return;
    setThreads((old) =>
      old.map((t) =>
        t.id === thread.id
          ? {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: crypto.randomUUID(),
                  text,
                  sender: 'owner',
                  delivery: 'preview',
                  dayLabel: 'Tin nhắn minh họa',
                  timeLabel: new Intl.DateTimeFormat('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Asia/Ho_Chi_Minh',
                  }).format(new Date()),
                },
              ],
            }
          : t,
      ),
    );
    setDrafts((old) => ({ ...old, [thread.id]: '' }));
    setFeedback('Đã thêm tin nhắn minh họa, chưa gửi đến người thuê.');
  }
  const visible = threads.filter(
    (t) =>
      (status === 'all' || (status === 'unread' ? t.unread : waiting(t))) &&
      normalize(`${t.name} ${listings.find((l) => l.id === t.roomId)?.room.title || ''}`).includes(
        normalize(query),
      ),
  );
  return (
    <>
      <PageHeading
        title="Tin nhắn liên hệ"
        description="Trao đổi với người quan tâm đến tin đăng của bạn."
      />
      <p className="mt-3 text-sm text-muted">
        {threads.length} hội thoại · {unread} chưa đọc
      </p>
      <div className="message-inbox mt-5 grid overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-[minmax(250px,34%)_minmax(0,1fr)]">
        <div
          className={`${mobileOpen ? 'hidden lg:flex' : 'flex'} min-h-0 min-w-0 flex-col lg:border-r lg:border-border`}
        >
          <div className="border-b border-border p-3">
            <label className="relative block">
              <span className="sr-only">Tìm người thuê hoặc tin đăng</span>
              <Search size={17} className="absolute top-4 left-3 text-muted" />
              <input
                type="search"
                aria-label="Tìm người thuê hoặc tin đăng"
                className="auth-input pl-10"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm người thuê hoặc tin đăng…"
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Lọc liên hệ">
              {[
                { id: 'all', label: 'Tất cả', count: threads.length },
                { id: 'unread', label: 'Chưa đọc', count: unread },
                { id: 'waiting', label: 'Chưa trả lời', count: threads.filter(waiting).length },
              ].map((o) => (
                <button
                  type="button"
                  key={o.id}
                  onClick={() => filter(o.id)}
                  aria-pressed={status === o.id}
                  className={`min-h-11 rounded-lg px-2 text-caption ${status === o.id ? 'bg-info-soft font-medium text-navy' : 'text-muted'}`}
                >
                  {o.label} {o.count}
                </button>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {visible.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => select(t.id)}
                className={`flex min-h-28 w-full gap-3 border-b border-border p-4 text-left ${thread?.id === t.id ? 'bg-info-soft' : 'hover:bg-surface'}`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-caption font-semibold text-navy">
                  {t.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-medium text-navy">
                    {t.name}
                    {t.unread && <span className="size-1.5 rounded-full bg-navy" />}
                  </span>
                  <span className="mt-1 block truncate text-caption text-muted">
                    {listings.find((l) => l.id === t.roomId)?.room.title ||
                      'Tin đăng đã xóa trong bản xem trước'}
                  </span>
                  <span className="mt-1 line-clamp-2 text-sm text-ink">
                    {t.messages.at(-1)?.text}
                  </span>
                </span>
              </button>
            ))}
            {!visible.length && (
              <p className="p-6 text-sm text-muted">Không có hội thoại phù hợp bộ lọc.</p>
            )}
          </div>
          <p className="border-t border-border p-3 text-caption text-muted">
            Một hội thoại cho mỗi cặp người thuê và tin đăng.
          </p>
        </div>
        <div
          className={`${mobileOpen ? 'fixed inset-0 z-40 flex bg-white lg:static lg:z-auto' : 'hidden lg:flex'} min-h-0 min-w-0 flex-col`}
        >
          {thread && (
            <>
              <div className="flex shrink-0 items-center gap-3 border-b border-border p-3 sm:px-5">
                <button
                  type="button"
                  aria-label="Quay lại liên hệ"
                  className="icon-button lg:hidden"
                  onClick={() => {
                    const url = new URL(window.location.href);
                    url.searchParams.delete('conversation');
                    window.history.replaceState(null, '', url.pathname + url.search);
                  }}
                >
                  <ArrowLeft size={19} />
                </button>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-info-soft text-sm text-navy">
                  {thread.initials}
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-navy">{thread.name}</h2>
                  <p className="text-caption text-muted">
                    Người quan tâm · Chưa xác minh danh tính
                  </p>
                </div>
              </div>
              <div className="shrink-0 border-b border-border px-4 py-3">
                <p className="text-sm text-navy">
                  Đang trao đổi về {room?.title || 'tin đã xóa trong bản xem trước'}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-4">
                  {room && (
                    <Link
                      href={`/landlord/listings/new?edit=${room.id}&step=6`}
                      className="text-link text-sm font-medium text-navy"
                    >
                      Xem tin ↗
                    </Link>
                  )}
                  <ViewingRequestAction
                    roomTitle={room?.title || 'Tin đăng'}
                    ownerName={thread.name}
                    audience="landlord"
                  />
                </div>
              </div>
              <div
                ref={scroll}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4"
                aria-label="Nội dung liên hệ"
              >
                {thread.messages.map((m, i) => (
                  <MessageBubble
                    key={m.id}
                    message={m}
                    outgoingSender="owner"
                    showDate={thread.messages[i - 1]?.dayLabel !== m.dayLabel}
                  />
                ))}
                <OwnerViewingCard thread={thread} />
              </div>
              <MessageComposer
                value={drafts[thread.id] || ''}
                onChange={(v) => setDrafts((old) => ({ ...old, [thread.id]: v }))}
                onSend={send}
                recipientLabel="người thuê"
              />
            </>
          )}
        </div>
      </div>
      {feedback && <Alert className="mt-3">{feedback}</Alert>}
    </>
  );
}
