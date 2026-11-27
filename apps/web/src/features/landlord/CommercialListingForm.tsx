'use client';
import { formatDraftPrice } from '@/lib/format';

import { isValidRentalPrice, normalizeListingFees } from '@dwell/types';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import type {
  DraftFee,
  FeeMode,
  ListingAsset,
  ListingDraft,
  ListingMediaRef,
  OwnerListing,
  PreparedSubmission,
} from '@dwell/types';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  CircleAlert,
  Eye,
  FileText,
  Home,
  ImagePlus,
  Images,
  Info,
  LockKeyhole,
  MapPin,
  Maximize2,
  Phone,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  UserCheck,
  X,
} from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { FieldError } from '@/components/ui/FieldError';
import { useSession } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatMoney, formatRentalCost } from '@/lib/format';
import { applyInputFormat, formatMoneyInput } from '@/lib/input-format';
import { fullPublicLocationLabel } from '@/lib/location-label';
import { useLandlord } from './components/LandlordProvider';
import {
  ownerRequest,
  putSubmissionFile,
  saveListing,
  uploadBackgroundMedia,
  waitForMedia,
} from './data/listings.client';
import { BackgroundUploads } from './background-uploads';
import {
  localDraftKey,
  readLocalListingDraft,
  removeNamedLocalDraft,
  saveNamedLocalDraft,
} from './local-listing-draft';
import { SubmissionUploader, type SubmissionProgress } from './submission-uploader';
import { mediaFingerprint } from './media-fingerprint';
import { createLocalVideo, videoMime } from './video-validation';
import { createDraft, fixedPreview, type LocalPhoto, type LocalVideo } from './wizard/model';
import { LocationFields } from './wizard/LocationFields';
import { LocalVideoPreview } from './wizard/LocalVideoPreview';
import { SubmissionProgressView } from './wizard/SubmissionProgressView';
import { SubmissionResult } from './wizard/SubmissionResult';
import { Field } from './wizard/Fields';
import styles from './wizard/StepOne.module.css';
import propStyles from './wizard/PropertyStep.module.css';
import sidebarStyles from './wizard/PropertySidebar.module.css';
import formStyles from './CommercialListingForm.module.css';

const LocationFieldsMemo = memo(
  LocationFields,
  (prev, next) =>
    prev.draft.province === next.draft.province &&
    prev.draft.district === next.draft.district &&
    prev.draft.ward === next.draft.ward &&
    prev.draft.address === next.draft.address &&
    prev.draft.latitude === next.draft.latitude &&
    prev.draft.longitude === next.draft.longitude &&
    prev.draft.locationConfirmed === next.draft.locationConfirmed &&
    prev.draft.type === next.draft.type &&
    prev.errors.province === next.errors.province &&
    prev.errors.ward === next.errors.ward &&
    prev.errors.address === next.errors.address &&
    prev.errors.location === next.errors.location,
);

const FEATURES = [
  'Mặt tiền',
  'Lối đi riêng',
  'WC riêng',
  'Chỗ để xe',
  'Điện 3 pha',
  'Camera an ninh',
  'Hệ thống phòng cháy chữa cháy',
  'Wifi/Internet',
];

const COMMERCIAL_DEFAULT_FEES: { id: string; name: string; unit: string; defaultMode: FeeMode }[] =
  [
    { id: 'Điện', name: 'Điện', unit: 'đ/kWh', defaultMode: 'USAGE' },
    { id: 'Nước', name: 'Nước', unit: 'đ/m³', defaultMode: 'USAGE' },
    { id: 'Phí quản lý', name: 'Phí quản lý', unit: 'đ/tháng', defaultMode: 'FIXED' },
    { id: 'Gửi xe', name: 'Gửi xe', unit: 'đ/xe/tháng', defaultMode: 'FIXED' },
  ];

const FEE_MODES: { value: FeeMode; label: string }[] = [
  { value: 'FIXED', label: 'Cố định' },
  { value: 'USAGE', label: 'Theo sử dụng' },
  { value: 'NEGOTIATED', label: 'Thỏa thuận' },
  { value: 'UNKNOWN', label: 'Chưa cung cấp' },
];

const RESIDENTIAL_FIELDS = [
  'loft',
  'loftArea',
  'bathroom',
  'kitchen',
  'balcony',
  'window',
  'furnishing',
  'curfew',
  'closeTime',
  'openTime',
  'pets',
  'petsNote',
  'cooking',
  'contractMonths',
  'renewal',
  'noticeDays',
  'maxTenants',
  'visitors',
  'smoking',
  'noise',
  'quietStart',
  'quietEnd',
] as const;

function normalizeCommercialFees(existing: DraftFee[] = []): DraftFee[] {
  const used = new Set<string>();
  const baseRows: DraftFee[] = COMMERCIAL_DEFAULT_FEES.map(({ id, name, unit }) => {
    const match = existing.find(
      (f) => f.id === id || f.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (match) used.add(match.id || match.name);
    return {
      id,
      name,
      amount: match?.amount ?? '',
      unit: match?.unit || unit,
      mode: match?.mode || 'UNKNOWN',
    };
  });
  const extras = existing.filter((f) => !used.has(f.id || f.name) && f.name.trim());
  return [...baseRows, ...extras];
}

function buildInitialCommercialDraft(
  initial: OwnerListing | undefined,
  session: { name?: string; phone?: string; email?: string } | null,
): ListingDraft {
  if (initial) {
    return {
      ...initial.draft,
      type: 'Mặt bằng',
      fees: normalizeCommercialFees(initial.draft.fees),
    };
  }
  const value = createDraft();
  for (const key of RESIDENTIAL_FIELDS) value[key] = '';
  return {
    ...value,
    type: 'Mặt bằng',
    poster: 'Chủ nhà',
    deposit: '',
    depositBasis: 'Thỏa thuận',
    depositPolicy: '',
    minLease: '',
    availability: 'now',
    availableDate: '',
    fees: normalizeCommercialFees([]),
    equipment: [],
    amenities: [],
    contactName: session?.name || '',
    phone: session?.phone || '',
    email: session?.email || '',
  };
}

async function readCommercialPhoto(file: File): Promise<LocalPhoto> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB/ảnh.');
  if (file.size > 10 * 1024 * 1024)
    throw new Error('Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB/ảnh.');
  const src = URL.createObjectURL(file);
  try {
    const img = new window.Image();
    img.decoding = 'async';
    const dimensions = new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Không đọc được ảnh. Chọn lại tệp JPG, PNG hoặc WebP.'));
      img.src = src;
    });
    const [, fingerprint] = await Promise.all([dimensions, mediaFingerprint(file)]);
    return {
      file,
      fingerprint,
      src,
      name: file.name,
      width: img.width,
      height: img.height,
      size: file.size,
    };
  } catch (error) {
    URL.revokeObjectURL(src);
    throw error;
  }
}

