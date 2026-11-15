'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { ShieldCheck } from '@/components/ui/icons';
import { useSession } from '@/lib/auth-session';

const CONSENT_STORAGE_KEY = 'dwell_cookie_consent';
const VISITOR_STORAGE_KEY = 'dwell_visitor_id';
const CONSENT_CHANGE_EVENT = 'dwell-consent-change';

export type CookieConsentState = 'accepted' | 'essential' | null;

function mapPropertyTypeLabel(raw: string): string {
  const map: Record<string, string> = {
    BOARDING_HOUSE: 'Phòng trọ',
    MINI_APARTMENT: 'Studio',
    APARTMENT: 'Căn hộ',
  };
  return raw
    .split(',')
    .map((item) => {
      const t = item.trim();
      return map[t] || t;
    })
    .filter(Boolean)
    .join(', ');
}

function subscribeConsent(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(CONSENT_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
  };
}

function getConsentSnapshot(): CookieConsentState {
  try {
    const stored = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (stored === 'accepted' || stored === 'essential') return stored;
    return null;
  } catch {
    return null;
  }
}

function getConsentServerSnapshot(): CookieConsentState {
  return 'accepted';
}

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let vid = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!vid) {
      const randomHex = Array.from({ length: 8 }, () =>
        Math.floor(Math.random() * 16).toString(16),
      ).join('');
      vid = `vis_${randomHex}`;
      window.localStorage.setItem(VISITOR_STORAGE_KEY, vid);
    }
    document.cookie = `${VISITOR_STORAGE_KEY}=${vid}; path=/; max-age=${180 * 86400}; SameSite=Lax`;
    return vid;
  } catch {
    return 'vis_guest';
  }
}

function sendTrackPayload(payload: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/track', blob);
      return;
    }
    void fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    });
  } catch {
    // Non-blocking analytics
  }
}

