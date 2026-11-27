/** A listing may quote a monthly amount or a short price note such as “Thương lượng”. */
export function rentalPriceAmount(value: string): number | null {
  const text = value.trim();
  return /^\d+$/.test(text) &&
    Number.isSafeInteger(Number(text)) &&
    Number(text) > 0 &&
    Number(text) <= 100000000000
    ? Number(text)
    : null;
}
export function isValidRentalPrice(value: string): boolean {
  const text = value.trim();
  return (
    rentalPriceAmount(text) !== null ||
    (text.length >= 2 &&
      text.length <= 100 &&
      !/^(?:NaN|[+-]?Infinity)$/i.test(text) &&
      !/[\r\n]/.test(text) &&
      /\p{L}/u.test(text))
  );
}