function MoneyInput({
  id,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  value,
  onChange,
  disabled = false,
  error = false,
  placeholder,
  className = '',
  suffix,
  allowText = false,
}: {
  id?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  value: string;
  onChange: (digits: string) => void;
  disabled?: boolean;
  error?: boolean;
  placeholder?: string;
  className?: string;
  suffix?: string;
  allowText?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState('');
  const composing = useRef(false);

  function commit(element: HTMLInputElement, inputType?: string) {
    if (allowText && /\p{L}/u.test(element.value)) {
      setInput(element.value);
      onChange(element.value);
      return;
    }
    const digits = element.value.replace(/[.\s]/g, '').replace(/\D/g, '');
    const formatted = applyInputFormat(
      element,
      (raw) => formatMoneyInput(raw.replace(/[.\s]/g, '').replace(/\D/g, '')),
      inputType,
    );
    setInput(formatted);
    onChange(digits);
  }

  const isInvalid = Boolean(ariaInvalid ?? error);

  return (
    <div className={`relative flex items-center ${disabled ? 'opacity-60' : ''}`}>
      <input
        id={id}
        aria-label={ariaLabel}
        aria-invalid={isInvalid}
        type="text"
        inputMode={allowText ? 'text' : 'numeric'}
        disabled={disabled}
        placeholder={placeholder || (disabled ? 'Chưa cung cấp' : '0')}
        className={`input-field tabular-nums ${suffix ? (suffix.length > 2 ? '!pr-20' : '!pr-10') : ''} ${className}`}
        value={
          disabled
            ? ''
            : editing
              ? input
              : allowText && /\p{L}/u.test(value)
                ? value
                : formatMoneyInput(value)
        }
        onFocus={() => {
          setInput(allowText && /\p{L}/u.test(value) ? value : formatMoneyInput(value));
          setEditing(true);
        }}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={(event) => {
          composing.current = false;
          commit(event.currentTarget);
        }}
        onChange={(event) => {
          if (composing.current || (event.nativeEvent as InputEvent).isComposing) {
            setInput(event.currentTarget.value);
          } else {
            commit(event.currentTarget, (event.nativeEvent as InputEvent).inputType);
          }
        }}
        onBlur={(event) => {
          composing.current = false;
          commit(event.currentTarget);
          setEditing(false);
        }}
      />
      {suffix && !(allowText && /\p{L}/u.test(value)) && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 text-xs font-medium text-muted select-none"
        >
          {suffix}
        </span>
      )}
    </div>
  );
}

