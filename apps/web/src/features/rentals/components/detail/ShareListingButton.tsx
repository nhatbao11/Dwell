'use client';

import { useToast } from '@/components/providers/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { roomDetailsHref } from '@/lib/routes';

import { useId, useState } from 'react';
import { Check, Share2 } from '@/components/ui/icons';

export function ShareListingButton({ id, title }: { id: string; title: string }) {
  const inputId = useId();
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState('');
  async function share() {
    const url = new URL(roomDetailsHref(id), window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setManualLink('');
      notify({ id: `share:${id}`, message: 'Đã sao chép liên kết.' });
    } catch {
      setCopied(false);
      setManualLink(url);
      notify({
        id: `share:${id}`,
        tone: 'warning',
        message: getErrorMessage({ code: 'CLIPBOARD_UNAVAILABLE' }),
      });
    }
  }
  return (
    <div className="relative min-w-0 shrink-0">
      <button
        type="button"
        className="button-outline w-full shrink-0 whitespace-nowrap"
        onClick={share}
      >
        {copied ? <Check size={17} /> : <Share2 size={17} />}
        <span className="whitespace-nowrap">{copied ? 'Đã sao chép' : 'Chia sẻ'}</span>
      </button>
      {manualLink && (
        <div className="fixed inset-x-4 top-24 z-50 mt-2 rounded-lg sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:w-64 border border-border bg-white p-3 shadow-lg">
          <label className="text-label text-muted" htmlFor={inputId}>
            Sao chép liên kết này
          </label>
          <input
            id={inputId}
            className="mt-2 w-full rounded border border-border p-2 text-sm"
            value={manualLink}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      )}
    </div>
  );
}