export function BehaviorTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { session, ready } = useSession();
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentServerSnapshot,
  );
  const lastTrackedKeyRef = useRef<string>('');

  const resolveActor = useCallback(() => {
    const visitorId = getOrCreateVisitorId();
    if (session) {
      const role = session.roles.includes('LANDLORD')
        ? 'LANDLORD'
        : session.roles.includes('ADMIN')
          ? 'ADMIN'
          : 'TENANT';
      return {
        userId: session.id,
        visitorId,
        userName: session.name,
        userRole: role,
      };
    }
    return {
      userId: null,
      visitorId,
      userName: `Khách chưa đăng nhập (${visitorId.slice(0, 8)})`,
      userRole: 'GUEST' as const,
    };
  }, [session]);

  // Track route & filter interactions ONLY after session is ready and actual DOM results are rendered
  useEffect(() => {
    if (!ready || !pathname || pathname.startsWith('/admin')) return;
    const queryStr = searchParams?.toString() || '';

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    const tryTrack = () => {
      if (cancelled) return;
      const actor = resolveActor();

      if (pathname === '/search') {
        const resultEl = document.querySelector('[data-dwell-search-total]');
        // Wait up to 3 seconds for Suspense <ListingResultsSection> to finish rendering actual result count
        if (!resultEl && attempts < 15) {
          attempts += 1;
          timer = setTimeout(tryTrack, 200);
          return;
        }
        const rawTotal = resultEl?.getAttribute('data-dwell-search-total');
        const resultsCount = rawTotal !== null && rawTotal !== undefined ? Number(rawTotal) : 0;

        const fullKey = `search:${queryStr}:${actor.userId || actor.visitorId}`;
        if (lastTrackedKeyRef.current === fullKey) return;
        lastTrackedKeyRef.current = fullKey;

        const province = searchParams.get('province') || '';
        const ward = searchParams.get('ward') || '';
        const district = searchParams.get('district') || '';
        const types = searchParams.getAll('types');
        const rawType =
          types.join(', ') ||
          searchParams.get('typeLabel') ||
          searchParams.get('propertyType') ||
          '';
        const typeLabel = mapPropertyTypeLabel(rawType);
        const minPrice = searchParams.get('minPrice')
          ? Number(searchParams.get('minPrice'))
          : undefined;
        const maxPrice = searchParams.get('maxPrice')
          ? Number(searchParams.get('maxPrice'))
          : undefined;
        const amenities = searchParams.getAll('amenities');
        const sort = searchParams.get('sort') || 'newest';

        const parts: string[] = [];
        if (ward || district || province) {
          parts.push([ward || district, province].filter(Boolean).join(', '));
        }
        if (typeLabel) parts.push(typeLabel);
        if (sort && sort !== 'newest') parts.push(`Sắp xếp: ${sort}`);

        sendTrackPayload({
          ...actor,
          searchMode: 'filter',
          keyword: parts.length ? `Lọc phòng: ${parts.join(' · ')}` : 'Mở trang Tìm kiếm & Bộ lọc',
          province,
          district: ward || district,
          propertyType: typeLabel,
          minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
          maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
          amenities,
          resultsCount: Number.isFinite(resultsCount) ? resultsCount : 0,
        });
        return;
      }

      if (pathname === '/account/search' || pathname === '/workplace-search') {
        const workplaceEl = document.querySelector('[data-dwell-workplace-total]');
        const rawTotal = workplaceEl?.getAttribute('data-dwell-workplace-total');
        if ((!workplaceEl || rawTotal === '') && attempts < 15) {
          attempts += 1;
          timer = setTimeout(tryTrack, 250);
          return;
        }
        const placeName =
          workplaceEl?.getAttribute('data-dwell-workplace-place') || 'Vị trí làm việc / học tập';
        const radiusStr = workplaceEl?.getAttribute('data-dwell-workplace-radius') || '5';
        const resultsCount = rawTotal ? Number(rawTotal) : 0;

        const fullKey = `workplace:${placeName}:${radiusStr}:${actor.userId || actor.visitorId}`;
        if (lastTrackedKeyRef.current === fullKey) return;
        lastTrackedKeyRef.current = fullKey;

        sendTrackPayload({
          ...actor,
          searchMode: 'workplace',
          keyword: `Tìm quanh: ${placeName} (${radiusStr} km)`,
          province: 'Thành phố Hồ Chí Minh',
          district: placeName,
          propertyType: '',
          radiusKm: Number(radiusStr) || 5,
          resultsCount: Number.isFinite(resultsCount) ? resultsCount : 0,
        });
        return;
      }

      if (pathname.startsWith('/rooms/')) {
        const roomEl = document.querySelector('[data-dwell-room-title]');
        if (!roomEl && attempts < 10) {
          attempts += 1;
          timer = setTimeout(tryTrack, 200);
          return;
        }
        const roomId = pathname.replace('/rooms/', '');
        const fullKey = `room:${roomId}:${actor.userId || actor.visitorId}`;
        if (lastTrackedKeyRef.current === fullKey) return;
        lastTrackedKeyRef.current = fullKey;

        const title =
          roomEl?.getAttribute('data-dwell-room-title') || `Phòng #${roomId.slice(0, 8)}`;
        const province = roomEl?.getAttribute('data-dwell-room-province') || '';
        const district = roomEl?.getAttribute('data-dwell-room-district') || '';
        const propertyType = roomEl?.getAttribute('data-dwell-room-type') || '';
        const price = Number(roomEl?.getAttribute('data-dwell-room-price') || 0);

        sendTrackPayload({
          ...actor,
          searchMode: 'view_room',
          keyword: `Xem phòng: ${title}`,
          province,
          district,
          propertyType,
          maxPrice: price > 0 ? price : undefined,
          resultsCount: 1,
        });
        return;
      }

      const fullKey = `${pathname}?${queryStr}:${actor.userId || actor.visitorId}`;
      if (lastTrackedKeyRef.current === fullKey) return;
      lastTrackedKeyRef.current = fullKey;

      if (pathname === '/saved') {
        sendTrackPayload({
          ...actor,
          searchMode: 'save_room',
          keyword: 'Mở danh sách Tin đã lưu & So sánh phòng',
          resultsCount: 1,
        });
        return;
      }

      if (pathname.startsWith('/account/messages') || pathname.startsWith('/account/viewings')) {
        sendTrackPayload({
          ...actor,
          searchMode: 'contact_landlord',
          keyword: pathname.startsWith('/account/messages')
            ? 'Mở hộp thư nhắn tin với Chủ trọ'
            : 'Mở quản lý Lịch hẹn xem phòng',
          resultsCount: 1,
        });
        return;
      }

      if (pathname.startsWith('/landlord')) {
        sendTrackPayload({
          ...actor,
          userRole: 'LANDLORD',
          searchMode: 'landlord_action',
          keyword: pathname.includes('/new')
            ? 'Chủ trọ mở trình tạo tin đăng mới'
            : 'Chủ trọ quản lý danh sách tin đăng',
          resultsCount: 1,
        });
      }
    };

    timer = setTimeout(tryTrack, 150);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [ready, pathname, searchParams, resolveActor]);

  // Track interactive button clicks (Save room, Contact landlord, Landlord wizard steps)
  useEffect(() => {
    if (!ready) return;
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('button, a');
      if (!target || window.location.pathname.startsWith('/admin')) return;
      const label = (target.getAttribute('aria-label') || target.textContent || '')
        .trim()
        .replace(/\s+/g, ' ');
      if (!label) return;

      const lower = label.toLowerCase();
      const actor = resolveActor();

      if (lower.includes('lưu tin') || lower.includes('bỏ lưu') || lower.includes('lưu phòng')) {
        sendTrackPayload({
          ...actor,
          searchMode: 'save_room',
          keyword: `Tương tác: ${label.slice(0, 80)}`,
          resultsCount: 1,
        });
      } else if (
        lower.includes('nhắn tin') ||
        lower.includes('liên hệ') ||
        lower.includes('đặt lịch xem') ||
        lower.includes('hẹn xem phòng') ||
        lower.includes('gửi yêu cầu')
      ) {
        sendTrackPayload({
          ...actor,
          searchMode: 'contact_landlord',
          keyword: `Liên hệ / Đặt lịch: ${label.slice(0, 80)}`,
          resultsCount: 1,
        });
      } else if (
        window.location.pathname.startsWith('/landlord') &&
        (lower.includes('gửi duyệt') ||
          lower.includes('đăng tin') ||
          lower.includes('xuất bản') ||
          lower.includes('lưu nháp'))
      ) {
        sendTrackPayload({
          ...actor,
          userRole: 'LANDLORD',
          searchMode: 'landlord_action',
          keyword: `Thao tác Chủ trọ: ${label.slice(0, 80)}`,
          resultsCount: 1,
        });
      }
    };

    document.addEventListener('click', handleClick, { capture: true, passive: true });
    return () => document.removeEventListener('click', handleClick, { capture: true });
  });

  function acknowledgeCookieBanner() {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, 'accepted');
      getOrCreateVisitorId();
      window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  if (consent !== null || pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label="Thông báo sử dụng Cookie"
      className="fixed inset-x-3 bottom-16 z-40 mx-auto max-w-3xl rounded-2xl border border-navy/15 bg-white/95 p-3.5 shadow-[0_12px_36px_rgba(14,33,64,0.16)] backdrop-blur sm:inset-x-6 sm:bottom-4 sm:p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-info-soft text-navy">
            <ShieldCheck size={16} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-navy sm:text-sm">
              Trải nghiệm & Quyền riêng tư trên Dwell
            </p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted sm:text-xs">
              Chúng tôi sử dụng cookie và công nghệ tương tự để duy trì hoạt động ổn định, bảo mật
              tài khoản và nâng cao trải nghiệm sử dụng các tính năng trên nền tảng. Xem thêm tại{' '}
              <Link
                href="/chinh-sach-cookie"
                className="font-semibold text-navy underline underline-offset-2 hover:text-primary-hover"
              >
                Chính sách Cookie
              </Link>
              .
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            onClick={acknowledgeCookieBanner}
            className="min-h-9 rounded-xl bg-navy px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </aside>
  );
}
