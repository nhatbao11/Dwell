'use client';

import { useEffect, useState } from 'react';
import { useReadConversations } from './useReadConversations';
import { getConversations } from '../data/communications.client';

/** Live unread count lấy từ API, kết hợp với readIds local. */
export function useLiveUnreadCount() {
  const { readIds } = useReadConversations();
  const [conversationIds, setConversationIds] = useState<string[]>([]);

  useEffect(() => {
    void getConversations()
      .then((conversations) => {
        setConversationIds(conversations.filter((c) => c.unreadCount > 0).map((c) => c.id));
      })
      .catch(() => undefined);
  }, []);

  return conversationIds.filter((id) => !readIds.has(id)).length;
}
