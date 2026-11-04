'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { usePreviewMemory } from '@/lib/use-preview-memory';
import type { CollaborationData } from '../types';
import { transitionPreview, type CollaborationAction } from '../preview-transitions';
const Context = createContext<
  | (CollaborationData & {
      run: (action: CollaborationAction) => string | null;
    })
  | null
>(null);
export function CollaborationProvider({
  initialData,
  children,
}: {
  initialData: CollaborationData;
  children: ReactNode;
}) {
  const [data, setData] = usePreviewMemory('collaboration-preview', initialData);
  function run(action: CollaborationAction) {
    const result = transitionPreview(data, action, crypto.randomUUID());
    if (!result.error) setData(result.data);
    return result.error;
  }
  return <Context.Provider value={{ ...data, run }}>{children}</Context.Provider>;
}
export function useCollaboration() {
  const c = useContext(Context);
  if (!c) throw new Error('CollaborationProvider is required');
  return c;
}
