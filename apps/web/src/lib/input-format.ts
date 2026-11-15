export function formatPhoneInput(value: string): string {
  const compact = value.replace(/[^\d+]/g, '');
  if (compact.startsWith('+84')) {
    const digits = compact.slice(3).replace(/\D/g, '');
    return ['+84', digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)]
      .filter(Boolean)
      .join(' ');
  }
  const digits = compact.replace(/\D/g, '');
  const grouped = [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7)]
    .filter(Boolean)
    .join(' ');
  return `${compact.startsWith('+') ? '+' : ''}${grouped}`;
}

export function formatMoneyInput(value: string): string {
  return value.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Keep the caret beside the same digit while separators are inserted or removed. */
export function applyInputFormat(
  input: HTMLInputElement,
  format: (value: string) => string,
  inputType?: string,
): string {
  const raw = input.value;
  const formatted = format(raw);
  const position = (offset: number) => {
    const count = raw.slice(0, offset).replace(/\D/g, '').length;
    if (!count) {
      const firstDigit = formatted.search(/\d/);
      return firstDigit < 0 ? formatted.length : Math.min(offset, firstDigit);
    }
    let seen = 0;
    for (let index = 0; index < formatted.length; index++) {
      if (/\d/.test(formatted[index]) && ++seen === count) return index + 1;
    }
    return formatted.length;
  };
  const start = input.selectionStart;
  const end = input.selectionEnd;
  input.value = formatted;
  if (start !== null && end !== null) {
    let nextStart = position(start);
    let nextEnd = position(end);
    // A reinserted separator must not trap the Delete key at the same position.
    if (inputType === 'deleteContentForward' && start === end) {
      while (nextStart < formatted.length && /[.\s]/.test(formatted[nextStart])) nextStart++;
      nextEnd = nextStart;
    }
    input.setSelectionRange(nextStart, nextEnd);
  }
  return formatted;
}
