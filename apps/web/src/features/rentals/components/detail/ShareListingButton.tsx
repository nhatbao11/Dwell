'use client';

import { roomDetailsHref } from '@/lib/routes';

import { useId, useState } from 'react';
import { Check, Share2 } from 'lucide-react';

export function ShareListingButton({ id, title }: { id: string; title: string }) {
  const inputId = useId();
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
    } catch {
      setManualLink(url);
    }
  }
  return (
    <div className="relative min-w-0">
      <button type="button" className="button-outline w-full" onClick={share}>
        {copied ? <Check size={17} /> : <Share2 size={17} />}
        <span>{copied ? 'Đã sao chép' : 'Chia sẻ'}</span>
      </button>
      <span role="status" className="sr-only">
        {copied
          ? 'Đã sao chép liên kết tin đăng'
          : manualLink
            ? 'Hãy sao chép liên kết bên dưới'
            : ''}
      </span>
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
