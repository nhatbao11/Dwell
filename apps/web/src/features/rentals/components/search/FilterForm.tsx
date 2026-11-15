'use client';

import { useRouter } from 'next/navigation';
import { useTransition, type ReactNode, type FormEvent } from 'react';

export function FilterForm({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    for (const [min, max] of [
      ['minPrice', 'maxPrice'],
      ['minArea', 'maxArea'],
    ]) {
      const from = form.elements.namedItem(min) as HTMLInputElement | null;
      const to = form.elements.namedItem(max) as HTMLInputElement | null;
      if (from?.value && to?.value && Number(from.value) > Number(to.value)) {
        to.setCustomValidity('Giá trị tối đa phải lớn hơn hoặc bằng giá trị tối thiểu.');
        to.reportValidity();
        return;
      }
    }

    const formData = new FormData(form);
    const params = new URLSearchParams();
    const multiMap = new Map<string, string[]>();

    for (const [key, value] of formData.entries()) {
      if (typeof value === 'string' && value.trim()) {
        const val = value.trim();
        if (key === 'types' || key === 'amenities') {
          const list = multiMap.get(key) || [];
          list.push(val);
          multiMap.set(key, list);
        } else {
          params.set(key, val);
        }
      }
    }
    for (const [key, list] of multiMap.entries()) {
      list.forEach((value) => params.append(key, value));
    }

    const targetUrl = `/search${params.toString() ? `?${params.toString()}` : ''}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    window.dispatchEvent(new CustomEvent('dwell:filter-close'));
    if (targetUrl === currentUrl) return;
    window.dispatchEvent(new CustomEvent('dwell:search-loading', { detail: { loading: true } }));
    startTransition(() => {
      router.push(targetUrl, { scroll: false });
    });
  }

  return (
    <form
      action="/search"
      method="get"
      aria-label="Điều kiện tìm phòng"
      className={className}
      onSubmit={handleSubmit}
      onInput={(event) => {
        const form = event.currentTarget;
        for (const name of ['maxPrice', 'maxArea']) {
          const item = form.elements.namedItem(name) as HTMLInputElement | null;
          if (item) item.setCustomValidity('');
        }
      }}
    >
      {children}
    </form>
  );
}
