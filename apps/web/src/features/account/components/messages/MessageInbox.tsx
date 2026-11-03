'use client';

import { Alert } from '@/components/ui/Alert';

import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePreviewCollection } from '@/lib/use-preview-collection';
import { useSavedRentals } from '@/features/rentals/components/state/SavedDataProvider';
import { MessageSquare } from '@/components/ui/icons';
import { contactMessagesHref } from '@/lib/routes';
import type { ContactThread } from '../../types';
import { useReadConversations } from '../../hooks/useReadConversations';
import { ConversationList, type MessageFilter } from './ConversationList';
import { ConversationPanel } from './ConversationPanel';

export function MessageInbox({ initialThreads }: { initialThreads: ContactThread[] }) {
  const searchParams = useSearchParams();
  const { catalog } = useSavedRentals();
  const roomId = searchParams.get('room');
  const seed = useMemo<ContactThread[]>(() => {
    const room = catalog.find((c) => c.id === roomId)?.listing;
    if (!room || initialThreads.some((t) => t.roomId === roomId)) return initialThreads;
    return [
      ...initialThreads,
      {
        id: `conversation-${room.id}`,
        roomId: room.id,
        room: { id: room.id, title: room.title, basePriceMonthly: room.basePriceMonthly },
        ownerName: 'Người đăng tin',
        ownerInitials: 'NĐ',
        unread: false,
        needsReply: false,
        kind: 'message',
        timeLabel: 'Hội thoại mới',
        content: 'Chưa có tin nhắn',
        listTimeLabel: 'Mới',
        messages: [],
      },
    ];
  }, [catalog, initialThreads, roomId]);
  const [threads, setThreads] = usePreviewCollection('threads', initialThreads, 'tenant');
  useEffect(() => {
    const incoming = seed.find((t) => t.roomId === roomId);
    if (incoming && !threads.some((t) => t.id === incoming.id))
      setThreads((previous) =>
        previous.some((t) => t.id === incoming.id) ? previous : [...previous, incoming],
      );
  }, [roomId, seed, threads, setThreads]);
  const selectedIds = searchParams.getAll('conversation');
  const selectedThread =
    selectedIds.length === 1
      ? threads.find((thread) => thread.id === selectedIds[0])
      : roomId
        ? threads.find((t) => t.roomId === roomId)
        : undefined;
  const activeId = selectedThread?.id || threads[0]?.id || '';
  const mobileOpen = Boolean(selectedThread);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const { readIds, markRead } = useReadConversations();
  const initialSelectedId = selectedThread?.id;
  useEffect(() => {
    if (initialSelectedId) markRead(initialSelectedId);
  }, [initialSelectedId, markRead]);
  const thread = threads.find((item) => item.id === activeId);
  const unreadCount = threads.filter((item) => item.unread && !readIds.has(item.id)).length;
  function select(id: string) {
    setFeedback('');
    markRead(id);
    window.history.replaceState(null, '', contactMessagesHref(id));
  }
  function back() {
    window.history.replaceState(null, '', contactMessagesHref());
  }
  function send() {
    const text = drafts[activeId]?.trim();
    if (!text || !thread) return;
    const timeLabel = new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(new Date());
    setThreads((current) =>
      current.map((item) =>
        item.id === activeId
          ? {
              ...item,
              messages: [
                ...item.messages,
                {
                  id: crypto.randomUUID(),
                  sender: 'tenant',
                  text,
                  dayLabel: 'Tin nhắn minh họa',
                  timeLabel,
                  delivery: 'preview',
                },
              ],
            }
          : item,
      ),
    );
    setDrafts((current) => ({ ...current, [activeId]: '' }));
    setFeedback('Đã thêm tin nhắn minh họa. Tin này chưa gửi đến chủ nhà.');
  }
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="section-title">Tin nhắn liên hệ</h1>
          <p className="mt-2 text-body text-muted">
            Trao đổi với người đăng về từng căn nhà bạn quan tâm.
          </p>
        </div>
        <p role="status" className="text-sm text-muted">
          <strong className="font-medium text-navy">{threads.length}</strong> hội thoại
          <span className="mx-2 text-border" aria-hidden="true">
            |
          </span>
          <strong className="font-medium text-navy">{unreadCount}</strong> chưa đọc
        </p>
      </div>
      <div className="message-inbox mt-5 grid overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-[minmax(280px,34%)_minmax(0,1fr)]">
        <div
          className={`${mobileOpen ? 'hidden lg:flex' : 'flex'} min-h-0 min-w-0 flex-col lg:border-r lg:border-border`}
        >
          <ConversationList
            threads={threads}
            activeId={activeId}
            readIds={readIds}
            query={query}
            filter={filter}
            onQueryChange={setQuery}
            onFilterChange={setFilter}
            onSelect={select}
          />
        </div>
        <div
          className={`${mobileOpen ? 'fixed inset-0 z-40 flex bg-white lg:static lg:z-auto' : 'hidden lg:flex'} min-h-0 min-w-0 flex-col`}
        >
          {thread ? (
            <ConversationPanel
              thread={thread}
              mobileOpen={mobileOpen}
              draft={drafts[activeId] || ''}
              onDraftChange={(value) => setDrafts((current) => ({ ...current, [activeId]: value }))}
              onSend={send}
              onBack={back}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center text-muted">
              <MessageSquare size={32} />
              <p>Chọn một hội thoại để bắt đầu.</p>
            </div>
          )}
        </div>
      </div>
      {feedback && <Alert className="mt-3">{feedback}</Alert>}
    </>
  );
}