export function CommercialListingForm({
  initial,
  localId,
}: {
  initial?: OwnerListing;
  localId?: string;
}) {
  const { session } = useSession();
  const { notify } = useToast();
  const { refreshListings } = useLandlord();
  const router = useRouter();
  const ownerId = session?.id || 'guest';
  const draftId = useRef(localId || crypto.randomUUID());
  const previewDialogId = useId();
  const leaveDialogId = useId();
  const expandedDialogId = useId();
  const isEditing = Boolean(initial);

  const [localSnapshot] = useState(() => {
    const base = buildInitialCommercialDraft(initial, session);
    try {
      if (localId) {
        const restored = readLocalListingDraft(localStorage, localDraftKey(ownerId, localId), base);
        return {
          ...restored,
          draft: {
            ...restored.draft,
            type: 'Mặt bằng',
            fees: normalizeCommercialFees(restored.draft.fees),
          },
        };
      }
    } catch {
      // Ignore storage read errors
    }
    return {
      draft: base,
      cover: initial?.cover || 0,
      serverId: initial?.id || null,
      serverVersion: initial?.version || 0,
      hasLocalFiles: false,
      restored: false,
      media: undefined as ListingMediaRef[] | undefined,
      savedAt: undefined as string | undefined,
    };
  });

  const [draft, setDraft] = useState<ListingDraft>(() => localSnapshot.draft);
  const localMedia = useMemo<ListingMediaRef[]>(
    () => localSnapshot.media || [],
    [localSnapshot.media],
  );
  const hasLocalMedia = localSnapshot.restored && Array.isArray(localSnapshot.media);

  const resolveSavedAsset = useCallback(
    (slot: string): ListingAsset | undefined => {
      const ref = initial?.media.find((m) => m.slot === slot);
      const asset = initial?.assets.find((a) => a.id === ref?.assetId);
      const local = localMedia.find((item) => item.slot === slot);
      if (asset && asset.status !== 'REJECTED' && (!hasLocalMedia || local?.assetId === asset.id))
        return asset;
      return local
        ? {
            id: local.assetId,
            kind: slot === 'video' ? 'VIDEO' : 'IMAGE',
            status: 'PENDING',
            name: slot === 'video' ? 'Video mặt bằng' : 'Ảnh mặt bằng',
            fingerprint: null,
            url: null,
            width: null,
            height: null,
            seconds: null,
            size: 0,
          }
        : undefined;
    },
    [hasLocalMedia, initial, localMedia],
  );

  const [photos, setPhotos] = useState<LocalPhoto[]>(() => {
    const sourceRefs = (hasLocalMedia ? localMedia : initial?.media || [])
      .filter((ref) => ref.slot !== 'video')
      .sort((a, b) => a.slot.localeCompare(b.slot));
    return sourceRefs.flatMap((ref) => {
      const asset = resolveSavedAsset(ref.slot);
      return asset
        ? [
            {
              assetId: asset.id,
              src: asset.url || '/images/listing-placeholder.svg',
              name: asset.name,
              fingerprint: asset.fingerprint || asset.id,
              width: asset.width || 0,
              height: asset.height || 0,
              size: asset.size,
            },
          ]
        : [];
    });
  });

  const [video, setVideo] = useState<LocalVideo | null>(() => {
    const asset = resolveSavedAsset('video');
    return asset
      ? {
          assetId: asset.id,
          src: asset.url || '/images/listing-placeholder.svg',
          name: asset.name,
          seconds: asset.seconds || 0,
          width: asset.width || 0,
          height: asset.height || 0,
          size: asset.size,
        }
      : null;
  });

  const [cover, setCover] = useState(() => {
    if (localSnapshot.restored) return localSnapshot.cover;
    const refs = (initial?.media || [])
      .filter((ref) => ref.slot !== 'video')
      .sort((a, b) => a.slot.localeCompare(b.slot));
    return Math.max(
      0,
      refs.findIndex((ref) => ref.slot === `photo-${initial?.cover || 0}`),
    );
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [submissionProgress, setSubmissionProgress] = useState<SubmissionProgress | null>(null);
  const [sent, setSent] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(localSnapshot.restored);
  const [savedAt, setSavedAt] = useState<string | null>(localSnapshot.savedAt || null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [expandedPhoto, setExpandedPhoto] = useState<{ src: string; name: string } | null>(null);
  const [leaveTarget, setLeaveTarget] = useState<string | null>(null);
  const allowLeave = useRef(false);

  const saved = useRef({
    id: initial?.id || localSnapshot.serverId || null,
    version: initial?.version || localSnapshot.serverVersion || 0,
  });
  const inFlight = useRef(false);
  const urls = useRef<string[]>([]);
  const controller = useRef<AbortController | null>(null);

  const trackUrl = useCallback((url: string) => {
    urls.current.push(url);
  }, []);

  useEffect(
    () => () => {
      controller.current?.abort();
      urls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  // Background upload pool (same architecture as residential ListingWizard)
  const backgroundUploads = useMemo(() => new BackgroundUploads(uploadBackgroundMedia), []);
  useEffect(
    () =>
      backgroundUploads.subscribe(() => {
        const uploadedEntries = backgroundUploads
          .getSnapshot()
          .filter((entry) => entry.status === 'uploaded' && entry.assetId);
        if (!uploadedEntries.length) return;
        const ids = new Map(uploadedEntries.map((entry) => [entry.file, entry.assetId!]));
        const attach = <T extends LocalPhoto | LocalVideo>(item: T | null): T | null => {
          const assetId = item?.file ? ids.get(item.file) : undefined;
          return item && assetId && item.assetId !== assetId ? { ...item, assetId } : item;
        };
        setPhotos((old) => {
          const next = old.map((item) => attach(item)!);
          return next.some((item, index) => item !== old[index]) ? next : old;
        });
        setVideo((old) => {
          const next = attach(old);
          return next !== old ? next : old;
        });
      }),
    [backgroundUploads],
  );

  const uploadFiles = useMemo(
    () => [...new Set([video, ...photos].flatMap((item) => (item?.file ? [item.file] : [])))],
    [photos, video],
  );

  useEffect(() => {
    backgroundUploads.retain(uploadFiles);
    if (uploadFiles.length > 0 && !sent) {
      backgroundUploads.start(uploadFiles);
    }
  }, [backgroundUploads, uploadFiles, sent]);

  useEffect(() => () => backgroundUploads.cancelAll(), [backgroundUploads]);

  // Hydrate pending/processing media URLs when opening a saved draft or server listing
  useEffect(() => {
    const pendingIds = hasLocalMedia
      ? localMedia.map((ref) => ref.assetId)
      : initial?.assets
          .filter((asset) => ['PENDING', 'PROCESSING'].includes(asset.status))
          .map((asset) => asset.id) || [];
    if (!pendingIds.length) return;
    const mediaWaitController = new AbortController();
    void waitForMedia(pendingIds, mediaWaitController.signal)
      .then((assets) => {
        if (mediaWaitController.signal.aborted) return;
        const byId = new Map(assets.map((asset) => [asset.id, asset]));
        setPhotos((old) =>
          old.map((photo) => {
            const asset = photo.assetId ? byId.get(photo.assetId) : undefined;
            return asset?.url
              ? {
                  ...photo,
                  src: asset.url,
                  name: asset.name,
                  fingerprint: asset.fingerprint || asset.id,
                  size: asset.size,
                  width: asset.width || 0,
                  height: asset.height || 0,
                }
              : photo;
          }),
        );
        setVideo((old) => {
          const asset = old?.assetId ? byId.get(old.assetId) : undefined;
          return old && asset?.url
            ? {
                ...old,
                src: asset.url,
                name: asset.name,
                size: asset.size,
                seconds: asset.seconds || 0,
                width: asset.width || 0,
                height: asset.height || 0,
              }
            : old;
        });
      })
      .catch(() => undefined);
    return () => mediaWaitController.abort();
  }, [hasLocalMedia, initial, localMedia]);

  const hasLocalFiles = [...photos, video].some((item) => Boolean(item?.file));
  const needsLeaveChoice = !sent && (dirty || hasLocalFiles || hasSavedDraft);
  const currentUrl = useRef('');
  useEffect(() => {
    currentUrl.current = window.location.href;
  }, []);

  useEffect(() => {
    function beforeLeave(event: BeforeUnloadEvent) {
      if (!allowLeave.current && (busy || needsLeaveChoice)) event.preventDefault();
    }
    function interceptLink(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = (event.target as Element).closest?.('a[href]');
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === '_blank' ||
        anchor.hasAttribute('download')
      )
        return;
      const url = new URL(anchor.href);
      if (
        url.href === window.location.href ||
        (url.pathname === window.location.pathname && url.search === window.location.search)
      )
        return;
      if (busy || needsLeaveChoice) {
        event.preventDefault();
        event.stopPropagation();
        if (!busy) setLeaveTarget(url.href);
      }
    }
    function interceptBack(event: PopStateEvent) {
      const destination = window.location.href;
      if (!currentUrl.current || destination === currentUrl.current || allowLeave.current) return;
      if (busy || needsLeaveChoice) {
        event.stopImmediatePropagation();
        window.history.pushState(null, '', currentUrl.current);
        if (!busy) setLeaveTarget(destination);
      }
    }
    window.addEventListener('beforeunload', beforeLeave);
    document.addEventListener('click', interceptLink, true);
    window.addEventListener('popstate', interceptBack, true);
    return () => {
      window.removeEventListener('beforeunload', beforeLeave);
      document.removeEventListener('click', interceptLink, true);
      window.removeEventListener('popstate', interceptBack, true);
    };
  }, [busy, needsLeaveChoice]);

  const uploader = useMemo(
    () =>
      new SubmissionUploader({
        hash: mediaFingerprint,
        mime: (file) => videoMime(file) || file.type,
        prepare: async (body, signal) =>
          (await ownerRequest<PreparedSubmission>('/submissions', 'POST', body, signal)).data!,
        put: putSubmissionFile,
        complete: async (id, signal) =>
          (await ownerRequest<OwnerListing>(`/submissions/${id}/complete`, 'POST', {}, signal))
            .data!,
      }),
    [],
  );

  function update<K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) {
    setDraft((previous) => {
      const next = { ...previous, [key]: value };
      if (
        key === 'rent' &&
        (next.depositBasis === '1 tháng tiền thuê' || next.depositBasis === '2 tháng tiền thuê')
      ) {
        next.deposit = !/^\d+$/.test(String(value))
          ? ''
          : String(Number(value) * (next.depositBasis === '2 tháng tiền thuê' ? 2 : 1));
      }
      return next;
    });
    setErrors((previous) => {
      if (!previous[key as string]) return previous;
      const next = { ...previous };
      delete next[key as string];
      return next;
    });
    setDirty(true);
  }

  function updateFee(id: string, patch: Partial<DraftFee>) {
    setDraft((previous) => ({
      ...previous,
      fees: previous.fees.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
    setErrors((previous) => {
      if (!previous.fees) return previous;
      const next = { ...previous };
      delete next.fees;
      return next;
    });
    setDirty(true);
  }

  function checkpoint(listing: OwnerListing) {
    saved.current = { id: listing.id, version: listing.version };
  }

  function validate() {
    const next: Record<string, string> = {};
    for (const key of ['province', 'ward', 'address', 'poster', 'contactName'] as const)
      if (!draft[key].trim()) next[key] = 'Vui lòng nhập thông tin này.';
    if (
      !draft.locationConfirmed ||
      !Number.isFinite(draft.latitude) ||
      !Number.isFinite(draft.longitude)
    )
      next.location = 'Xác nhận ghim vị trí trên bản đồ.';
    if (draft.title.trim().length < 15 || draft.title.length > 100)
      next.title = 'Tiêu đề cần 15–100 ký tự.';
    if (draft.description.trim().length < 50)
      next.description = 'Mô tả ít nhất 50 ký tự về mặt bằng và điều kiện sử dụng.';
    const contact = /(?:\+?84|0)(?:[\s.-]*\d){8,10}|https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
    if (contact.test(draft.title)) next.title = 'Không đưa thông tin liên hệ vào tiêu đề.';
    if (contact.test(draft.description))
      next.description = 'Nhập thông tin liên hệ ở mục Liên hệ bên dưới.';
    if (
      !draft.area.trim() ||
      !Number.isFinite(Number(draft.area)) ||
      Number(draft.area) < 0.1 ||
      Number(draft.area) > 100000
    )
      next.area = 'Diện tích từ 0,1 đến 100.000 m².';
    if (!isValidRentalPrice(draft.rent))
      next.rent = 'Nhập giá thuê hoặc ghi Thương lượng / Liên hệ.';
    if (
      draft.depositBasis !== 'Thỏa thuận' &&
      (!draft.deposit.trim() ||
        !Number.isInteger(Number(draft.deposit)) ||
        Number(draft.deposit) < 0 ||
        Number(draft.deposit) > 100000000000)
    )
      next.deposit = 'Nhập tiền cọc hoặc chọn Thỏa thuận.';
    if (
      draft.minLease &&
      (!Number.isInteger(Number(draft.minLease)) ||
        Number(draft.minLease) < 1 ||
        Number(draft.minLease) > 120)
    )
      next.minLease = 'Thời hạn từ 1 đến 120 tháng.';
    if (draft.availability === 'date' && !draft.availableDate)
      next.availableDate = 'Chọn ngày dự kiến có thể bàn giao mặt bằng.';
    for (const fee of normalizeListingFees(draft.fees)) {
      if (!fee.name.trim()) {
        next.fees = 'Nhập tên cho khoản phí bổ sung hoặc xóa dòng trống.';
      } else if (
        (fee.mode === 'FIXED' || fee.mode === 'USAGE') &&
        (!fee.amount.trim() || !Number.isFinite(Number(fee.amount)) || Number(fee.amount) < 0)
      ) {
        next.fees = `Nhập số tiền hợp lệ cho khoản "${fee.name}" hoặc chuyển sang Thỏa thuận / Chưa cung cấp.`;
      }
    }
    if (!/^(0[35789]\d{8}|\+84[35789]\d{8})$/.test(draft.phone.replace(/[\s.-]/g, '')))
      next.phone = 'Nhập số điện thoại hợp lệ.';
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email))
      next.email = 'Email không hợp lệ.';
    if (photos.length < 3) next.photos = 'Thêm ít nhất 3 ảnh thực tế khác nhau.';
    if (video?.validationError) next.video = video.validationError;
    if (!draft.consent || !draft.mediaConsent)
      next.consent = 'Xác nhận thông tin và quyền sử dụng hình ảnh.';
    setErrors(next);
    if (Object.keys(next).length)
      requestAnimationFrame(() =>
        document
          .querySelector('[aria-invalid="true"], [data-commercial-error]')
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
      );
    return !Object.keys(next).length;
  }

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const selected = [...files];
    if (photos.length + selected.length > 15) {
      notify({ tone: 'error', message: 'Tối đa 15 ảnh mặt bằng.' });
      return;
    }
    try {
      const results = await Promise.all(selected.map(readCommercialPhoto));
      const uniqueNew = results;
      uniqueNew.forEach((item) => trackUrl(item.src));
      if (uniqueNew.length > 0) {
        setPhotos((previous) => [...previous, ...uniqueNew]);
        setErrors((previous) => {
          const next = { ...previous };
          delete next.photos;
          return next;
        });
        setDirty(true);
      }
    } catch (error) {
      notify({
        tone: 'error',
        message:
          error instanceof Error ? error.message : 'Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB/ảnh.',
      });
    }
  }

  function selectVideo(file: File | undefined) {
    if (!file) return;
    try {
      const nextVideo = createLocalVideo(file);
      trackUrl(nextVideo.src);
      setVideo(nextVideo);
      setErrors((previous) => {
        const next = { ...previous };
        delete next.video;
        return next;
      });
      setDirty(true);
    } catch (error) {
      notify({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Video MP4/MOV tối đa 150 MB.',
      });
    }
  }

  function mapPhotoSlot(index: number) {
    return index < 5 ? `photo-${index}` : `extra-${index - 5}`;
  }

  async function saveDraft(): Promise<boolean> {
    if (inFlight.current || saving) return false;
    inFlight.current = true;
    setSaving(true);
    setBusy(true);
    setStatus('Đang lưu bản nháp và đồng bộ ảnh/video…');
    try {
      const staged = await backgroundUploads
        .wait(uploadFiles, new AbortController().signal)
        .catch(() => new Map<File, string>());
      const media: ListingMediaRef[] = photos.flatMap((photo, index) => {
        const assetId = photo.file ? staged.get(photo.file) || photo.assetId : photo.assetId;
        return assetId ? [{ assetId, slot: mapPhotoSlot(index) }] : [];
      });
      const videoAssetId = video?.file ? staged.get(video.file) || video.assetId : video?.assetId;
      if (videoAssetId) media.push({ assetId: videoAssetId, slot: 'video' });

      const safeCover = Math.min(4, Math.max(0, cover));
      const listing = await saveListing(saved.current.id, {
        version: saved.current.version,
        draft,
        cover: safeCover,
        media,
      });
      checkpoint(listing);

      const hasUnsavedFiles = [...photos, video].some(
        (item) =>
          item?.file &&
          !media.some((ref) => ref.assetId === (staged.get(item.file!) || item.assetId)),
      );
      try {
        const at = saveNamedLocalDraft(localStorage, ownerId, draftId.current, {
          draft,
          cover: safeCover,
          step: 1,
          visitedSteps: [1],
          serverId: listing.id,
          serverVersion: listing.version,
          hasLocalFiles: hasUnsavedFiles,
          media,
        });
        setSavedAt(at);
        setHasSavedDraft(true);
      } catch {
        // Local storage quota failure does not fail server draft save
      }

      uploader.reset();
      refreshListings();
      setDirty(false);
      notify({
        tone: 'success',
        message:
          'Đã lưu bản nháp. Ảnh/video đã tải được giữ lại để bạn tiếp tục chỉnh sửa bất cứ lúc nào.',
      });
      return true;
    } catch (error) {
      notify({ tone: 'error', message: getErrorMessage(error) });
      return false;
    } finally {
      inFlight.current = false;
      setSaving(false);
      setBusy(false);
      setStatus('');
    }
  }

  async function finishLeave(keep: boolean) {
    if (!leaveTarget) return;
    if (keep && !(await saveDraft())) return;
    if (!keep) {
      try {
        removeNamedLocalDraft(localStorage, ownerId, draftId.current);
      } catch {
        // ignore
      }
    }
    allowLeave.current = true;
    setDirty(false);
    const target = new URL(leaveTarget, window.location.origin);
    setLeaveTarget(null);
    if (target.origin === window.location.origin)
      router.push(target.pathname + target.search + target.hash);
    else window.location.assign(target.href);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || !validate()) return;
    inFlight.current = true;
    setBusy(true);
    setSubmissionProgress(null);
    setStatus('Đang chuẩn bị tin mặt bằng và hoàn tất tệp tải lên…');
    controller.current = new AbortController();
    try {
      const signal = controller.current.signal;
      const staged = await backgroundUploads.wait(uploadFiles, signal);
      const safeCover = Math.min(4, Math.max(0, cover));
      const items = [
        ...photos.map((photo, index) => ({
          ...photo,
          assetId: photo.file ? staged.get(photo.file) || photo.assetId : photo.assetId,
          slot: mapPhotoSlot(index),
        })),
        ...(video
          ? [
              {
                ...video,
                assetId: video.file ? staged.get(video.file) || video.assetId : video.assetId,
                slot: 'video',
              },
            ]
          : []),
      ];
      const listing = await uploader.run(
        {
          listingId: saved.current.id,
          version: saved.current.version,
          draft,
          cover: safeCover,
          items,
        },
        signal,
        setStatus,
        checkpoint,
        setSubmissionProgress,
      );
      checkpoint(listing);
      try {
        removeNamedLocalDraft(localStorage, ownerId, draftId.current);
      } catch {
        // ignore
      }
      setSent(true);
      setDirty(false);
      refreshListings();
    } catch (error) {
      setErrors((previous) => ({ ...previous, submit: getErrorMessage(error) }));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const savedTime = savedAt
    ? new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(savedAt))
    : '';

  const draftSaveLabel = saving
    ? 'Đang lưu nháp…'
    : savedTime
      ? `Đã lưu lúc ${savedTime}${dirty ? ' · Có thay đổi chưa lưu' : ''}`
      : dirty
        ? 'Có thay đổi chưa lưu'
        : hasSavedDraft
          ? 'Đã lưu trong trình duyệt này'
          : 'Chưa lưu nháp';

  const coverPhoto = photos[Math.min(cover, Math.max(0, photos.length - 1))] || photos[0] || null;
  const knownFixedMonthly = fixedPreview(draft);
  const errorCount = Object.keys(errors).filter((k) => k !== 'submit').length;

  if (sent)
    return (
      <SubmissionResult
        onNew={() => {
          saved.current = { id: null, version: 0 };
          draftId.current = crypto.randomUUID();
          uploader.reset();
          setDraft(buildInitialCommercialDraft(undefined, session));
          setPhotos([]);
          setVideo(null);
          setCover(0);
          setErrors({});
          setSent(false);
          setDirty(false);
          setHasSavedDraft(false);
          setSavedAt(null);
          window.history.replaceState(null, '', '/landlord/listings/new?kind=commercial');
        }}
      />
    );

  const renderPreviewContent = (inModal = false) => (
    <div className={`${sidebarStyles.cards} ${inModal ? formStyles.modalPreview : ''}`}>
      <section>
        {!inModal && (
          <div className={sidebarStyles.header}>
            <h2>Xem trước tin đăng</h2>
            <span>
              <i />
              bản nháp
            </span>
          </div>
        )}
        {coverPhoto && (
          <div className={`${sidebarStyles.coverImage} ${inModal ? '!mt-0' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverPhoto.src} alt="Ảnh đại diện mặt bằng" />
            <span>
              <Images size={12} />
              {photos.length} ảnh{video ? ' · Có video' : ''}
            </span>
          </div>
        )}
        <p className={`${sidebarStyles.title} ${inModal && !coverPhoto ? '!mt-0' : ''}`}>
          {draft.title || 'Tin mặt bằng chưa có tiêu đề'}
        </p>
        <p className={sidebarStyles.location}>
          <MapPin size={13} />
          {fullPublicLocationLabel({ ...draft, addressLine: draft.address }) || 'Chưa chọn khu vực'}
        </p>
        <dl>
          {[
            ['Loại hình', 'Mặt bằng kinh doanh'],
            ['Diện tích', draft.area ? `${draft.area} m²` : 'Chưa cung cấp'],
            ['Giá thuê', draft.rent ? `${formatDraftPrice(draft.rent)}/tháng` : 'Chưa cung cấp'],
            [
              'Tiền cọc',
              draft.depositBasis === 'Thỏa thuận'
                ? 'Thỏa thuận'
                : draft.deposit
                  ? formatRentalCost(Number(draft.deposit))
                  : 'Chưa cung cấp',
            ],
            ['Thuê tối thiểu', draft.minLease ? `${draft.minLease} tháng` : 'Thỏa thuận'],
            [
              'Bàn giao',
              draft.availability === 'now'
                ? 'Có thể bàn giao ngay'
                : draft.availability === 'date'
                  ? draft.availableDate || 'Chọn ngày'
                  : 'Thỏa thuận',
            ],
            [
              'Chi phí cố định',
              /^\d+$/.test(draft.rent)
                ? `${formatMoney(knownFixedMonthly)}/tháng`
                : 'Chưa cung cấp',
            ],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-3 border-b border-[#edf0f4] py-2 text-xs sm:text-sm"
            >
              <dt className="shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium text-navy">{value}</dd>
            </div>
          ))}
        </dl>
        {draft.amenities.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {draft.amenities.map((feature) => (
              <span
                key={feature}
                className="rounded-md bg-info-soft px-2 py-0.5 text-[11.5px] font-medium text-navy"
              >
                {feature}
              </span>
            ))}
          </div>
        )}
        <p className={sidebarStyles.note}>
          <RefreshCw size={12} /> Cập nhật trực tiếp theo thông tin bạn nhập.
        </p>
      </section>
      <section>
        <h2>Thông tin nào sẽ công khai?</h2>
        <p className={sidebarStyles.intro}>
          DWELL hiển thị minh bạch hiện trạng, vị trí và chi phí mặt bằng để khách thuê kinh doanh
          dễ đánh giá.
        </p>
        <ul>
          <li>
            <Eye size={13} />
            Địa chỉ mặt bằng, vị trí bản đồ, diện tích, giá thuê và ảnh thực tế hiển thị công khai.
          </li>
          <li>
            <LockKeyhole size={13} />
            Số điện thoại đầy đủ và email liên hệ được bảo mật khỏi nội dung mô tả.
          </li>
        </ul>
      </section>
    </div>
  );

  return (
    <div className={styles.page}>
      {/* Unified Navy Top Header (identical to Residential ListingWizard) */}
      <header className="border-b border-navy bg-navy text-white">
        <div className={styles.headerInner}>
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <Link href="/landlord" className="shrink-0">
              <Image
                src="/brand/logo-reverse.png"
                alt="DWELL — Tổng quan chủ nhà"
                width={88}
                height={40}
                className="h-6 w-auto sm:h-[30px]"
              />
            </Link>
            <span className="truncate border-l border-white/25 pl-2 text-[12px] font-medium whitespace-nowrap text-white/85 sm:pl-4 sm:text-sm">
              {isEditing ? 'Chỉnh sửa tin' : 'Đăng tin'}
              <span className="hidden sm:inline"> mặt bằng</span>
            </span>
            <span className={styles.draftBadge}>
              <FileText size={12} />
              {isEditing ? 'Cập nhật tin' : 'Bản nháp'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className={styles.headerStatus} role="status">
              {draftSaveLabel}
            </span>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              aria-label="Xem trước tin đăng"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 text-[11.5px] font-medium whitespace-nowrap text-white transition-colors active:bg-white/20 sm:hidden"
            >
              <Eye size={13} />
              <span>Xem trước</span>
            </button>
            <Link
              href="/landlord/listings"
              aria-disabled={busy}
              onClick={(event) => {
                if (busy) {
                  event.preventDefault();
                  return;
                }
                if (needsLeaveChoice) {
                  event.preventDefault();
                  setLeaveTarget('/landlord/listings');
                }
              }}
              className="text-link shrink-0 text-xs whitespace-nowrap text-white/85 sm:text-sm"
            >
              <ArrowLeft size={14} />
              Thoát
            </Link>
          </div>
        </div>
      </header>

      {/* Single-step 2-column Layout (Main Form + Right Live Preview Sidebar) */}
      <div className={formStyles.layout}>
        <div className={styles.content}>
          <main id="noi-dung" className={`${styles.main} ${styles.propertyMain}`}>
            <div className="mb-2">
              <Link
                href="/landlord/listings"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-navy sm:text-sm"
              >
                <ArrowLeft size={14} /> Tin đăng của tôi
              </Link>
            </div>
            <p className="text-xs font-medium text-muted sm:text-sm">
              Mặt bằng kinh doanh · Một bước
            </p>
            <h1 className="section-title mt-1">
              {initial ? 'Chỉnh sửa tin mặt bằng' : 'Đăng tin cho thuê mặt bằng'}
            </h1>
            <p className="mt-1.5 text-body text-muted">
              Cung cấp diện tích, hiện trạng mặt tiền, vị trí bản đồ và chi phí minh bạch để kết nối
              khách thuê kinh doanh nhanh chóng.
            </p>

            {initial?.reason && (
              <Alert tone="warning" className="mt-4">
                <strong>Yêu cầu chỉnh sửa:</strong> {initial.reason}
              </Alert>
            )}

            {busy && !saving && (
              <SubmissionProgressView progress={submissionProgress} message={status} />
            )}

            <form
              id="commercial-listing-form"
              onSubmit={submit}
              noValidate
              className={`${formStyles.form} ${propStyles.property}`}
            >
              <fieldset disabled={busy} className="min-w-0 disabled:opacity-70">
                {/* MỤC 1: THÔNG TIN MẶT BẰNG & ĐỊA ĐIỂM */}
                <section className={propStyles.section}>
                  <div className={propStyles.sectionHeading}>
                    <h2>Thông tin mặt bằng & địa điểm</h2>
                    <span>Bắt buộc</span>
                  </div>
                  <div className="space-y-4">
                    <Field
                      label="Tiêu đề"
                      required
                      error={errors.title}
                      hint="Từ 15–100 ký tự. Nêu rõ lợi thế mặt bằng (mặt tiền, góc 2 mặt tiền, gần chợ/KCN) và khu vực."
                    >
                      <input
                        className="input-field"
                        value={draft.title}
                        maxLength={100}
                        placeholder="Mặt bằng mặt tiền rộng rãi tại Bến Thành"
                        onChange={(e) => update('title', e.target.value)}
                      />
                    </Field>

                    <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                      <Field
                        label="Diện tích sử dụng (m²)"
                        required
                        error={errors.area}
                        hint="Diện tích sàn thực tế bàn giao để kinh doanh."
                      >
                        <input
                          className="input-field"
                          type="number"
                          inputMode="decimal"
                          min="0.1"
                          step="0.1"
                          placeholder="Ví dụ: 80"
                          value={draft.area}
                          onChange={(e) => update('area', e.target.value)}
                        />
                      </Field>

                      <fieldset className="min-w-0">
                        <legend className="mb-1 block text-[13.5px] font-medium text-navy sm:mb-1.5 sm:text-sm">
                          Tư cách người đăng <span className="text-error">*</span>
                        </legend>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { name: 'Chủ nhà', icon: Home },
                            { name: 'Người được ủy quyền', icon: UserCheck },
                          ].map((role) => (
                            <label key={role.name} className={styles.radioCard}>
                              <input
                                type="radio"
                                name="commercial-poster"
                                value={role.name}
                                checked={draft.poster === role.name}
                                onChange={() => update('poster', role.name)}
                                className={styles.radioInput}
                              />
                              <span className={styles.radioDot} aria-hidden="true" />
                              <span>
                                <strong className={styles.cardTitle}>
                                  <role.icon size={14} />
                                  {role.name}
                                </strong>
                              </span>
                            </label>
                          ))}
                        </div>
                        {errors.poster && <FieldError message={errors.poster} />}
                      </fieldset>
                    </div>

                    <Field
                      label="Mô tả"
                      required
                      error={errors.description}
                      hint="Tối thiểu 50 ký tự. Mô tả ngang × dài, vỉa hè, hiện trạng bàn giao và ngành nghề phù hợp. Không chèn số điện thoại hoặc đường dẫn."
                    >
                      <textarea
                        className="input-field min-h-28"
                        rows={4}
                        maxLength={10000}
                        placeholder="Ví dụ: Mặt bằng tầng trệt ngang 5m × dài 16m, có lối đi riêng và vỉa hè rộng để xe, thuận tiện mở cửa hàng kinh doanh hoặc văn phòng..."
                        value={draft.description}
                        onChange={(e) => update('description', e.target.value)}
                      />
                    </Field>

                    <fieldset className={propStyles.checklist}>
                      <legend>Đặc điểm mặt bằng (tùy chọn)</legend>
                      <p>Đánh dấu các đặc điểm có thật tại mặt bằng để khách thuê lọc nhanh.</p>
                      <div className={propStyles.checkboxGrid}>
                        {FEATURES.map((feature) => (
                          <label key={feature}>
                            <input
                              type="checkbox"
                              checked={draft.amenities.includes(feature)}
                              onChange={(e) =>
                                update(
                                  'amenities',
                                  e.target.checked
                                    ? [...draft.amenities, feature]
                                    : draft.amenities.filter((v) => v !== feature),
                                )
                              }
                            />
                            <span aria-hidden="true" className={propStyles.checkbox}>
                              <Check size={13} />
                            </span>
                            <span>{feature}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <div className={`border-t border-border pt-5 ${styles.fields}`}>
                      <LocationFieldsMemo draft={draft} update={update} errors={errors} />
                    </div>
                  </div>
                </section>

                {/* MỤC 2: GIÁ THUÊ, CHI PHÍ & ĐIỀU KIỆN BÀN GIAO */}
                <section className={propStyles.section}>
                  <div className={propStyles.sectionHeading}>
                    <h2>Giá thuê, chi phí & điều kiện bàn giao</h2>
                    <span>Minh bạch chi phí</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="col-span-2 sm:col-span-1">
                      <Field
                        id="commercial-rent"
                        label="Giá thuê mỗi tháng (đ)"
                        required
                        error={errors.rent}
                      >
                        <MoneyInput
                          id="commercial-rent"
                          aria-label="Giá thuê mỗi tháng (đ)"
                          placeholder="Nhập số tiền hoặc Thương lượng"
                          allowText
                          value={draft.rent}
                          suffix="đ/tháng"
                          error={Boolean(errors.rent)}
                          onChange={(val) => {
                            update('rent', val);
                          }}
                        />
                      </Field>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <Field label="Tiền cọc" required>
                        <select
                          className="input-field"
                          value={draft.depositBasis}
                          onChange={(e) => {
                            const basis = e.target.value;
                            update('depositBasis', basis);
                            if (basis === 'Thỏa thuận') {
                              update('deposit', '');
                            } else if (
                              basis === '1 tháng tiền thuê' ||
                              basis === '2 tháng tiền thuê'
                            ) {
                              update(
                                'deposit',
                                /^\d+$/.test(draft.rent)
                                  ? String(
                                      Number(draft.rent) * (basis === '2 tháng tiền thuê' ? 2 : 1),
                                    )
                                  : '',
                              );
                            }
                          }}
                        >
                          <option>Thỏa thuận</option>
                          <option>Số tiền cụ thể</option>
                          <option>1 tháng tiền thuê</option>
                          <option>2 tháng tiền thuê</option>
                        </select>
                      </Field>
                    </div>

                    {draft.depositBasis !== 'Thỏa thuận' && (
                      <div className="col-span-2">
                        <Field
                          id="commercial-deposit"
                          label="Số tiền cọc (đ)"
                          required
                          error={errors.deposit}
                        >
                          <MoneyInput
                            id="commercial-deposit"
                            aria-label="Số tiền cọc (đ)"
                            placeholder="Nhập số tiền cọc"
                            value={draft.deposit}
                            suffix="đ"
                            error={Boolean(errors.deposit)}
                            onChange={(val) => {
                              update('depositBasis', 'Số tiền cụ thể');
                              update('deposit', val);
                            }}
                          />
                        </Field>
                      </div>
                    )}

                    <Field
                      label="Thuê tối thiểu (tháng)"
                      error={errors.minLease}
                      hint="Để trống nếu thỏa thuận."
                    >
                      <input
                        className="input-field"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max="120"
                        placeholder="Ví dụ: 12"
                        value={draft.minLease}
                        onChange={(e) => update('minLease', e.target.value)}
                      />
                    </Field>

                    <Field label="Thời điểm bàn giao">
                      <select
                        className="input-field"
                        value={draft.availability}
                        onChange={(e) => update('availability', e.target.value)}
                      >
                        <option value="now">Có thể bàn giao ngay</option>
                        <option value="date">Có ngày bàn giao dự kiến</option>
                        <option value="flexible">Thỏa thuận</option>
                      </select>
                    </Field>

                    {draft.availability === 'date' && (
                      <div className="col-span-2">
                        <Field label="Ngày có thể bàn giao" required error={errors.availableDate}>
                          <input
                            className="input-field"
                            type="date"
                            value={draft.availableDate}
                            onChange={(e) => update('availableDate', e.target.value)}
                          />
                        </Field>
                      </div>
                    )}
                  </div>

                  {/* Các khoản phí phụ & điều kiện hợp đồng thu gọn gọn gàng cho mobile */}
                  <details className="group mt-4 rounded-xl border border-border bg-surface/40 p-3.5 sm:p-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-navy">
                      <span>Điện, nước, phí dịch vụ và điều kiện bổ sung (tùy chọn)</span>
                      <ChevronDown
                        size={16}
                        className="shrink-0 text-muted transition-transform group-open:rotate-180"
                      />
                    </summary>
                    <p className="mt-1.5 text-xs text-muted">
                      Khoản chưa nhập sẽ hiển thị rõ là “Chưa cung cấp” hoặc “Thỏa thuận”, không
                      tính là miễn phí.
                    </p>
                    <div className="mt-3 divide-y divide-border rounded-xl border border-border bg-white px-3">
                      {draft.fees.map((fee) => {
                        const isDefault = COMMERCIAL_DEFAULT_FEES.some((d) => d.id === fee.id);
                        const disabledAmount = fee.mode === 'UNKNOWN' || fee.mode === 'NEGOTIATED';
                        return (
                          <div
                            key={fee.id}
                            className="grid gap-2 py-2.5 sm:grid-cols-[130px_minmax(0,1fr)_auto] sm:items-center sm:gap-3"
                          >
                            <div className="flex items-center justify-between sm:block">
                              {isDefault ? (
                                <span className="text-xs font-semibold text-navy sm:text-sm">
                                  {fee.name}{' '}
                                  <span className="font-normal text-muted">({fee.unit})</span>
                                </span>
                              ) : (
                                <div className="flex w-full items-center gap-1.5">
                                  <input
                                    aria-label="Tên khoản phí bổ sung"
                                    className="input-field !min-h-9 !py-1 text-xs sm:text-sm"
                                    placeholder="Tên khoản phí"
                                    value={fee.name}
                                    onChange={(e) => updateFee(fee.id, { name: e.target.value })}
                                  />
                                  <button
                                    type="button"
                                    aria-label={`Xóa khoản phí ${fee.name}`}
                                    onClick={() =>
                                      update(
                                        'fees',
                                        draft.fees.filter((item) => item.id !== fee.id),
                                      )
                                    }
                                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-error hover:bg-error-soft"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              )}
                            </div>
                            <div>
                              <MoneyInput
                                aria-label={`${fee.name || 'Phí'} (${fee.unit})`}
                                className="!min-h-9 !py-1 text-xs sm:text-sm"
                                disabled={disabledAmount}
                                placeholder={
                                  fee.mode === 'NEGOTIATED'
                                    ? 'Thỏa thuận'
                                    : 'Chưa cung cấp / nhập đơn giá'
                                }
                                value={disabledAmount ? '' : fee.amount}
                                error={Boolean(errors.fees && !disabledAmount && fee.amount === '')}
                                onChange={(val) => {
                                  const defaultCfg = COMMERCIAL_DEFAULT_FEES.find(
                                    (d) => d.id === fee.id,
                                  );
                                  updateFee(fee.id, {
                                    amount: val,
                                    mode:
                                      val === ''
                                        ? 'UNKNOWN'
                                        : fee.mode === 'UNKNOWN' || fee.mode === 'NEGOTIATED'
                                          ? defaultCfg?.defaultMode || 'FIXED'
                                          : fee.mode,
                                  });
                                }}
                              />
                            </div>
                            <div
                              role="group"
                              aria-label={`Cách tính ${fee.name}`}
                              className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface p-0.5 sm:grid-cols-4"
                            >
                              {FEE_MODES.map((m) => (
                                <button
                                  key={m.value}
                                  type="button"
                                  aria-pressed={fee.mode === m.value}
                                  onClick={() =>
                                    updateFee(fee.id, {
                                      mode: m.value,
                                      ...(m.value === 'UNKNOWN' || m.value === 'NEGOTIATED'
                                        ? { amount: '' }
                                        : {}),
                                    })
                                  }
                                  className={`rounded px-1.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                                    fee.mode === m.value
                                      ? 'bg-navy text-white'
                                      : 'text-muted hover:text-navy'
                                  }`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        update('fees', [
                          ...draft.fees,
                          {
                            id: crypto.randomUUID(),
                            name: '',
                            amount: '',
                            unit: 'đ/tháng',
                            mode: 'FIXED',
                          },
                        ])
                      }
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline"
                    >
                      <Plus size={13} />
                      Thêm khoản phí khác
                    </button>
                    {errors.fees && <FieldError message={errors.fees} />}

                    <div className="mt-4 grid gap-3.5 border-t border-border pt-3.5 sm:grid-cols-2">
                      <Field label="Điều kiện hoàn cọc">
                        <textarea
                          className="input-field !min-h-20"
                          rows={2}
                          maxLength={1000}
                          placeholder="Ví dụ: Hoàn cọc khi bàn giao mặt bằng nguyên trạng và thanh lý hợp đồng đúng hạn."
                          value={draft.depositPolicy}
                          onChange={(e) => update('depositPolicy', e.target.value)}
                        />
                      </Field>
                      <Field label="Điều kiện sử dụng khác">
                        <textarea
                          className="input-field !min-h-20"
                          rows={2}
                          maxLength={1000}
                          placeholder="Ví dụ: Cho phép treo bảng hiệu, cải tạo nhẹ; hạn chế ngành nghề gây ồn."
                          value={draft.otherRules}
                          onChange={(e) => update('otherRules', e.target.value)}
                        />
                      </Field>
                    </div>
                  </details>
                </section>

                {/* MỤC 3: HÌNH ẢNH & VIDEO THỰC TẾ */}
                <section className={propStyles.section}>
                  <div className={propStyles.sectionHeading}>
                    <h2>Hình ảnh và video thực tế</h2>
                    <span>Đã chọn {photos.length}/3+ ảnh</span>
                  </div>
                  <p className="text-xs text-muted sm:text-sm">
                    Tối thiểu 3 ảnh thực tế (mặt tiền, bên trong, lối vào), tối đa 15 ảnh. Chọn một
                    ảnh làm ảnh bìa.
                  </p>

                  <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {photos.map((photo, index) => (
                      <div
                        key={`${photo.src}:${index}`}
                        className={`relative overflow-hidden rounded-xl border bg-white ${
                          cover === index ? 'border-navy ring-2 ring-navy/15' : 'border-border'
                        }`}
                      >
                        <div className="relative aspect-[4/3] bg-surface">
                          <Image
                            src={photo.src}
                            alt={`Ảnh mặt bằng ${index + 1}`}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                          {cover === index && (
                            <span className="absolute top-1.5 left-1.5 rounded bg-navy/90 px-2 py-0.5 text-[10.5px] font-medium text-white">
                              Ảnh bìa
                            </span>
                          )}
                          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                            <button
                              type="button"
                              className="flex size-7 items-center justify-center rounded-full bg-white/95 text-navy shadow"
                              aria-label={`Phóng to ảnh ${index + 1}`}
                              onClick={() =>
                                setExpandedPhoto({
                                  src: photo.src,
                                  name: photo.name || `Ảnh mặt bằng ${index + 1}`,
                                })
                              }
                            >
                              <Maximize2 size={13} />
                            </button>
                            <button
                              type="button"
                              className="flex size-7 items-center justify-center rounded-full bg-white/95 text-error shadow"
                              aria-label={`Xóa ảnh ${index + 1}`}
                              onClick={() => {
                                setPhotos((previous) => previous.filter((_, i) => i !== index));
                                setCover((previous) =>
                                  previous === index
                                    ? 0
                                    : previous > index
                                      ? previous - 1
                                      : previous,
                                );
                                setDirty(true);
                              }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                        {index < 5 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setCover(index);
                              setDirty(true);
                            }}
                            className="min-h-8 w-full border-t border-border px-2.5 text-left text-xs font-medium text-navy"
                          >
                            {cover === index ? '✓ Ảnh bìa' : 'Đặt làm ảnh bìa'}
                          </button>
                        ) : (
                          <span className="block border-t border-border px-2.5 py-1.5 text-xs text-muted">
                            Ảnh bổ sung #{index + 1}
                          </span>
                        )}
                      </div>
                    ))}

                    {photos.length < 15 && (
                      <label className="relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-dashed border-[#c6cdd9] bg-[#fbfcfd] p-3 text-center transition-colors hover:border-navy hover:bg-info-soft/25">
                        <ImagePlus size={22} className="text-navy" />
                        <strong className="text-xs font-semibold text-navy sm:text-sm">
                          Thêm ảnh
                        </strong>
                        <span className="text-[11px] text-muted">JPG, PNG, WebP · Tối đa 10MB</span>
                        <input
                          aria-label="Thêm ảnh mặt bằng"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          className="sr-only"
                          onChange={(e) => {
                            void addPhotos(e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {errors.photos && (
                    <p data-commercial-error role="alert" className="mt-2 text-sm text-error">
                      {errors.photos}
                    </p>
                  )}

                  {/* Video tùy chọn */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface/40 px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy sm:text-sm">
                        Video tổng quan mặt bằng (không bắt buộc)
                      </p>
                      <p className="text-[11.5px] text-muted sm:text-xs">
                        MP4 hoặc MOV, độ phân giải HD 720p trở lên, tối đa 150 MB.
                      </p>
                    </div>
                    <label className="relative inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg border border-border bg-white px-3 text-xs font-medium text-navy hover:border-navy">
                      <RefreshCw size={13} />
                      {video ? 'Thay video' : 'Chọn video'}
                      <input
                        aria-label="Video (tùy chọn)"
                        type="file"
                        accept="video/mp4,video/quicktime,.mp4,.mov"
                        className="sr-only"
                        onChange={(e) => {
                          selectVideo(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {video && (
                    <div className="mt-3 grid gap-3 rounded-xl border border-border bg-white p-3 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
                      <LocalVideoPreview
                        key={video.src}
                        active
                        src={video.src}
                        file={video.file}
                        onMetadata={(metadata) => {
                          if (
                            metadata.seconds !== video.seconds ||
                            metadata.width !== video.width ||
                            metadata.height !== video.height ||
                            metadata.validationError !== video.validationError
                          ) {
                            setVideo({ ...video, ...metadata });
                          }
                        }}
                      />
                      <div className="flex flex-col justify-between text-xs">
                        <div className="space-y-1">
                          <p className="font-semibold break-all text-navy">{video.name}</p>
                          <p className="text-muted">
                            Dung lượng: {(video.size / 1024 / 1024).toFixed(1)} MB / 150 MB
                          </p>
                          {video.width > 0 && (
                            <p className="text-muted">
                              Độ phân giải: {video.width} × {video.height} px
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          className="mt-2 inline-flex w-fit items-center gap-1 font-medium text-error hover:underline"
                          onClick={() => {
                            setVideo(null);
                            setDirty(true);
                          }}
                        >
                          <Trash2 size={13} />
                          Xóa video
                        </button>
                      </div>
                    </div>
                  )}
                  {errors.video && <FieldError message={errors.video} />}
                </section>

                {/* MỤC 4: LIÊN HỆ & XÁC NHẬN */}
                <section className={propStyles.section}>
                  <div className={propStyles.sectionHeading}>
                    <h2>Thông tin liên hệ & xác nhận</h2>
                    <span>Bảo mật SĐT đầy đủ</span>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                    <Field label="Tên liên hệ" required error={errors.contactName}>
                      <input
                        className="input-field"
                        autoComplete="name"
                        value={draft.contactName}
                        onChange={(e) => update('contactName', e.target.value)}
                      />
                    </Field>
                    <Field
                      label="Số điện thoại"
                      required
                      error={errors.phone}
                      leadingIcon={<Phone size={14} />}
                    >
                      <input
                        className="input-field !pl-9"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={draft.phone}
                        onChange={(e) => update('phone', e.target.value)}
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Email (tùy chọn)" error={errors.email}>
                        <input
                          className="input-field"
                          type="email"
                          inputMode="email"
                          autoCapitalize="none"
                          value={draft.email}
                          onChange={(e) => update('email', e.target.value)}
                        />
                      </Field>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5 rounded-xl border border-border bg-surface/35 p-3.5 text-sm">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        className="mt-1 size-4 shrink-0 accent-navy"
                        checked={draft.consent}
                        onChange={(e) => update('consent', e.target.checked)}
                      />
                      <span>Tôi xác nhận thông tin mặt bằng và giá thuê là chính xác.</span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        className="mt-1 size-4 shrink-0 accent-navy"
                        checked={draft.mediaConsent}
                        onChange={(e) => update('mediaConsent', e.target.checked)}
                      />
                      <span>
                        Tôi có quyền sử dụng các hình ảnh/video và đồng ý gửi để kiểm duyệt.
                      </span>
                    </label>
                  </div>
                  {errors.consent && (
                    <p data-commercial-error role="alert" className="mt-2 text-sm text-error">
                      {errors.consent}
                    </p>
                  )}
                </section>
              </fieldset>

              {errors.submit && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-error/20 bg-error/5 p-3.5 text-sm text-error"
                >
                  {errors.submit}
                </p>
              )}
            </form>
          </main>

          {/* Right Live Preview Sidebar (Desktop) */}
          <aside className={`${styles.sidebar} ${styles.propertySidebar}`}>
            {renderPreviewContent(false)}
          </aside>
        </div>
      </div>

      {/* Unified Sticky Action Bar (identical to Residential ListingWizard) */}
      <footer className={styles.actionBar}>
        {errorCount > 0 && (
          <p className={styles.mobileActionAlert} role="status">
            <CircleAlert size={13} className="shrink-0" />
            <span className="truncate">{errorCount} mục cần kiểm tra trước khi gửi duyệt</span>
          </p>
        )}
        <div className={styles.actionInner}>
          <div className={styles.saveGroup}>
            <button
              type="button"
              className={styles.saveButton}
              disabled={busy}
              onClick={() => void saveDraft()}
            >
              Lưu nháp
            </button>
            <span role="status" className={styles.saveStatus}>
              {savedTime && !dirty && <Check size={13} />}
              {draftSaveLabel}
            </span>
          </div>
          <div className={styles.nextGroup}>
            {errorCount > 0 ? (
              <span className={styles.errorCount}>
                <CircleAlert size={13} />
                {errorCount} mục cần sửa
              </span>
            ) : (
              <span>
                <Info size={13} className="mr-1 inline" />
                Kiểm duyệt trước khi hiển thị
              </span>
            )}
            <button
              type="button"
              aria-label="Xem trước như người thuê"
              className={styles.backButton}
              onClick={() => setPreviewOpen(true)}
            >
              <Eye size={14} />
              <span className="hidden sm:inline">Xem trước như người thuê</span>
              <span className="sm:hidden">Xem trước</span>
            </button>
            <button
              type="submit"
              form="commercial-listing-form"
              disabled={busy}
              className={styles.nextButton}
            >
              <Send size={15} />
              {busy ? 'Đang xử lý…' : 'Gửi duyệt'}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile / Full Preview Dialog */}
      <DialogSurface
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        labelledBy={previewDialogId}
      >
        <div className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-border pb-2.5">
            <div className="flex items-center gap-2">
              <h2 id={previewDialogId} className="text-base font-semibold text-navy">
                Xem trước tin đăng
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <span className="size-1.5 rounded-full bg-gold" />
                bản nháp
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              aria-label="Đóng xem trước"
              className="icon-button -mr-1.5 size-8 shrink-0"
            >
              <X size={18} />
            </button>
          </div>
          {previewOpen && renderPreviewContent(true)}
        </div>
      </DialogSurface>

      {/* Expanded photo dialog */}
      <DialogSurface
        open={Boolean(expandedPhoto)}
        onClose={() => setExpandedPhoto(null)}
        labelledBy={expandedDialogId}
      >
        <div className="p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={expandedDialogId} className="font-medium text-navy">
              {expandedPhoto?.name}
            </h2>
            <button type="button" aria-label="Đóng xem ảnh" onClick={() => setExpandedPhoto(null)}>
              <X size={20} />
            </button>
          </div>
          {expandedPhoto && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={expandedPhoto.src}
              alt={expandedPhoto.name}
              className="max-h-[78vh] w-full rounded-lg object-contain"
            />
          )}
        </div>
      </DialogSurface>

      {/* Unsaved changes leave confirmation dialog */}
      <DialogSurface
        open={Boolean(leaveTarget)}
        onClose={() => setLeaveTarget(null)}
        labelledBy={leaveDialogId}
      >
        <div className="p-5">
          <h2 id={leaveDialogId} className="text-lg font-semibold text-navy">
            Lưu bản nháp?
          </h2>
          <p className="mt-2 text-sm text-muted">
            Lưu lại thông tin mặt bằng và các ảnh/video đã tải để tiếp tục chỉnh sửa sau mà không
            mất dữ liệu.
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end sm:gap-2.5">
            <button type="button" className="button-outline" onClick={() => setLeaveTarget(null)}>
              Tiếp tục sửa
            </button>
            <button
              type="button"
              className="button-outline text-error hover:border-error"
              onClick={() => void finishLeave(false)}
            >
              Không lưu
            </button>
            <button type="button" className="button-solid" onClick={() => void finishLeave(true)}>
              Lưu nháp
            </button>
          </div>
        </div>
      </DialogSurface>
    </div>
  );
}
