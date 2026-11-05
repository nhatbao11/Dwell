'use client';

import { Alert } from '@/components/ui/Alert';
import { useState, useEffect, useRef, useMemo, useSyncExternalStore } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Check, ArrowLeft, ArrowRight, Save, Info, Eye, X } from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { useLandlord } from '../components/LandlordProvider';
import { StateBadge } from '../components/DashboardUI';
import { LocationStep, PropertyStep, TermsStep } from './PropertySteps';
import { CostsStep } from './CostsStep';
import { MediaStep } from './MediaStep';
import { ReviewStep } from './ReviewStep';
import { DraftPreview } from './DraftPreview';
import {
  createDraft,
  validateStep,
  STEPS,
  type ListingDraft,
  type LocalPhoto,
  type LocalVideo,
} from './model';
import { useSession } from '@/lib/auth-session';
import type { OwnerListing } from '@dwell/types';
import {
  ownerRequest,
  saveListing,
  persistMedia,
  uploadMedia,
  waitForMedia,
} from '../data/listings.client';
import { UploadScheduler } from '../upload-scheduler';
import { managedListing } from '../data/listing-mapping';
import type { ManagedRentalPreview } from '../types';
const subscribe = () => () => {};
function storedDraft(key: string, base: ListingDraft) {
  try {
    const raw = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (!raw?.draft) return base;
    const d = { ...base };
    for (const key of Object.keys(base) as (keyof ListingDraft)[]) {
      const value = raw.draft[key];
      if (typeof base[key] === 'string' && typeof value === 'string')
        Object.assign(d, { [key]: value });
      if (typeof base[key] === 'boolean' && typeof value === 'boolean')
        Object.assign(d, { [key]: value });
    }
    for (const key of ['equipment', 'amenities'] as const)
      if (
        Array.isArray(raw.draft[key]) &&
        raw.draft[key].every((v: unknown) => typeof v === 'string')
      )
        d[key] = raw.draft[key];
    if (
      Array.isArray(raw.draft.fees) &&
      raw.draft.fees.length <= 30 &&
      raw.draft.fees.every(
        (v: Record<string, unknown>) =>
          v &&
          ['id', 'name', 'amount', 'unit'].every((k) => typeof v[k] === 'string') &&
          ['FIXED', 'USAGE', 'NEGOTIATED', 'UNKNOWN'].includes(String(v.mode)),
      )
    )
      d.fees = raw.draft.fees;
    return d;
  } catch {
    return base;
  }
}
export function ListingWizard() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const params = useSearchParams();
  const { listings } = useLandlord();
  const edit = params.get('edit');
  const { session } = useSession();
  const [detail, setDetail] = useState<OwnerListing | null>(null);
  const [detailError, setDetailError] = useState('');
  useEffect(() => {
    if (!edit) return;
    let active = true;
    ownerRequest<OwnerListing>(`/${edit}`)
      .then((r) => {
        if (active) {
          setDetail(r.data!);
          setDetailError('');
        }
      })
      .catch((error) => {
        if (active)
          setDetailError(error instanceof Error ? error.message : 'Không tải được bản nháp.');
      });
    return () => {
      active = false;
    };
  }, [edit]);
  const entry =
    edit && detail?.id === edit ? managedListing(detail) : listings.find((l) => l.id === edit);
  if (!ready || (edit && detail?.id !== edit && !detailError))
    return <p className="page-container py-12 text-muted">Đang mở bản nháp…</p>;
  if (edit && !entry)
    return (
      <main id="noi-dung" className="page-container py-12">
        <h1 className="section-title">{detailError || 'Không tìm thấy tin đăng'}</h1>
        <Link href="/landlord/listings" className="button-outline mt-6">
          Về Tin đăng
        </Link>
      </main>
    );
  return (
    <WizardEditor
      key={`${session?.id || 'guest'}:${edit || 'new'}`}
      room={entry?.room}
      initialDraft={entry?.draft}
      initialServer={entry?.server}
    />
  );
}
function WizardEditor({
  room,
  initialDraft,
  initialServer,
}: {
  room?: ManagedRentalPreview;
  initialDraft?: ListingDraft;
  initialServer?: OwnerListing;
}) {
  const { setListings, trackMediaUrl, refreshListings } = useLandlord();
  const params = useSearchParams();
  const requested = Number(params.get('step') || 1);
  const step = Number.isInteger(requested) && requested >= 1 && requested <= 7 ? requested : 1;
  const router = useRouter();
  const { session } = useSession();
  const key = `dwell:landlord:draft:${session?.id || 'guest'}:${room?.id || 'new'}`;
  const [draft, setDraft] = useState(
    () =>
      initialDraft ||
      storedDraft(
        key,
        initialDraft || {
          ...createDraft(room),
          contactName: session?.name || '',
          phone: session?.phone || '',
          email: session?.email || '',
        },
      ),
  );
  const savedAsset = (slot: string) => {
    const ref = initialServer?.media.find((m) => m.slot === slot);
    return initialServer?.assets.find((a) => a.id === ref?.assetId);
  };
  const [photos, setPhotos] = useState<(LocalPhoto | null)[]>(() => {
    if (initialServer)
      return Array.from({ length: 5 }, (_, i) => {
        const a = savedAsset(`photo-${i}`);
        return a
          ? {
              assetId: a.id,
              src: a.url || '/images/listing-placeholder.svg',
              name: a.name,
              fingerprint: a.fingerprint || a.id,
              width: a.width || 0,
              height: a.height || 0,
              size: a.size,
            }
          : null;
      });
    const availablePhotos =
      room?.gallery.filter((p) => p.src !== '/images/listing-placeholder.svg') || [];
    const living = availablePhotos.filter((p) => p.category === 'LIVING');
    const slots = [
      living[0],
      living[1],
      availablePhotos.find((p) => p.category === 'BATHROOM'),
      availablePhotos.find((p) => p.category === 'KITCHEN'),
      availablePhotos.find((p) => p.category === 'ENTRANCE'),
    ];
    return slots.map((p) =>
      p
        ? {
            src: p.src,
            name: p.alt,
            fingerprint: `existing:${p.src}`,
            width: 0,
            height: 0,
            size: 0,
          }
        : null,
    );
  });
  const [extras, setExtras] = useState<LocalPhoto[]>(() =>
    (initialServer?.media.filter((m) => m.slot.startsWith('extra-')) || []).flatMap((m) => {
      const a = savedAsset(m.slot);
      return a
        ? [
            {
              assetId: a.id,
              src: a.url || '/images/listing-placeholder.svg',
              name: a.name,
              fingerprint: a.fingerprint || a.id,
              width: a.width || 0,
              height: a.height || 0,
              size: a.size,
            },
          ]
        : [];
    }),
  );
  const [video, setVideo] = useState<LocalVideo | null>(() => {
    const a = savedAsset('video');
    return a
      ? {
          assetId: a.id,
          src: a.url || '/images/listing-placeholder.svg',
          name: a.name,
          seconds: a.seconds || 0,
          width: a.width || 0,
          height: a.height || 0,
          size: a.size,
        }
      : null;
  });
  const uploader = useMemo(() => new UploadScheduler(uploadMedia), []);
  const mediaStatus = useSyncExternalStore(uploader.subscribe, uploader.getSnapshot, () => '');
  const waitController = useRef<AbortController | null>(null);
  useEffect(() => () => waitController.current?.abort(), []);
  useEffect(() => {
    for (const item of [...photos, ...extras, video]) {
      if (item?.file && !item.assetId) void uploader.prepare(item.file).catch(() => undefined);
    }
  }, [photos, extras, video, uploader]);
  const [cover, setCover] = useState(initialServer?.cover || 0);
  const savedId = useRef<string | null>(initialServer?.id || null);
  const savedVersion = useRef(initialServer?.version || 0);
  const saveInFlight = useRef<Promise<OwnerListing | null> | null>(null);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveStatus, setSaveStatus] = useState(
    initialServer ? 'Đã lưu bản nháp vào tài khoản' : 'Chưa lưu bản nháp vào tài khoản',
  );
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    const pendingIds =
      initialServer?.assets
        .filter((asset) => ['PENDING', 'PROCESSING'].includes(asset.status))
        .map((asset) => asset.id) || [];
    if (!pendingIds.length) return;
    const controller = new AbortController();
    void waitForMedia(pendingIds, controller.signal)
      .then((assets) => {
        if (controller.signal.aborted) return;
        const byId = new Map(assets.map((asset) => [asset.id, asset]));
        const refreshPhoto = (photo: LocalPhoto | null) => {
          const asset = photo?.assetId ? byId.get(photo.assetId) : undefined;
          return photo && asset?.url
            ? { ...photo, src: asset.url, width: asset.width || 0, height: asset.height || 0 }
            : photo;
        };
        setPhotos((old) => old.map(refreshPhoto));
        setExtras((old) => old.map((photo) => refreshPhoto(photo)!));
        setVideo((old) => {
          const asset = old?.assetId ? byId.get(old.assetId) : undefined;
          return old && asset?.url
            ? {
                ...old,
                src: asset.url,
                seconds: asset.seconds || 0,
                width: asset.width || 0,
                height: asset.height || 0,
              }
            : old;
        });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setFeedback(error instanceof Error ? error.message : 'Không đọc được trạng thái media.');
      });
    return () => controller.abort();
  }, [initialServer]);
  const [submitted, setSubmitted] = useState(false);
  const [preview, setPreview] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const stepNav = useRef<HTMLElement>(null);
  useEffect(() => {
    stepNav.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }, [step]);
  const dirty = useRef(false);

  function update<K extends keyof ListingDraft>(field: K, value: ListingDraft[K]) {
    dirty.current = true;
    setDraft((old) => {
      const next = { ...old, [field]: value };
      if (field === 'rent' && next.depositBasis !== 'Số tiền cụ thể')
        next.deposit = String(Number(value) * (next.depositBasis === '2 tháng tiền thuê' ? 2 : 1));
      return next;
    });
    setErrors((old) => {
      const next = { ...old };
      delete next[field];
      if (field === 'fees') draft.fees.forEach((f) => delete next[f.id]);
      return next;
    });
    setFeedback('');
  }
  function save(updateUrl = true): Promise<OwnerListing | null> {
    if (saveInFlight.current) return saveInFlight.current;
    setPending(true);
    const operation = (async () => {
      try {
        setSaveStatus('Đang lưu bản nháp và media…');
        const media = await persistMedia(photos, extras, video, (file) => uploader.prepare(file));
        const result = await saveListing(savedId.current, {
          version: savedVersion.current,
          draft,
          media,
          cover,
        });
        savedId.current = result.id;
        savedVersion.current = result.version;
        setListings((old) => [managedListing(result), ...old.filter((l) => l.id !== result.id)]);
        refreshListings();
        sessionStorage.removeItem(key);
        setSaveStatus('Đã lưu bản nháp vào tài khoản');
        dirty.current = false;
        if (updateUrl && !params.get('edit')) {
          const url = new URL(window.location.href);
          url.searchParams.set('edit', result.id);
          window.history.replaceState(null, '', url.pathname + url.search);
        }
        return result;
      } catch (cause) {
        setFeedback(cause instanceof Error ? cause.message : 'Không lưu được bản nháp.');
        setSaveStatus('Chưa lưu được thay đổi.');
        return null;
      } finally {
        setPending(false);
        saveInFlight.current = null;
      }
    })();
    saveInFlight.current = operation;
    return operation;
  }
  useEffect(() => {
    if (!dirty.current) return;
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(key, JSON.stringify({ draft, at: new Date().toISOString() }));
        setSaveStatus('Đã tự lưu trên tab này · chưa gồm tệp ảnh/video');
      } catch {
        setSaveStatus('Không thể tự lưu. Vui lòng giữ trang mở.');
      }
    }, 30000);
    return () => clearTimeout(timer);
  }, [draft, key]);
  useEffect(() => {
    function beforeLeave(e: BeforeUnloadEvent) {
      if (dirty.current) {
        e.preventDefault();
      }
    }
    window.addEventListener('beforeunload', beforeLeave);
    return () => window.removeEventListener('beforeunload', beforeLeave);
  }, []);
  function go(value: number) {
    const url = new URL(window.location.href);
    url.searchParams.set('step', String(value));
    window.history.replaceState(null, '', url.pathname + url.search);
    setErrors({});
    setFeedback('');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function validate(current: number) {
    const next = validateStep(current, draft, photos, video);
    setErrors(next);
    if (Object.keys(next).length) {
      setFeedback(`Có ${Object.keys(next).length} mục cần kiểm tra ở bước ${current}.`);
      setTimeout(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[role="alert"]')
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 0);
      return false;
    }
    return true;
  }
  async function submitPreview() {
    for (let current = 1; current <= 6; current++) {
      const next = validateStep(current, draft, photos, video);
      if (Object.keys(next).length) {
        go(current);
        setErrors(next);
        return;
      }
    }
    const saved = await save(false);
    if (!saved) return;
    setPending(true);
    try {
      setSaveStatus('Bản nháp đã lưu · đang chờ ảnh/video xử lý trước khi gửi duyệt…');
      waitController.current?.abort();
      waitController.current = new AbortController();
      await waitForMedia(
        saved.media.map((ref) => ref.assetId),
        waitController.current.signal,
      );
      const result = await ownerRequest<OwnerListing>(`/${saved.id}/submit`, 'POST', {
        version: saved.version,
      });
      savedVersion.current = result.data!.version;
      setListings((old) => [managedListing(result.data!), ...old.filter((l) => l.id !== saved.id)]);
      setSubmitted(true);
      go(7);
    } catch (cause) {
      setFeedback(cause instanceof Error ? cause.message : 'Không gửi được tin.');
    } finally {
      setPending(false);
    }
  }
  const props = { draft, update, errors };
  const titles = [...STEPS];
  titles[5] = 'Liên hệ và xem lại tin đăng';
  const descriptions = [
    'Chọn đúng loại hình để người thuê tìm thấy tin của bạn. Địa chỉ chi tiết không hiển thị công khai.',
    'Cung cấp diện tích, không gian và tiện ích để người thuê hiểu rõ căn nhà trước khi liên hệ.',
    'Chọn ảnh và video thực tế để người thuê có cái nhìn rõ ràng về căn nhà.',
    'Mỗi khoản cần số tiền và cách tính riêng. Khoản chưa có, chọn Chưa cung cấp thay vì nhập 0.',
    'Thiết lập thời gian nhận phòng, thời hạn thuê và quy định sinh hoạt.',
    'Đây là những gì người thuê sẽ thấy nếu tin được duyệt. Kiểm tra và sửa từng phần trước khi gửi.',
    'Kiểm tra lần cuối. Tin sẽ được gửi tới hệ thống kiểm duyệt.',
  ];
  return (
    <div className="bg-white">
      <header className="border-b border-navy bg-navy text-white">
        <div className="page-container flex min-h-16 flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-4">
            <Link href="/landlord">
              <Image
                src="/brand/logo-reverse.png"
                alt="DWELL — Tổng quan chủ nhà"
                width={80}
                height={36}
                className="h-8 w-auto"
              />
            </Link>
            <span className="border-l border-white/25 pl-4 text-sm text-white/80">
              Đăng tin cho thuê
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                void save();
              }}
              className="min-h-11 rounded-lg border border-white/30 px-3 text-sm"
            >
              Lưu nháp
            </button>
            <Link
              href="/landlord/listings"
              aria-disabled={pending}
              onClick={async (event) => {
                event.preventDefault();
                if (pending) return;
                const result = await save(false);
                if (result) router.push('/landlord/listings');
              }}
              className="text-link text-sm text-white/80"
            >
              <X size={16} />
              Thoát
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1352px] lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-border p-4 lg:border-r lg:border-b-0 lg:p-6">
          <p className="text-caption uppercase tracking-wide text-muted">Tiến độ đăng tin</p>
          <p className="mt-1 text-xl font-semibold text-navy">
            {submitted ? 'Hoàn tất' : `${step} trên 7 bước`}
          </p>
          <nav
            ref={stepNav}
            aria-label="Các bước đăng tin"
            className="mt-4 flex gap-2 overflow-x-auto pb-2 lg:flex-col"
          >
            {STEPS.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-current={step === i + 1 ? 'step' : undefined}
                disabled={submitted || pending}
                onClick={() => go(i + 1)}
                className={`flex min-h-12 shrink-0 items-start gap-3 rounded-lg px-2 py-3 text-left text-sm ${step === i + 1 ? 'bg-info-soft font-semibold text-navy' : 'text-muted hover:bg-surface'}`}
              >
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-caption ${step === i + 1 ? 'border-navy bg-navy text-white' : 'border-border'}`}
                >
                  {submitted ||
                  (i + 1 < step &&
                    Object.keys(validateStep(i + 1, draft, photos, video)).length === 0) ? (
                    <Check size={13} />
                  ) : (
                    i + 1
                  )}
                </span>
                <span className="hidden lg:block">{label}</span>
                <span className="lg:hidden">{i + 1 === step ? label : ''}</span>
              </button>
            ))}
          </nav>
          <p className="mt-5 hidden rounded-lg bg-surface p-3 text-caption text-muted lg:block">
            Bạn có thể quay lại bất kỳ bước nào. Bấm Lưu nháp để lưu thông tin và media vào tài
            khoản.
          </p>
        </aside>
        <div className="grid min-w-0 xl:grid-cols-[minmax(0,1fr)_280px]">
          <main id="noi-dung" className="min-w-0 p-4 pb-8 sm:p-8">
            <h1 className="section-title">
              {submitted ? 'Đã gửi tin để duyệt' : titles[step - 1]}
            </h1>
            <p className="mt-2 text-body text-muted">
              {submitted
                ? 'Tin đã được gửi đến hệ thống kiểm duyệt. Tin chưa được công khai.'
                : descriptions[step - 1]}
            </p>
            {submitted ? (
              <div className="mt-7 space-y-5">
                <div className="rounded-xl border border-border p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-medium text-navy">Trạng thái hiện tại</h2>
                    <StateBadge state="pending" />
                  </div>
                  <p className="mt-4 text-sm text-muted">
                    Tin đang chờ kiểm duyệt. Chưa trừ lượt đăng tin.
                  </p>
                </div>
                <section className="rounded-xl border border-border p-5">
                  <h2 className="font-semibold text-navy">Tiến trình xử lý</h2>
                  <ol className="mt-4 space-y-4 text-sm">
                    <li className="flex gap-3">
                      <Check size={17} className="text-success" />
                      Đã tiếp nhận tin đăng
                    </li>
                    <li className="flex gap-3 text-muted">
                      <Info size={17} />
                      Kiểm tra nội dung, ảnh và video
                    </li>
                    <li className="flex gap-3 text-muted">
                      <Eye size={17} />
                      Hiển thị công khai · Chưa bắt đầu
                    </li>
                  </ol>
                </section>
                <div className="flex flex-wrap gap-3">
                  <Link href="/landlord/listings?status=pending" className="button-solid">
                    Xem tin đăng của tôi
                    <ArrowRight size={16} />
                  </Link>
                  <button
                    type="button"
                    className="button-outline"
                    onClick={() => {
                      setSubmitted(false);
                      go(6);
                    }}
                  >
                    Chỉnh sửa tin
                  </button>
                  <Link
                    href="/landlord/listings/new"
                    onClick={() => {
                      refreshListings();
                      sessionStorage.removeItem(key);
                      savedId.current = null;
                      savedVersion.current = 0;
                      setDraft(createDraft());
                      setPhotos([null, null, null, null, null]);
                      setVideo(null);
                      setExtras([]);
                      setSubmitted(false);
                      setErrors({});
                      router.replace('/landlord/listings/new');
                    }}
                    className="text-link text-sm text-navy"
                  >
                    Đăng tin khác
                  </Link>
                </div>
              </div>
            ) : (
              <form
                inert={pending}
                ref={formRef}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (step === 7) submitPreview();
                  else if (validate(step)) go(step + 1);
                }}
                noValidate
                className="mt-7 space-y-7"
              >
                {feedback && (
                  <Alert tone="warning" className="mt-3">
                    {feedback}
                  </Alert>
                )}
                {step === 1 && <LocationStep {...props} />}
                {step === 2 && <PropertyStep {...props} />}
                {step === 3 && (
                  <MediaStep
                    {...props}
                    photos={photos}
                    setPhotos={(value) => {
                      dirty.current = true;
                      setPhotos(value);
                    }}
                    extras={extras}
                    setExtras={(value) => {
                      dirty.current = true;
                      setExtras(value);
                    }}
                    video={video}
                    setVideo={(value) => {
                      dirty.current = true;
                      setVideo(value);
                    }}
                    cover={cover}
                    setCover={(value) => {
                      dirty.current = true;
                      setCover(value);
                    }}
                    trackUrl={trackMediaUrl}
                  />
                )}
                {step === 4 && <CostsStep {...props} />}
                {step === 5 && <TermsStep {...props} />}
                {step === 6 && <ReviewStep {...props} photos={photos} onEdit={go} />}
                {step === 7 && (
                  <section className="space-y-4 rounded-xl border border-border p-5">
                    <StateBadge state="draft" />
                    <h2 className="text-lg font-semibold text-navy">
                      {draft.title || 'Tin chưa có tiêu đề'}
                    </h2>
                    <p className="text-sm text-muted">
                      Bấm nút bên dưới để lưu tin và gửi phiên bản hiện tại cho quản trị viên kiểm
                      duyệt. Chưa trừ lượt đăng và chưa hiển thị công khai.
                    </p>
                    <button
                      type="button"
                      onClick={() => go(6)}
                      className="text-link text-sm font-medium text-navy"
                    >
                      ← Quay lại xem thông tin
                    </button>
                  </section>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  <button
                    type="button"
                    className="button-outline"
                    onClick={() => (step > 1 ? go(step - 1) : save())}
                  >
                    {step > 1 ? (
                      <>
                        <ArrowLeft size={16} />
                        Quay lại
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        Lưu nháp
                      </>
                    )}
                  </button>
                  <button type="submit" className="button-solid">
                    {step === 7
                      ? 'Gửi tin để duyệt'
                      : step === 6
                        ? 'Tiếp tục: Gửi tin để duyệt'
                        : `Tiếp tục: ${STEPS[step]}`}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            )}
          </main>
          <aside className="hidden border-l border-border bg-surface/40 p-5 xl:block">
            <div className="sticky top-5">
              <DraftPreview
                draft={draft}
                photo={photos[cover]}
                step={step}
                photoCount={photos.filter(Boolean).length}
                hasVideo={Boolean(video)}
              />
              <Link href="/landlord/guide" className="text-link mt-4 text-sm font-medium text-navy">
                Xem hướng dẫn đăng tin ↗
              </Link>
            </div>
          </aside>
        </div>
      </div>
      <footer className="border-t border-border bg-white">
        <div className="page-container flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                void save();
              }}
              className="text-link text-sm font-medium text-navy"
            >
              <Save size={16} />
              Lưu nháp
            </button>
            <p role="status" className="mt-1 text-caption text-muted">
              {saveStatus}
              {mediaStatus && <span className="block mt-1">{mediaStatus}</span>}
            </p>
            <p className="mt-1 text-caption text-muted">
              Văn bản tự lưu trên tab sau 30 giây. Bấm Lưu nháp để giữ ảnh/video cùng tin trên tài
              khoản.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPreview(true)}
            className="text-link text-sm font-medium text-navy"
          >
            <Eye size={16} />
            Xem trước như người thuê
          </button>
        </div>
      </footer>
      <DialogSurface
        open={preview}
        onClose={() => setPreview(false)}
        labelledBy="draft-preview-title"
      >
        <div className="p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="draft-preview-title" className="text-lg font-semibold text-navy">
              Xem trước tin đăng
            </h2>
            <button
              type="button"
              onClick={() => setPreview(false)}
              className="icon-button"
              aria-label="Đóng xem trước"
            >
              <X size={20} />
            </button>
          </div>
          <DraftPreview draft={draft} photo={photos[cover]} />
        </div>
      </DialogSurface>
    </div>
  );
}
