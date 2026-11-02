'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MessageSquare } from 'lucide-react';
import { contactMessagesHref } from '@/lib/routes';
import type { ContactThread } from '../../types';
import { useReadConversations } from '../../hooks/useReadConversations';
import { ConversationList, type MessageFilter } from './ConversationList';
import { ConversationPanel } from './ConversationPanel';

export function MessageInbox({ initialThreads }: { initialThreads: ContactThread[] }) {
  const searchParams = useSearchParams();
  const [threads, setThreads] = useState(initialThreads);
  const selectedIds = searchParams.getAll('conversation');
  const selectedThread =
    selectedIds.length === 1 ? threads.find((thread) => thread.id === selectedIds[0]) : undefined;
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
        <div className={`${mobileOpen ? 'flex' : 'hidden lg:flex'} min-h-0 min-w-0 flex-col`}>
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
      <p role="status" className={feedback ? 'mt-3 text-sm text-navy' : 'sr-only'}>
        {feedback}
      </p>
    </>
  );
}
