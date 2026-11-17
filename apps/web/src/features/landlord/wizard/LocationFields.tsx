import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { AdministrativeUnit, ListingLocation } from '@dwell/types';
import { MapPin, CheckCircle, RefreshCw } from '@/components/ui/icons';
import { FieldError } from '@/components/ui/FieldError';
import { useToast } from '@/components/providers/ToastProvider';
import { ownerRequest } from '../data/listings.client';
import { AddressSelect } from './AddressSelect';
import { Field } from './Fields';
import type { StepProps } from './PropertySteps';
import styles from './StepOne.module.css';
const LocationPicker = dynamic(() => import('./LocationPicker'), {
  ssr: false,
  loading: () => <p>Đang mở bản đồ…</p>,
});
const key = (province: string, ward: string, address: string) =>
  JSON.stringify([province, ward, address.trim()]);
const regionKey = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/^(thanh pho|tinh|tp\.?)\s*/, '')
    .replace(/[^a-z0-9]/g, '');
export function LocationFields({ draft: d, update, errors }: StepProps) {
  const { notify } = useToast();
  const [provinces, setProvinces] = useState<AdministrativeUnit[]>([]);
  const [wards, setWards] = useState<{ provinceCode: string; items: AdministrativeUnit[] }>({
    provinceCode: '',
    items: [],
  });
  const [catalogError, setCatalogError] = useState('');
  const [retry, setRetry] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [locationError, setLocationError] = useState('');
  const hasInitialPin = Number.isFinite(d.latitude) && Number.isFinite(d.longitude);
  const [resolved, setResolved] = useState(() =>
    hasInitialPin
      ? JSON.stringify([key(d.province, d.ward, d.address), d.latitude, d.longitude])
      : '',
  );
  const [center, setCenter] = useState<{ latitude: number; longitude: number; zoom: number }>();
  const request = useRef<AbortController | null>(null);
  const revision = useRef(0);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const synced = useRef(hasInitialPin ? key(d.province, d.ward, d.address) : '');
  const current = useRef({ d, update });
  useEffect(() => {
    current.current = { d, update };
  });
  const province = useMemo(
    () => provinces.find((p) => regionKey(p.name) === regionKey(d.province)),
    [provinces, d.province],
  );
  const wardOptions = useMemo(
    () => (wards.provinceCode === province?.code ? wards.items : []),
    [wards.items, wards.provinceCode, province?.code],
  );
  const selectedWard = useMemo(
    () => wardOptions.find((w) => w.name === d.ward),
    [wardOptions, d.ward],
  );
  const addressKey = useMemo(
    () => key(d.province, d.ward, d.address),
    [d.province, d.ward, d.address],
  );
  const signature = useMemo(
    () => JSON.stringify([addressKey, d.latitude, d.longitude]),
    [addressKey, d.latitude, d.longitude],
  );

  useEffect(() => {
    const controller = new AbortController();
    ownerRequest<AdministrativeUnit[]>('/administrative-units', 'GET', undefined, controller.signal)
      .then((r) => {
        setProvinces(r.data || []);
        setCatalogError('');
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setCatalogError(
            error instanceof Error ? error.message : 'Không tải được danh mục tỉnh/thành.',
          );
          notify({
            id: 'wizard-location',
            tone: 'error',
            message: 'Không tải được tỉnh/thành.',
          });
        }
      });
    return () => controller.abort();
  }, [retry, notify]);
  useEffect(() => {
    if (!province) return;
    const controller = new AbortController();
    ownerRequest<AdministrativeUnit[]>(
      `/administrative-units?provinceCode=${province.code}`,
      'GET',
      undefined,
      controller.signal,
    )
      .then((r) => {
        setWards({ provinceCode: province.code, items: r.data || [] });
        setCatalogError('');
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setCatalogError(
            error instanceof Error ? error.message : 'Không tải được danh mục phường/xã.',
          );
          notify({
            id: 'wizard-location',
            tone: 'error',
            message: 'Không tải được phường/xã.',
          });
        }
      });
    return () => controller.abort();
  }, [province, retry, notify]);
  useEffect(() => {
    if (
      d.locationConfirmed ||
      !province ||
      !selectedWard ||
      d.address.trim().length < 5 ||
      synced.current === addressKey
    )
      return;
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    const version = ++revision.current;
    const timer = setTimeout(async () => {
      setBusy(true);
      setLocationError('');
      setStatus('Đang tìm địa chỉ trên bản đồ…');
      current.current.update('locationConfirmed', false);
      try {
        const params = new URLSearchParams({
          mode: 'forward',
          province: province.name,
          ward: selectedWard.name,
          address: d.address.trim(),
        });
        const response = await ownerRequest<ListingLocation>(
          `/location?${params}`,
          'GET',
          undefined,
          controller.signal,
        );
        if (controller.signal.aborted || version !== revision.current) return;
        const result = response.data!;
        current.current.update('latitude', result.latitude);
        current.current.update('longitude', result.longitude);
        setResolved(JSON.stringify([addressKey, result.latitude, result.longitude]));
        setStatus(
          result.precision === 'street'
            ? 'Chỉ tìm thấy tên đường, chưa xác định được số nhà. Chỉnh ghim đúng bất động sản rồi xác nhận.'
            : 'Đã tìm thấy vị trí gợi ý theo địa chỉ. Kiểm tra ghim đúng bất động sản rồi xác nhận.',
        );
      } catch (error) {
        if (!controller.signal.aborted && version === revision.current) {
          const latest = current.current.d;
          const hasPin = Number.isFinite(latest.latitude) && Number.isFinite(latest.longitude);
          setResolved(
            hasPin ? JSON.stringify([addressKey, latest.latitude, latest.longitude]) : '',
          );
          setLocationError(
            error instanceof Error ? error.message : 'Chưa tìm được địa chỉ trên bản đồ.',
          );
          notify({
            id: 'wizard-location',
            tone: 'warning',
            message: 'Chọn vị trí trên bản đồ.',
          });
          setStatus(
            hasPin
              ? 'Chưa tìm được vị trí mới. Ghim vẫn ở vị trí cũ; kiểm tra và chỉnh ghim đúng bất động sản trước khi xác nhận.'
              : 'Bạn có thể chạm bản đồ để chọn vị trí bất động sản. Địa chỉ chi tiết đã nhập được giữ nguyên.',
          );
        }
      } finally {
        if (!controller.signal.aborted && version === revision.current) setBusy(false);
      }
    }, 700);
    pendingTimer.current = timer;
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [addressKey, province, selectedWard, d.address, d.locationConfirmed, notify]);
  useEffect(() => () => request.current?.abort(), []);
  function invalidate() {
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
    ++revision.current;
    request.current?.abort();
    synced.current = '';
    setResolved('');
    setBusy(false);
    setLocationError('');
    setStatus('');
    update('locationConfirmed', false);
  }
  function choose(unit: AdministrativeUnit, level: 'province' | 'ward') {
    if (
      (level === 'province' && province?.code === unit.code) ||
      (level === 'ward' && selectedWard?.code === unit.code)
    )
      return;
    invalidate();
    update('district', '');
    update('latitude', undefined);
    update('longitude', undefined);
    if (level === 'province') {
      update('province', unit.name);
      update('ward', '');
    } else update('ward', unit.name);
    if (unit.latitude != null && unit.longitude != null)
      setCenter({
        latitude: unit.latitude,
        longitude: unit.longitude,
        zoom: level === 'province' ? 10 : 15,
      });
  }
  async function pick(latitude: number, longitude: number) {
    invalidate();
    update('latitude', latitude);
    update('longitude', longitude);
    const version = revision.current;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setStatus('Đang xác định tỉnh/thành và phường/xã tại ghim…');
    try {
      const response = await ownerRequest<ListingLocation>(
        `/location?${new URLSearchParams({ mode: 'reverse', latitude: String(latitude), longitude: String(longitude) })}`,
        'GET',
        undefined,
        controller.signal,
      );
      if (controller.signal.aborted || revision.current !== version) return;
      const result = response.data!;
      const nextKey = key(result.province, result.ward, current.current.d.address);
      synced.current = nextKey;
      update('province', result.province);
      update('ward', result.ward);
      update('district', '');
      setResolved(JSON.stringify([nextKey, latitude, longitude]));
      setStatus(
        'Đã cập nhật tỉnh/thành và phường/xã theo ghim. Địa chỉ chi tiết được giữ nguyên; kiểm tra rồi xác nhận vị trí bất động sản.',
      );
    } catch (error) {
      if (!controller.signal.aborted && version === revision.current) {
        setLocationError(error instanceof Error ? error.message : 'Chưa xác minh được vị trí.');
        setStatus('');
        notify({
          id: 'wizard-location',
          tone: 'error',
          message: 'Chưa xác định được khu vực ghim.',
        });
      }
    } finally {
      if (!controller.signal.aborted && version === revision.current) setBusy(false);
    }
  }
  async function confirm() {
    if (busy || !selectedWard || !province || d.address.trim().length < 5 || resolved !== signature)
      return;
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    const version = ++revision.current;
    setBusy(true);
    setLocationError('');
    setStatus('Đang kiểm tra ghim thuộc tỉnh/thành và phường/xã đã chọn…');
    try {
      await ownerRequest<ListingLocation>(
        `/location?${new URLSearchParams({ mode: 'verify', province: province.name, ward: selectedWard.name, address: d.address.trim(), latitude: String(d.latitude), longitude: String(d.longitude) })}`,
        'GET',
        undefined,
        controller.signal,
      );
      if (controller.signal.aborted || version !== revision.current) return;
      update('locationConfirmed', true);
      setStatus('');
    } catch (error) {
      if (!controller.signal.aborted && version === revision.current) {
        update('locationConfirmed', false);
        setLocationError(
          error instanceof Error
            ? error.message
            : 'Ghim chưa thuộc tỉnh/thành và phường/xã đã chọn.',
        );
        setStatus('');
        notify({
          id: 'wizard-location',
          tone: 'error',
          message: 'Ghim nằm ngoài phường/xã đã chọn.',
        });
      }
    } finally {
      if (!controller.signal.aborted && version === revision.current) setBusy(false);
    }
  }
  return (
    <fieldset>
      <legend>
        Địa điểm <span className="text-error">*</span>
      </legend>
      <p className={styles.hint}>
        Nhập địa chỉ chính xác. Số nhà, tên đường và vị trí bản đồ sẽ hiển thị công khai.
      </p>
      <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
        <AddressSelect
          label="Tỉnh/Thành phố"
          value={province?.name || ''}
          options={provinces}
          onChange={(unit) => choose(unit, 'province')}
          loading={!provinces.length && !catalogError}
          error={
            errors.province ||
            (d.province && provinces.length && !province
              ? 'Vui lòng chọn lại tỉnh/thành theo danh mục mới.'
              : undefined)
          }
        />
        <AddressSelect
          label="Phường/Xã/Đặc khu"
          value={selectedWard?.name || ''}
          options={wardOptions}
          onChange={(unit) => choose(unit, 'ward')}
          disabled={!province}
          loading={Boolean(province && wards.provinceCode !== province.code && !catalogError)}
          error={
            errors.ward ||
            (d.ward && wardOptions.length && !selectedWard
              ? 'Chọn lại phường/xã theo địa chỉ mới.'
              : undefined)
          }
        />
        {catalogError && (
          <div className="flex items-center gap-2">
            <FieldError message={catalogError} />
            <button
              type="button"
              aria-label="Tải lại danh mục"
              title="Tải lại danh mục"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-white text-navy transition-colors hover:border-navy hover:bg-surface"
              onClick={() => setRetry((v) => v + 1)}
            >
              <RefreshCw size={13} />
            </button>
          </div>
        )}
        <p className="text-[12px] leading-[18px] text-muted sm:leading-[19px]">
          Địa chỉ mới gồm tỉnh/thành và phường/xã/đặc khu, không còn cấp quận/huyện.
        </p>
        <div className={styles.addressField}>
          <Field
            label="Địa chỉ chi tiết"
            required
            error={errors.address}
            leadingIcon={<MapPin size={15} />}
            hintIcon={<MapPin size={13} />}
            hint="Nhập số nhà, tên đường, hẻm hoặc thôn/ấp; không chỉ ghi địa điểm gần đó. Địa chỉ này hiển thị công khai."
          >
            <input
              aria-label="Địa chỉ chi tiết"
              autoComplete="street-address"
              required
              maxLength={250}
              className={styles.locationInput}
              style={{ paddingLeft: '38px' }}
              value={d.address}
              placeholder="Ví dụ: 96/12 Nguyễn Trãi"
              onChange={(event) => {
                invalidate();
                update('address', event.target.value);
              }}
            />
          </Field>
        </div>
      </div>
      <div
        className="mt-4 space-y-2.5 overflow-hidden rounded-xl border border-border p-3 sm:mt-5 sm:space-y-3 sm:p-4"
        aria-busy={busy}
      >
        <p className="text-[13.5px] font-medium text-navy sm:text-[14px]">
          Vị trí bất động sản trên bản đồ <span className="text-error">*</span>
        </p>
        <p className="text-[12px] leading-[18px] text-muted sm:text-[12.5px] sm:leading-[19px]">
          Nhập hoặc sửa địa chỉ chi tiết để tìm vị trí gợi ý. Chạm bản đồ để chỉnh ghim đúng bất
          động sản; tỉnh/thành và phường/xã sẽ cập nhật theo ghim, địa chỉ chi tiết được giữ nguyên.
        </p>
        <LocationPicker
          latitude={d.latitude}
          longitude={d.longitude}
          center={center}
          onPick={pick}
        />
        <button
          type="button"
          className={`button-outline w-full text-[13px] sm:min-h-11 sm:w-auto sm:text-sm ${styles.confirmLocation}`}
          disabled={busy || !selectedWard || resolved !== signature || d.address.trim().length < 5}
          onClick={() => void confirm()}
        >
          {busy ? <RefreshCw size={16} className="animate-spin" /> : <MapPin size={16} />}
          <span>
            Tôi xác nhận ghim đúng vị trí {d.type === 'Mặt bằng' ? 'mặt bằng' : 'bất động sản'}
          </span>
        </button>
        <p className="text-[12px] leading-[18px] text-muted sm:text-[12.5px] sm:leading-[19px]">
          Xác nhận vị trí giúp tin đăng hiển thị đúng khu vực và người thuê dễ dàng tìm thấy{' '}
          {d.type === 'Mặt bằng' ? 'mặt bằng' : 'bất động sản'} của bạn.
        </p>
        {d.locationConfirmed && (
          <p className="flex items-start gap-2 text-[13px] text-success sm:text-sm">
            <CheckCircle size={16} className="mt-0.5 shrink-0" />
            Đã xác nhận vị trí: {d.latitude?.toFixed(6)}, {d.longitude?.toFixed(6)}
          </p>
        )}
        <p
          role="status"
          aria-live="polite"
          className="text-[12px] leading-[18px] text-muted sm:text-[12.5px] sm:leading-[19px]"
        >
          {status}
        </p>
        <FieldError message={locationError || errors.location} />
      </div>
    </fieldset>
  );
}
