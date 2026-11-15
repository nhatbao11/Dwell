'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ShieldCheck } from '@/components/ui/icons';
import { useSession } from '@/lib/auth-session';

const CONSENT_STORAGE_KEY = 'dwell_cookie_consent';
const VISITOR_STORAGE_KEY = 'dwell_visitor_id';
const COOKIE_NOTICE_SEEN_KEY = 'dwell_cookie_notice_seen';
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
  const [noticeVisible, setNoticeVisible] = useState(false);
  const noticeInitialized = useRef(false);

  useEffect(() => {
    if (!ready || !pathname || pathname.startsWith('/admin') || noticeInitialized.current) return;
    noticeInitialized.current = true;
    if (getConsentSnapshot() !== null) return;
    let seen = document.cookie
      .split(';')
      .some((part) => part.trim() === `${COOKIE_NOTICE_SEEN_KEY}=1`);
    try {
      seen ||= window.localStorage.getItem(COOKIE_NOTICE_SEEN_KEY) === '1';
      window.localStorage.setItem(COOKIE_NOTICE_SEEN_KEY, '1');
    } catch {
      // The first-visit cookie also remembers the notice when local storage is unavailable.
    }
    document.cookie = `${COOKIE_NOTICE_SEEN_KEY}=1; path=/; max-age=31536000; SameSite=Lax`;
    queueMicrotask(() => setNoticeVisible(!seen));
  }, [ready, pathname]);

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

  // Track route & filter interactions ONLY for GUEST and TENANT when actual filter criteria are applied
  useEffect(() => {
    if (!ready || !pathname || pathname.startsWith('/admin')) return;
    const queryStr = searchParams?.toString() || '';

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    const tryTrack = () => {
      if (cancelled) return;
      const actor = resolveActor();

      // Only track behavior of GUEST and TENANT
      if (actor.userRole !== 'GUEST' && actor.userRole !== 'TENANT') {
        return;
      }

      if (pathname === '/search') {
        const province = (searchParams.get('province') || '').trim();
        const ward = (searchParams.get('ward') || '').trim();
        const district = (searchParams.get('district') || '').trim();
        const types = searchParams
          .getAll('types')
          .map((t) => t.trim())
          .filter(Boolean);
        const rawType =
          types.join(', ') ||
          (searchParams.get('typeLabel') || '').trim() ||
          (searchParams.get('propertyType') || '').trim();
        const typeLabel = mapPropertyTypeLabel(rawType);

        let minPrice = searchParams.get('minPrice')
          ? Number(searchParams.get('minPrice'))
          : undefined;
        let maxPrice = searchParams.get('maxPrice')
          ? Number(searchParams.get('maxPrice'))
          : undefined;
        const priceRange = (searchParams.get('priceRange') || '').trim();
        if (priceRange === 'max-3000000') {
          minPrice = undefined;
          maxPrice = 3000000;
        } else if (priceRange === '3000000-5000000') {
          minPrice = 3000000;
          maxPrice = 5000000;
        } else if (priceRange === '5000000-8000000') {
          minPrice = 5000000;
          maxPrice = 8000000;
        } else if (priceRange === '8000000-12000000') {
          minPrice = 8000000;
          maxPrice = 12000000;
        } else if (priceRange === 'min-12000000') {
          minPrice = 12000000;
          maxPrice = undefined;
        }

        const amenities = searchParams
          .getAll('amenities')
          .map((a) => a.trim())
          .filter(Boolean);
        const minArea = (searchParams.get('minArea') || '').trim();
        const maxArea = (searchParams.get('maxArea') || '').trim();
        const furnishing = (searchParams.get('furnishing') || '').trim();
        const bedrooms = (searchParams.get('bedrooms') || '').trim();
        const availableBy = (searchParams.get('availableBy') || '').trim();

        const validMinPrice =
          minPrice !== undefined && Number.isFinite(minPrice) && minPrice > 0
            ? minPrice
            : undefined;
        const validMaxPrice =
          maxPrice !== undefined && Number.isFinite(maxPrice) && maxPrice > 0
            ? maxPrice
            : undefined;

        // Skip tracking if the filter is completely empty
        const hasAnyFilter = Boolean(
          province ||
          ward ||
          district ||
          typeLabel ||
          validMinPrice !== undefined ||
          validMaxPrice !== undefined ||
          amenities.length > 0 ||
          minArea ||
          maxArea ||
          furnishing ||
          bedrooms ||
          availableBy,
        );
        if (!hasAnyFilter) {
          return;
        }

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

        const parts: string[] = [];
        if (ward || district || province) {
          parts.push([ward || district, province].filter(Boolean).join(', '));
        }
        if (typeLabel) parts.push(typeLabel);
        if (validMinPrice !== undefined || validMaxPrice !== undefined) {
          const minLabel = validMinPrice ? `${Math.round(validMinPrice / 100000) / 10}tr` : '0đ';
          const maxLabel = validMaxPrice
            ? `${Math.round(validMaxPrice / 100000) / 10}tr`
            : 'Trên 12tr';
          parts.push(
            validMinPrice && validMaxPrice
              ? `Giá ${minLabel}–${maxLabel}`
              : validMaxPrice
                ? `Giá dưới ${maxLabel}`
                : `Giá từ ${minLabel}`,
          );
        }
        if (bedrooms) parts.push(`${bedrooms === '3' ? '3+' : bedrooms} phòng ngủ`);
        if (minArea || maxArea) {
          parts.push(`DT ${minArea || '0'}–${maxArea || '∞'}m²`);
        }

        sendTrackPayload({
          ...actor,
          searchMode: 'filter',
          keyword: `Lọc phòng: ${parts.join(' · ') || 'Bộ lọc nâng cao'}`,
          province,
          district: ward || district,
          propertyType: typeLabel,
          minPrice: validMinPrice,
          maxPrice: validMaxPrice,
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
        const placeName = (workplaceEl?.getAttribute('data-dwell-workplace-place') || '').trim();
        // Skip if workplace filter is empty
        if (!placeName || placeName === 'Vị trí làm việc / học tập') {
          return;
        }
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
      }
    };

    timer = setTimeout(tryTrack, 150);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [ready, pathname, searchParams, resolveActor]);

  function acknowledgeCookieBanner() {
    setNoticeVisible(false);
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, 'accepted');
      getOrCreateVisitorId();
      window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  if (!noticeVisible || consent !== null || pathname?.startsWith('/admin')) {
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
