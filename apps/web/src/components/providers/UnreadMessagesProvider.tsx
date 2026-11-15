'use client';

import { createContext, useContext, type ReactNode } from 'react';

const UnreadMessagesContext = createContext(0);

export function UnreadMessagesProvider({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  return <UnreadMessagesContext.Provider value={count}>{children}</UnreadMessagesContext.Provider>;
}

export function useUnreadMessagesCount() {
  return useContext(UnreadMessagesContext);
}
