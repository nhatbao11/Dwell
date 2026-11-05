export function formatMoney(amount: number | null): string {
  if (amount === null) return 'Chưa cung cấp';
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value));
}
