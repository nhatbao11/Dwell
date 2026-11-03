import 'server-only';
import type { FinanceSession, FinancePreviewData } from '../finance-types';

// Reference finance preview; this catalog is independent of the operational service demo.
export function createFinancePreviewData(): FinancePreviewData {
  const NOW = new Date(Date.UTC(2026, 10, 2, 10, 35));
  const PKGS = [
    {
      id: 'LITE-1',
      name: 'Đăng tin lẻ',
      price: 29000,
      credits: 1,
      term: 30,
      group: 'Gói đăng tin',
      status: 'Đang bán',
    },
    {
      id: 'COMBO-5',
      name: 'Combo 5',
      price: 119000,
      credits: 5,
      term: 90,
      group: 'Gói đăng tin',
      status: 'Đang bán',
    },
    {
      id: 'COMBO-10',
      name: 'Combo 10',
      price: 199000,
      credits: 10,
      term: 180,
      group: 'Gói đăng tin',
      status: 'Đang bán',
    },
    {
      id: 'COMBO-20',
      name: 'Combo 20',
      price: 349000,
      credits: 20,
      term: 365,
      group: 'Gói đăng tin',
      status: 'Đang bán',
    },
  ];
  const USERS = [
    'USR-000128',
    'USR-000219',
    'USR-000233',
    'USR-000245',
    'USR-000261',
    'USR-000274',
    'USR-000317',
    'USR-000341',
    'USR-000402',
    'USR-000512',
    'USR-000118',
    'USR-000142',
    'USR-000186',
    'USR-000204',
    'USR-000227',
    'USR-000238',
    'USR-000256',
    'USR-000289',
    'USR-000295',
    'USR-000306',
    'USR-000322',
    'USR-000338',
    'USR-000355',
    'USR-000361',
    'USR-000388',
    'USR-000394',
    'USR-000415',
    'USR-000427',
    'USR-000433',
    'USR-000448',
  ];

  let seed = 20261102;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
  const SESSIONS: FinanceSession[] = [];
  let n = 0;
  for (let d = 0; d < 61; d++) {
    const day = new Date(Date.UTC(2026, 8, 3 + d));
    if (day > NOW) break;
    const count = 1 + Math.floor(rnd() * 5);
    for (let i = 0; i < count; i++) {
      const at = new Date(
        Date.UTC(
          day.getUTCFullYear(),
          day.getUTCMonth(),
          day.getUTCDate(),
          8 + Math.floor(rnd() * 13),
          Math.floor(rnd() * 60),
        ),
      );
      if (at > NOW) continue;
      const pkg = pick(PKGS);
      const r = rnd();
      let stoppedAt = 5,
        payStatus = '',
        recon = '',
        verified = null,
        refund = 0,
        activation = '',
        invoice = '',
        expired = false,
        used = 0;
      if (r < 0.56) {
        payStatus = 'Đã thanh toán';
        verified = pkg.price;
        recon = 'Đã đối soát';
        activation = rnd() < 0.94 ? 'Đã kích hoạt' : 'Kích hoạt lỗi';
        const ir = rnd();
        invoice =
          ir < 0.71
            ? 'Đã phát hành'
            : ir < 0.88
              ? 'Chờ phát hành'
              : ir < 0.95
                ? 'Phát hành lỗi'
                : 'Cần điều chỉnh';
        if (rnd() < 0.03) refund = pkg.price;
        used = Math.min(pkg.credits, Math.floor(pkg.credits * (0.25 + rnd() * 0.6)));
      } else if (r < 0.66) {
        payStatus = 'Cần đối soát';
        verified = rnd() < 0.5 ? pkg.price - 20000 : pkg.price + 10000;
        recon = 'Có chênh lệch';
        activation = 'Chưa kích hoạt';
        invoice = 'Chờ thanh toán';
      } else if (r < 0.76) {
        stoppedAt = 4;
        payStatus = 'Chờ thanh toán';
      } else if (r < 0.84) {
        stoppedAt = 4;
        payStatus = 'Hết hạn';
        expired = true;
      } else if (r < 0.91) {
        stoppedAt = 3;
      } else if (r < 0.96) {
        stoppedAt = 2;
      } else {
        stoppedAt = 1;
      }
      n++;
      SESSIONS.push({
        sid: 'CHK-2026-' + String(1000 + n),
        at: new Date(at.getTime() - 7 * 3600000).toISOString(),
        userId: pick(USERS),
        pkg,
        order: stoppedAt >= 4 ? 'ORD-2026-' + String(10000 + n) : '',
        stoppedAt,
        payStatus,
        verified,
        refund,
        recon,
        activation,
        invoice,
        expired,
        used,
        expected: stoppedAt >= 4 ? pkg.price : null,
      });
    }
  }

  return { packages: PKGS, sessions: SESSIONS, snapshot: '2026-11-02T10:35:00+07:00' };
}
