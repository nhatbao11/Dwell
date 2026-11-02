'use client';

import type { ReactNode, FormEvent } from 'react';

export function FilterForm({ children }: { children: ReactNode }) {
  function validate(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    for (const [min, max] of [
      ['minPrice', 'maxPrice'],
      ['minArea', 'maxArea'],
    ]) {
      const from = form.elements.namedItem(min) as HTMLInputElement;
      const to = form.elements.namedItem(max) as HTMLInputElement;
      if (from.value && to.value && Number(from.value) > Number(to.value)) {
        event.preventDefault();
        to.setCustomValidity('Giá trị tối đa phải lớn hơn hoặc bằng giá trị tối thiểu.');
        to.reportValidity();
        return;
      }
    }
  }
  return (
    <form
      action="/search"
      method="get"
      aria-label="Điều kiện tìm phòng"
      onSubmit={validate}
      onInput={(event) => {
        const form = event.currentTarget;
        for (const name of ['maxPrice', 'maxArea'])
          (form.elements.namedItem(name) as HTMLInputElement).setCustomValidity('');
      }}
    >
      {children}
    </form>
  );
}
