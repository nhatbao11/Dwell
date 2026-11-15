'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import type { ConversationMessage, ViewingAppointment } from '@dwell/types';
import { retainCommunicationsConnection } from '../data/communications-connection';

export type CommunicationsStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline';

/** Live events are hints; periodic REST reconciliation also covers missed events and multi-instance delivery. */
export function useLiveCommunications({
  userId,
  onMessage,
  onAppointment,
  onSync,
}: {
  userId?: string;
  onMessage: (message: ConversationMessage) => void;
  onAppointment: (appointment: ViewingAppointment) => void;
  onSync: () => Promise<unknown>;
}): CommunicationsStatus {
  const [status, setStatus] = useState<CommunicationsStatus>('connecting');
  const message = useEffectEvent(onMessage);
  const appointment = useEffectEvent(onAppointment);
  const reconcile = useEffectEvent(onSync);

  useEffect(() => {
    if (!userId) return;
    let stopped = false;
    let opening = false;
    let syncing = false;
    let syncAgain = false;
    let ticks = 0;
    let connection: ReturnType<typeof retainCommunicationsConnection> | undefined;
    let socket: Awaited<ReturnType<typeof retainCommunicationsConnection>['socket']> | undefined;
    const seen = new Set<string>();
    const visible = () => document.visibilityState === 'visible' && navigator.onLine;
    const sync = async () => {
      if (stopped || !visible()) return;
      if (syncing) {
        syncAgain = true;
        return;
      }
      syncing = true;
      try {
        await reconcile();
      } catch {
        /* Keep messages/drafts and retry without a page reload. */
      } finally {
        syncing = false;
        if (syncAgain && !stopped) {
          syncAgain = false;
          void sync();
        }
      }
    };
    const ready = () => {
      if (stopped) return;
      setStatus('connected');
      void sync();
    };
    const disconnected = () => {
      if (!stopped) setStatus(navigator.onLine ? 'reconnecting' : 'offline');
    };
    const onMessage = (value: ConversationMessage) => {
      if (stopped || seen.has(value.id)) return;
      seen.add(value.id);
      if (seen.size > 1000) seen.delete(seen.values().next().value!);
      message(value);
    };
    const onAppointment = (value: ViewingAppointment) => {
      if (!stopped) appointment(value);
    };
    const onRead = () => void sync();
    const open = async () => {
      if (stopped || opening || !visible()) return;
      if (socket) {
        if (!socket.connected && !socket.active) socket.connect();
        return;
      }
      opening = true;
      try {
        connection = retainCommunicationsConnection(userId);
        const connected = await connection.socket;
        if (stopped) return;
        socket = connected;
        connected.on('connect', ready);
        connected.on('communications.ready', ready);
        connected.on('disconnect', disconnected);
        connected.on('connect_error', disconnected);
        connected.on('message.created', onMessage);
        connected.on('appointment.created', onAppointment);
        connected.on('appointment.updated', onAppointment);
        connected.on('conversation.read', onRead);
        if (connected.connected) ready();
      } catch {
        connection?.release();
        connection = undefined;
        disconnected();
      } finally {
        opening = false;
      }
    };
    const resume = () => {
      if (!visible()) return;
      void open();
      void sync();
    };
    const offline = () => setStatus('offline');
    queueMicrotask(() => {
      if (stopped) return;
      setStatus(navigator.onLine ? 'connecting' : 'offline');
      resume();
    });
    // Reconcile every 5s while disconnected, every 30s while connected; never poll a hidden tab.
    const timer = setInterval(() => {
      if (!visible()) return;
      ticks++;
      void open();
      if (!socket?.connected || ticks % 6 === 0) void sync();
    }, 5000);
    window.addEventListener('focus', resume);
    window.addEventListener('online', resume);
    window.addEventListener('offline', offline);
    document.addEventListener('visibilitychange', resume);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener('focus', resume);
      window.removeEventListener('online', resume);
      window.removeEventListener('offline', offline);
      document.removeEventListener('visibilitychange', resume);
      socket?.off('connect', ready);
      socket?.off('communications.ready', ready);
      socket?.off('disconnect', disconnected);
      socket?.off('connect_error', disconnected);
      socket?.off('message.created', onMessage);
      socket?.off('appointment.created', onAppointment);
      socket?.off('appointment.updated', onAppointment);
      socket?.off('conversation.read', onRead);
      connection?.release();
    };
  }, [userId]);
  return status;
}
