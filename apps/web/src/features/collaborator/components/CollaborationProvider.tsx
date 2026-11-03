'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { usePreviewMemory } from '@/lib/use-preview-memory';
import type { CollaborationData, PreviewMode } from '../types';
import { transitionPreview, type CollaborationAction } from '../preview-transitions';
const Context = createContext<
  | (CollaborationData & {
      mode: PreviewMode;
      setMode: (mode: PreviewMode) => void;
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
  const [data, setData] = usePreviewMemory('collaboration-preview', initialData),
    [mode, setMode] = usePreviewMemory<PreviewMode>('collaboration-preview-mode', 'data');
  function run(action: CollaborationAction) {
    if (mode !== 'data') return 'Chọn dữ liệu mẫu đầy đủ để thử thao tác.';
    const result = transitionPreview(data, action, crypto.randomUUID());
    if (!result.error) setData(result.data);
    return result.error;
  }
  return <Context.Provider value={{ ...data, mode, setMode, run }}>{children}</Context.Provider>;
}
export function useCollaboration() {
  const c = useContext(Context);
  if (!c) throw new Error('CollaborationProvider is required');
  return c;
}
