'use client';

import { CommercialListingForm } from '../CommercialListingForm';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { useState, useEffect, useRef, useMemo, useCallback, useSyncExternalStore } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  Check,
  ArrowLeft,
  ArrowRight,
  Save,
  Eye,
  X,
  FileText,
  CircleAlert,
} from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { useLandlord } from '../components/LandlordProvider';
import { LocationStep, PropertyStep } from './PropertySteps';
import { CostsStep } from './CostsStep';
import { CostsSidebar } from './CostsSidebar';
import { MediaStep } from './MediaStep';
import { ReviewStep } from './ReviewStep';
import { DraftPreview } from './DraftPreview';
import { StepOneSidebar } from './StepOneSidebar';
import { PropertySidebar } from './PropertySidebar';
import { WizardProgress } from './WizardProgress';
import { MediaSidebar } from './MediaSidebar';
import { ReviewSidebar } from './ReviewSidebar';
import { SubmissionResult } from './SubmissionResult';
import styles from './StepOne.module.css';
import {
  createDraft,
  fixedPreview,
  validateStep,
  STEPS,
  REVIEW_STEP,
  withListingTitleType,
  type ListingDraft,
  type LocalPhoto,
  type LocalVideo,
} from './model';
import { useSession } from '@/lib/auth-session';
import type { ListingAsset, ListingMediaRef, OwnerListing } from '@dwell/types';
import {
  ownerRequest,
  putSubmissionFile,
  waitForMedia,
  uploadBackgroundMedia,
} from '../data/listings.client';
import {
  readLocalListingDraft,
  saveNamedLocalDraft,
  removeNamedLocalDraft,
  localDraftKey,
} from '../local-listing-draft';
import { SubmissionUploader, type SubmissionProgress } from '../submission-uploader';
import { BackgroundUploads } from '../background-uploads';
import { SubmissionProgressView } from './SubmissionProgressView';
import { mediaFingerprint } from '../media-fingerprint';
import { videoMime } from '../video-validation';
import type { PreparedSubmission } from '@dwell/types';
import { managedListing } from '../data/listing-mapping';
import type { ManagedRentalPreview } from '../types';
const subscribe = () => () => {};
export function ListingWizard() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const params = useSearchParams();
  const { listings } = useLandlord();
  const { session } = useSession();
  const { notify } = useToast();
  const localId = params.get('draft');
  const accountId = session?.id || 'guest';
  const selectedLocal = useMemo(() => {
    if (!ready || !localId) return undefined;
    try {
      return readLocalListingDraft(localStorage, localDraftKey(accountId, localId), createDraft());
    } catch {
      return undefined;
    }
  }, [ready, localId, accountId]);
  const edit = params.get('edit') || (localId ? selectedLocal?.serverId : null);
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
        if (active) {
          setDetailError(error instanceof Error ? error.message : 'Không tải được bản nháp.');
          notify({
            id: 'wizard-error',
            tone: 'error',
            message: 'Không tải được bản nháp.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [edit, notify]);
  const entry =
    edit && detail?.id === edit ? managedListing(detail) : listings.find((l) => l.id === edit);
  if (!ready || (edit && detail?.id !== edit && !detailError))
    return <p className="page-container py-12 text-muted">Đang mở bản nháp…</p>;
  if ((localId && !selectedLocal?.restored) || (edit && !entry))
    return (
      <main id="noi-dung" className="page-container py-12">
        <h1 className="section-title">{detailError || 'Không tìm thấy tin đăng'}</h1>
        <Link href="/landlord/listings" className="button-outline mt-6">
          Về Tin đăng
        </Link>
      </main>
    );
  const commercial =
    entry?.draft?.type === 'Mặt bằng' ||
    selectedLocal?.draft?.type === 'Mặt bằng' ||
    params.get('kind') === 'commercial';
  return commercial ? (
    <CommercialListingForm
      key={`${session?.id || 'guest'}:${edit || 'new'}:${localId || ''}`}
      localId={localId || undefined}
      initial={entry?.server}
    />
  ) : (
    <WizardEditor
      key={`${session?.id || 'guest'}:${edit || 'new'}:${localId || ''}`}
      localId={localId || undefined}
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
  localId,
}: {
  localId?: string;
  room?: ManagedRentalPreview;
  initialDraft?: ListingDraft;
  initialServer?: OwnerListing;
}) {
  const { setListings, refreshListings } = useLandlord();
  const { notify } = useToast();
  const localUrls = useRef<string[]>([]);
  const trackMediaUrl = useCallback((url: string) => {
    localUrls.current.push(url);
  }, []);
  useEffect(() => () => localUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  const params = useSearchParams();
  const requested = Number(params.get('step') || 1);
  const requestedStep =
    Number.isInteger(requested) && requested >= 1 && requested <= REVIEW_STEP + 2 ? requested : 1;
  // Legacy receipt URLs (steps 6 and 7) return to review before submission.
  const initialStep = Math.min(requestedStep, REVIEW_STEP);
  const [step, setStep] = useState(initialStep);
  const isEditing = Boolean(initialServer);
  const router = useRouter();
  const { session } = useSession();
  const ownerId = session?.id || 'guest';
  const draftId = useRef(localId || crypto.randomUUID());
  const [leaveTarget, setLeaveTarget] = useState<string | null>(null);
  const allowLeave = useRef(false);
  const [localDraft] = useState(() => {
    const base = initialDraft
      ? {
          ...initialDraft,
          closeTime: initialDraft.closeTime || '23:00',
          openTime: initialDraft.openTime || '06:00',
          quietStart: initialDraft.quietStart || '22:00',
          quietEnd: initialDraft.quietEnd || '06:00',
        }
      : {
          ...createDraft(room),
          contactName: session?.name || '',
          phone: session?.phone || '',
          email: session?.email || '',
        };
    try {
      if (localId)
        return readLocalListingDraft(localStorage, localDraftKey(ownerId, localId), base);
      return {
        draft: base,
        cover: initialServer?.cover || 0,
        serverId: null,
        serverVersion: 0,
        hasLocalFiles: false,
        restored: false,
      };
    } catch {
      return {
        draft: base,
        cover: 0,
        serverId: null,
        serverVersion: 0,
        hasLocalFiles: false,
        restored: false,
      };
    }
  });
  const [draft, setDraft] = useState({
    ...localDraft.draft,
    title:
      localDraft.draft.title ||
      (localDraft.draft.type ? withListingTitleType('', localDraft.draft.type) : ''),
    visitors: '',
  });
  const [visitedSteps, setVisitedSteps] = useState<number[]>(() => {
    if (initialServer) return Array.from({ length: REVIEW_STEP }, (_, index) => index + 1);
    const restored = 'visitedSteps' in localDraft ? localDraft.visitedSteps || [] : [];
    const previous = restored.length
      ? restored
      : localDraft.restored
        ? Array.from(
            { length: 'step' in localDraft ? localDraft.step || 1 : 1 },
            (_, index) => index + 1,
          )
        : [];
    return [...new Set([initialStep, ...previous])];
  });
  const [attemptedSteps, setAttemptedSteps] = useState<number[]>([]);
  const [hasSavedDraft, setHasSavedDraft] = useState(localDraft.restored);
  const [savedAt, setSavedAt] = useState<string | null>(
    ('savedAt' in localDraft && localDraft.savedAt) || null,
  );
  const localMedia = useMemo<ListingMediaRef[]>(
    () => ('media' in localDraft ? localDraft.media || [] : []),
    [localDraft],
  );
  const hasLocalMedia =
    localDraft.restored && 'media' in localDraft && Array.isArray(localDraft.media);
  const savedAsset = (slot: string): ListingAsset | undefined => {
    const ref = initialServer?.media.find((m) => m.slot === slot);
    const asset = initialServer?.assets.find((a) => a.id === ref?.assetId);
    const local = localMedia.find((item) => item.slot === slot);
    if (asset && asset.status !== 'REJECTED' && (!hasLocalMedia || local?.assetId === asset.id))
      return asset;
    return local
      ? {
          id: local.assetId,
          kind: slot === 'video' ? 'VIDEO' : 'IMAGE',
          status: 'PENDING',
          name: slot === 'video' ? 'Video tổng quan' : 'Ảnh căn nhà',
          fingerprint: null,
          url: null,
          width: null,
          height: null,
          seconds: null,
          size: 0,
        }
      : undefined;
  };
  const [photos, setPhotos] = useState<(LocalPhoto | null)[]>(() => {
    if (initialServer || localMedia.length)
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
    (hasLocalMedia ? localMedia : initialServer?.media || [])
      .filter((m) => m.slot.startsWith('extra-'))
      .flatMap((m) => {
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
  const [mediaStatus, setMediaStatus] = useState('');
  const [submissionProgress, setSubmissionProgress] = useState<SubmissionProgress | null>(null);
  const uploadsStarted = useRef(false);
  const backgroundUploads = useMemo(() => new BackgroundUploads(uploadBackgroundMedia), []);
  useEffect(
    () =>
      backgroundUploads.subscribe(() => {
        const ids = new Map(
          backgroundUploads
            .getSnapshot()
            .filter((entry) => entry.status === 'uploaded' && entry.assetId)
            .map((entry) => [entry.file, entry.assetId!]),
        );
        const attach = <T extends LocalPhoto | LocalVideo>(item: T | null): T | null => {
          const assetId = item?.file ? ids.get(item.file) : undefined;
          return item && assetId && item.assetId !== assetId ? { ...item, assetId } : item;
        };
        setPhotos((old) => {
          const next = old.map(attach);
          return next.some((item, index) => item !== old[index]) ? next : old;
        });
        setExtras((old) => {
          const next = old.map((item) => attach(item)!);
          return next.some((item, index) => item !== old[index]) ? next : old;
        });
        setVideo(attach);
      }),
    [backgroundUploads],
  );
  const uploadFiles = useMemo(
    () => [
      ...new Set([video, ...photos, ...extras].flatMap((item) => (item?.file ? [item.file] : []))),
    ],
    [photos, extras, video],
  );
  useEffect(() => {
    backgroundUploads.retain(uploadFiles);
  }, [backgroundUploads, uploadFiles]);
  useEffect(() => {
    const used = new Set(
      [...photos, ...extras, video].flatMap((item) => (item?.src ? [item.src] : [])),
    );
    localUrls.current = localUrls.current.filter((url) => {
      if (used.has(url)) return true;
      URL.revokeObjectURL(url);
      return false;
    });
  }, [photos, extras, video]);
  useEffect(() => () => backgroundUploads.cancelAll(), [backgroundUploads]);
  const [receipt, setReceipt] = useState<{
    listing: OwnerListing;
    receivedAt: string | null;
  } | null>(null);
  const waitController = useRef<AbortController | null>(null);
  const saveController = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      waitController.current?.abort();
      saveController.current?.abort();
    },
    [],
  );
  const [cover, setCover] = useState(
    localDraft.restored ? localDraft.cover : initialServer?.cover || 0,
  );
  const selectedVideoFile = video?.file;
  useEffect(() => {
    if (!selectedVideoFile) return;
    // Warm the existing per-File cache after the selection has painted, before final submission.
    const timer = window.setTimeout(() => {
      void mediaFingerprint(selectedVideoFile).catch(() => {
        // Submission retries a failed local read and displays the error there.
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [selectedVideoFile]);
  // A server listing always uses its freshly fetched version, never a local snapshot's version.
  const savedId = useRef<string | null>(initialServer?.id || null);
  const savedVersion = useRef(initialServer?.version || 0);
  const submitInFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveStatus, setSaveStatus] = useState(
    localDraft.hasLocalFiles
      ? 'Đã khôi phục nội dung trên thiết bị. Vui lòng chọn lại ảnh/video chưa tải.'
      : 'Bản nháp chỉ lưu trên thiết bị; chưa gửi lên máy chủ.',
  );
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    const pendingIds = hasLocalMedia
      ? localMedia.map((ref) => ref.assetId)
      : initialServer?.assets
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
        };
        setPhotos((old) => old.map(refreshPhoto));
        setExtras((old) => old.map((photo) => refreshPhoto(photo)!));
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
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setFeedback(error instanceof Error ? error.message : 'Không đọc được trạng thái media.');
          notify({
            id: 'wizard-error',
            tone: 'error',
            message: 'Không tải được trạng thái media.',
          });
        }
      });
    return () => controller.abort();
  }, [hasLocalMedia, initialServer, localMedia, notify]);
  const [submitted, setSubmitted] = useState(false);
  const canUploadMedia = Object.keys(validateStep(3, draft, photos, video)).length === 0;
  useEffect(() => {
    if (step >= 4 && canUploadMedia && !submitted) {
      uploadsStarted.current = true;
      backgroundUploads.start(uploadFiles);
    }
  }, [backgroundUploads, canUploadMedia, step, submitted, uploadFiles]);
  const [preview, setPreview] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const stepNav = useRef<HTMLElement>(null);
  useEffect(() => {
    stepNav.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }, [step]);
  const [dirty, setDirty] = useState(false);

  function update<K extends keyof ListingDraft>(field: K, value: ListingDraft[K]) {
    if (Object.is(draft[field], value)) return;
    setDirty(true);
    setDraft((old) => {
      const next = { ...old, [field]: value };
      if (field === 'type' && typeof value === 'string')
        next.title = withListingTitleType(old.title, value);
      if (field === 'rent' && next.depositBasis !== 'Số tiền cụ thể')
        next.deposit =
          value === ''
            ? ''
            : String(Number(value) * (next.depositBasis === '2 tháng tiền thuê' ? 2 : 1));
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
  async function save(): Promise<boolean> {
    if (saveController.current) return false;
    const controller = new AbortController();
    saveController.current = controller;
    setSaving(true);
    setSaveStatus('Đang lưu nháp và hoàn tất tải ảnh/video…');
    try {
      if (uploadsStarted.current && canUploadMedia) backgroundUploads.start(uploadFiles);
      const uploaded = await backgroundUploads.wait(uploadFiles, controller.signal);
      controller.signal.throwIfAborted();
      const items = [
        ...photos.map((item, index) => ({ item, slot: `photo-${index}` })),
        ...extras.map((item, index) => ({ item, slot: `extra-${index}` })),
        { item: video, slot: 'video' },
      ];
      const media = items.flatMap(({ item, slot }) => {
        const assetId = item?.file ? uploaded.get(item.file) : item?.assetId;
        return assetId ? [{ slot, assetId }] : [];
      });
      const hasUnsavedFiles = items.some(
        ({ item, slot }) => item?.file && !media.some((ref) => ref.slot === slot),
      );
      if (uploadsStarted.current && hasUnsavedFiles)
        throw new Error('Ảnh/video chưa tải xong. Kiểm tra kết nối rồi lưu lại.');
      const at = saveNamedLocalDraft(localStorage, ownerId, draftId.current, {
        draft,
        cover,
        step,
        visitedSteps,
        serverId: savedId.current,
        serverVersion: savedVersion.current,
        hasLocalFiles: hasUnsavedFiles,
        media,
      });
      setSavedAt(at);
      const time = new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(at));
      setSaveStatus(
        `Đã lưu lúc ${time}. ${hasUnsavedFiles ? 'Một số tệp chưa tải xong, cần chọn lại khi mở nháp.' : 'Ảnh/video đã tải được giữ trong bản nháp.'}`,
      );
      setDirty(false);
      setHasSavedDraft(true);
      notify({
        id: 'wizard-draft-saved',
        tone: 'success',
        message: 'Đã lưu nháp trên thiết bị.',
      });
      return true;
    } catch (error) {
      if (controller.signal.aborted) return false;
      setSaveStatus(
        error instanceof Error
          ? error.message
          : 'Không lưu được bản nháp trên thiết bị. Vui lòng giữ trang mở.',
      );
      notify({
        id: 'wizard-error',
        tone: 'error',
        message: 'Chưa lưu được bản nháp.',
      });
      return false;
    } finally {
      saveController.current = null;
      setSaving(false);
    }
  }
  const hasLocalFiles = [...photos, ...extras, video].some((item) => !!item?.file);
  const needsLeaveChoice = !submitted && (dirty || hasLocalFiles || hasSavedDraft);
  const currentUrl = useRef('');
  useEffect(() => {
    currentUrl.current = window.location.href;
  });
  useEffect(() => {
    function beforeLeave(event: BeforeUnloadEvent) {
      if (!allowLeave.current && (pending || needsLeaveChoice)) event.preventDefault();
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
      if (pending || needsLeaveChoice) {
        event.preventDefault();
        event.stopPropagation();
        if (!pending) setLeaveTarget(url.href);
      }
    }
    function interceptBack(event: PopStateEvent) {
      const destination = window.location.href;
      if (!currentUrl.current || destination === currentUrl.current || allowLeave.current) return;
      const target = new URL(destination);
      const current = new URL(currentUrl.current);
      if (
        target.pathname === current.pathname &&
        target.searchParams.get('edit') === current.searchParams.get('edit') &&
        target.searchParams.get('draft') === current.searchParams.get('draft')
      )
        return;
      if (pending || needsLeaveChoice) {
        event.stopImmediatePropagation();
        window.history.pushState(null, '', currentUrl.current);
        if (!pending) setLeaveTarget(destination);
      }
    }
    // Cancel same-document Back/Forward before Next.js restores another route.
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    function interceptTraversal(event: Event) {
      const navigationEvent = event as Event & {
        navigationType: string;
        destination: { url: string };
        canIntercept: boolean;
      };
      if (
        navigationEvent.navigationType !== 'traverse' ||
        !event.cancelable ||
        !navigationEvent.canIntercept ||
        allowLeave.current
      )
        return;
      const target = new URL(navigationEvent.destination.url);
      const current = new URL(window.location.href);
      if (
        target.pathname === current.pathname &&
        target.searchParams.get('edit') === current.searchParams.get('edit') &&
        target.searchParams.get('draft') === current.searchParams.get('draft')
      )
        return;
      if (pending || needsLeaveChoice) {
        event.preventDefault();
        if (!pending) setLeaveTarget(target.href);
      }
    }
    navigation?.addEventListener('navigate', interceptTraversal);
    window.addEventListener('beforeunload', beforeLeave);
    document.addEventListener('click', interceptLink, true);
    window.addEventListener('popstate', interceptBack, true);
    return () => {
      navigation?.removeEventListener('navigate', interceptTraversal);
      window.removeEventListener('beforeunload', beforeLeave);
      document.removeEventListener('click', interceptLink, true);
      window.removeEventListener('popstate', interceptBack, true);
    };
  }, [pending, needsLeaveChoice]);
  function requestLeave(target: string) {
    if (pending || saving) return;
    if (needsLeaveChoice) setLeaveTarget(target);
    else router.push(target);
  }
  async function finishLeave(keep: boolean) {
    if (!leaveTarget) return;
    if (keep && !(await save())) return;
    if (!keep) {
      saveController.current?.abort();
      try {
        removeNamedLocalDraft(localStorage, ownerId, draftId.current);
      } catch {
        setSaveStatus('Không xóa được nháp trên thiết bị. Vui lòng thử lại.');
        notify({
          id: 'wizard-error',
          tone: 'error',
          message: 'Không xóa được nháp trên máy.',
        });
        return;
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
  function go(value: number) {
    setStep(Math.min(value, REVIEW_STEP));
    setVisitedSteps((previous) => (previous.includes(value) ? previous : [...previous, value]));
    const url = new URL(window.location.href);
    url.searchParams.set('step', String(value));
    window.history.replaceState(null, '', url.pathname + url.search);
    setErrors({});
    setFeedback('');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function validate(current: number) {
    setAttemptedSteps((previous) =>
      previous.includes(current) ? previous : [...previous, current],
    );
    const next = validateStep(current, draft, photos, video);
    setErrors(next);
    if (Object.keys(next).length) {
      setFeedback(`Có ${Object.keys(next).length} mục cần kiểm tra ở bước ${current}.`);
      notify({
        id: 'wizard-error',
        tone: 'error',
        message: `Bước ${current}: Kiểm tra mục báo lỗi.`,
      });
      setTimeout(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[role="alert"]')
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 0);
      return false;
    }
    return true;
  }
  function resetForm() {
    savedId.current = null;
    savedVersion.current = 0;
    draftId.current = crypto.randomUUID();
    uploader.reset();
    setHasSavedDraft(false);
    setSavedAt(null);
    setStep(1);
    setVisitedSteps([1]);
    setAttemptedSteps([]);
    allowLeave.current = false;
    setDraft({
      ...createDraft(),
      contactName: session?.name || '',
      phone: session?.phone || '',
      email: session?.email || '',
    });
    setPhotos([null, null, null, null, null]);
    setExtras([]);
    setVideo(null);
    setCover(0);
    setErrors({});
    setFeedback('');
    setMediaStatus('');
    setPreview(false);
    localUrls.current.forEach((url) => URL.revokeObjectURL(url));
    localUrls.current = [];
    setDirty(false);
  }
  async function submitPreview() {
    for (let current = 1; current <= REVIEW_STEP; current++) {
      const next = validateStep(current, draft, photos, video);
      if (Object.keys(next).length) {
        setAttemptedSteps((previous) =>
          previous.includes(current) ? previous : [...previous, current],
        );
        go(current);
        setErrors(next);
        setFeedback(`Có ${Object.keys(next).length} mục cần kiểm tra ở bước ${current}.`);
        notify({
          id: 'wizard-error',
          tone: 'error',
          message: `Bước ${current}: Kiểm tra mục báo lỗi.`,
        });
        return;
      }
    }
    if (step !== REVIEW_STEP || submitInFlight.current || submitted) return;
    submitInFlight.current = true;
    setPending(true);
    setSubmissionProgress(null);
    setMediaStatus('Đang chuẩn bị tin và hoàn tất các tệp đã bắt đầu tải…');
    try {
      waitController.current?.abort();
      waitController.current = new AbortController();
      const signal = waitController.current.signal;
      const staged = await backgroundUploads.wait(uploadFiles, signal);
      const items = [
        ...photos.flatMap((value, i) => (value ? [{ ...value, slot: `photo-${i}` }] : [])),
        ...extras.map((value, i) => ({ ...value, slot: `extra-${i}` })),
        ...(video ? [{ ...video, slot: 'video' }] : []),
      ].map((item) =>
        // Only the current transfer pool can vouch for a local file's unexpired upload.
        item.file ? { ...item, assetId: staged.get(item.file) } : item,
      );
      const result = await uploader.run(
        { listingId: savedId.current, version: savedVersion.current, draft, cover, items },
        signal,
        setMediaStatus,
        (listing) => {
          savedId.current = listing.id;
          savedVersion.current = listing.version;
        },
        setSubmissionProgress,
      );
      setReceipt({ listing: result, receivedAt: new Date().toISOString() });
      savedVersion.current = result.version;
      setListings((old) => [
        managedListing(result),
        ...old.filter((listing) => listing.id !== result.id),
      ]);
      try {
        removeNamedLocalDraft(localStorage, ownerId, draftId.current);
      } catch {
        /* Submission succeeded; storage failure must not suggest resubmitting. */
      }
      setDirty(false);
      setSaveStatus('Đã nhận tin. Hệ thống tiếp tục xử lý ảnh/video trong nền.');
      setSubmitted(true);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không gửi được tin.';
      setSaveStatus('Nội dung được giữ. Sửa mục báo lỗi rồi bấm Gửi tin để thử lại.');
      if (
        cause &&
        typeof cause === 'object' &&
        'code' in cause &&
        cause.code === 'SUBMISSION_MEDIA_INVALID'
      ) {
        go(3);
        setFeedback(message);
        notify({
          id: 'wizard-error',
          tone: 'error',
          message: 'Bước 3: Chọn lại ảnh/video được báo lỗi.',
        });
      } else if (
        cause &&
        typeof cause === 'object' &&
        'code' in cause &&
        cause.code === 'LOCATION_REQUIRED'
      ) {
        go(1);
        setFeedback(message);
        setErrors({
          location: message || 'Xác nhận vị trí căn trọ trên bản đồ.',
        });
        notify({
          id: 'wizard-error',
          tone: 'error',
          message: 'Bước 1: Xác nhận vị trí.',
        });
      } else {
        setFeedback(message);
        notify({
          id: 'wizard-error',
          tone: 'error',
          message: 'Chưa gửi được tin. Kiểm tra lỗi.',
        });
      }
    } finally {
      submitInFlight.current = false;
      setPending(false);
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
    : saveStatus.startsWith('Không')
      ? 'Lưu nháp chưa thành công'
      : savedTime
        ? `Đã lưu lúc ${savedTime}${dirty ? ' · Có thay đổi chưa lưu' : ''}`
        : dirty
          ? 'Có thay đổi chưa lưu'
          : hasSavedDraft
            ? 'Đã lưu trong trình duyệt này'
            : 'Chưa lưu nháp';
  const isDesignedStep = !submitted;
  const propertyErrors = step === 2 ? validateStep(2, draft, photos, video) : {};
  const contactErrors = Object.fromEntries(
    Object.entries(propertyErrors).filter(
      ([field, message]) =>
        ['title', 'description'].includes(field) && message.includes('Không nhập'),
    ),
  );
  const hasContactError = Object.keys(contactErrors).length > 0;
  const prevContactError = useRef(false);
  useEffect(() => {
    if (hasContactError && !prevContactError.current) {
      notify({
        id: 'wizard-error',
        tone: 'warning',
        message: 'Bước 2: Bỏ SĐT, liên kết khỏi mô tả.',
      });
    }
    prevContactError.current = hasContactError;
  }, [hasContactError, notify]);
  const currentValidation = validateStep(step, draft, photos, video);
  const visibleErrors = {
    ...(attemptedSteps.includes(step) ? currentValidation : {}),
    ...Object.fromEntries(
      Object.entries(errors).filter(([field]) => Boolean(currentValidation[field])),
    ),
    ...contactErrors,
  };
  const blockingErrors = step === 3 ? currentValidation : contactErrors;
  const mediaWarning =
    step === 3
      ? photos.filter(Boolean).length < 5
        ? `Thiếu ${5 - photos.filter(Boolean).length} ảnh bắt buộc`
        : !video
          ? 'Chưa có video'
          : video.validationError
            ? 'Video chưa đạt yêu cầu'
            : !draft.mediaConsent
              ? 'Chưa xác nhận nội dung'
              : ''
      : '';
  const props = { draft, update, errors: visibleErrors };
  const titles = [...STEPS];
  titles[REVIEW_STEP - 1] = 'Xem lại tin đăng';
  const descriptions = [
    'Chọn đúng loại hình và nhập số nhà, tên đường. Địa chỉ và ghim bản đồ sẽ hiển thị công khai trên tin đăng.',
    'Cung cấp thông tin về diện tích, không gian và tiện ích để người thuê hiểu rõ căn nhà trước khi liên hệ.',
    'Đăng tải hình ảnh và video thực tế để người thuê có cái nhìn rõ ràng, đầy đủ về căn nhà trước khi liên hệ.',
    'Mỗi khoản cần số tiền và cách tính riêng. Khoản chưa có, chọn Chưa cung cấp thay vì nhập 0.',
    'Đây là những gì người thuê sẽ thấy nếu tin được duyệt. Bạn vẫn có thể sửa từng phần trước khi gửi.',
  ];
  if (submitted && receipt)
    return (
      <SubmissionResult
        onNew={() => {
          refreshListings();
          resetForm();
          setReceipt(null);
          setSubmitted(false);
          setSaveStatus('Tin mới chưa được lưu trên thiết bị.');
          window.history.replaceState(null, '', '/landlord/listings/new');
        }}
      />
    );
  return (
    <div className={isDesignedStep ? styles.page : 'bg-white'}>
      <header className="border-b border-navy bg-navy text-white">
        <div
          className={
            isDesignedStep
              ? styles.headerInner
              : 'page-container flex min-h-16 flex-wrap items-center justify-between gap-3 py-3'
          }
        >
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
              <span className="hidden sm:inline">{isEditing ? ' đăng' : ' cho thuê'}</span>
            </span>
            {isDesignedStep && (
              <span className={styles.draftBadge}>
                <FileText size={12} />
                {isEditing ? 'Cập nhật tin' : 'Bản nháp'}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {isDesignedStep && (
              <span className={styles.headerStatus} role="status">
                {draftSaveLabel}
              </span>
            )}
            <button
              type="button"
              onClick={() => setPreview(true)}
              aria-label="Xem trước tin đăng"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 text-[11.5px] font-medium whitespace-nowrap text-white transition-colors active:bg-white/20 sm:hidden"
            >
              <Eye size={13} />
              <span>Xem trước</span>
            </button>
            {!isDesignedStep && (
              <button
                type="button"
                disabled={pending || submitted || saving}
                onClick={() => {
                  void save();
                }}
                className="min-h-11 rounded-lg border border-white/30 px-3 text-sm"
              >
                Lưu nháp
              </button>
            )}
            <Link
              href="/landlord/listings"
              aria-disabled={pending || submitted || saving}
              onClick={(event) => {
                event.preventDefault();
                if (pending) return;
                requestLeave('/landlord/listings');
              }}
              className="text-link shrink-0 text-xs whitespace-nowrap text-white/85 sm:text-sm"
            >
              <ArrowLeft size={14} />
              Thoát
            </Link>
          </div>
        </div>
      </header>
      <div
        className={
          isDesignedStep
            ? styles.body
            : 'mx-auto grid max-w-[1352px] lg:grid-cols-[232px_minmax(0,1fr)]'
        }
      >
        <aside
          className={
            isDesignedStep
              ? styles.rail
              : 'min-w-0 border-b border-border p-4 lg:border-r lg:border-b-0 lg:p-6'
          }
        >
          <WizardProgress
            step={step}
            summary={[draft.type, draft.ward, draft.province].filter(Boolean).join(', ')}
            costsSummary={
              draft.rent
                ? `${new Intl.NumberFormat('vi-VN').format(fixedPreview(draft))} đ chi phí cố định`
                : undefined
            }
            photoSummary={`${photos.filter(Boolean).length + extras.length} ảnh đã chọn`}
            errors={visibleErrors}
            propertySummary={[draft.area ? `${draft.area} m²` : '', draft.furnishing]
              .filter(Boolean)
              .join(', ')}
            media={
              step === 3
                ? { photoCount: photos.filter(Boolean).length, hasVideo: Boolean(video) }
                : undefined
            }
            completed={STEPS.map(
              (_, index) =>
                visitedSteps.includes(index + 1) &&
                Object.keys(validateStep(index + 1, draft, photos, video)).length === 0,
            )}
            disabled={submitted || pending || saving}
            navRef={stepNav}
            onGo={go}
          />
        </aside>
        <div
          className={
            isDesignedStep ? styles.content : 'grid min-w-0 xl:grid-cols-[minmax(0,1fr)_280px]'
          }
        >
          <main
            id="noi-dung"
            className={
              isDesignedStep
                ? `${styles.main} ${step >= 2 ? styles.propertyMain : ''}`
                : 'min-w-0 p-4 pb-8 sm:p-8'
            }
          >
            <h1 className="section-title">{titles[step - 1]}</h1>
            <p className="mt-2 text-body text-muted">{descriptions[step - 1]}</p>
            {isEditing && initialServer?.reason && (
              <Alert tone="warning" className="mt-4">
                <strong>Yêu cầu chỉnh sửa:</strong> {initialServer.reason}
              </Alert>
            )}
            {isEditing && !initialServer?.reason && initialServer?.state === 'published' && (
              <Alert tone="info" className="mt-4">
                Tin hiện tại vẫn đang hiển thị bình thường cho người thuê. Khi bạn hoàn tất chỉnh
                sửa và gửi lại, bản cập nhật sẽ được kiểm duyệt; sau khi duyệt bạn có thể áp dụng
                ngay mà không tốn thêm lượt đăng tin.
              </Alert>
            )}
            {isEditing &&
              !initialServer?.reason &&
              ['pending', 'processing'].includes(initialServer?.moderationStatus || '') && (
                <Alert tone="info" className="mt-4">
                  Sau khi bạn gửi bản cập nhật mới, phiên bản đang chờ duyệt trước đó sẽ tự động
                  được thay thế bằng nội dung mới nhất này.
                </Alert>
              )}
            {pending && (
              <SubmissionProgressView progress={submissionProgress} message={mediaStatus} />
            )}
            <form
              inert={pending || saving}
              ref={formRef}
              id="listing-wizard-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (step === REVIEW_STEP) void submitPreview();
                else if (validate(step)) go(step + 1);
              }}
              noValidate
              className="mt-4 space-y-5 sm:mt-7 sm:space-y-7"
            >
              {feedback && (
                <Alert tone="warning" className="mt-3">
                  {feedback}
                </Alert>
              )}
              {step === 1 && <LocationStep {...props} />}
              {step === 2 && <PropertyStep {...props} onEditLocation={() => go(1)} />}
              {/* Keep the media step mounted so local MOV/HEVC conversion continues across steps. */}
              <div hidden={step !== 3}>
                <MediaStep
                  {...props}
                  active={step === 3}
                  photos={photos}
                  setPhotos={(value) => {
                    setDirty(true);
                    setPhotos(value);
                  }}
                  extras={extras}
                  setExtras={(value) => {
                    setDirty(true);
                    setExtras(value);
                  }}
                  video={video}
                  setVideo={(value) => {
                    setDirty(true);
                    setVideo(value);
                  }}
                  cover={cover}
                  setCover={(value) => {
                    setDirty(true);
                    setCover(value);
                  }}
                  trackUrl={trackMediaUrl}
                />
              </div>
              {step === 4 && <CostsStep {...props} />}
              {step === REVIEW_STEP && (
                <ReviewStep
                  {...props}
                  photos={photos}
                  extras={extras}
                  video={video}
                  cover={cover}
                  onEdit={go}
                />
              )}
              <div
                className={
                  isDesignedStep
                    ? 'hidden'
                    : 'flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5'
                }
              >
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
                  {step === REVIEW_STEP ? 'Gửi tin để duyệt' : `Tiếp tục: ${STEPS[step]}`}
                  <ArrowRight size={16} />
                </button>
              </div>
            </form>
          </main>
          <aside
            className={
              isDesignedStep
                ? `${styles.sidebar} ${styles.propertySidebar}`
                : 'hidden border-l border-border bg-surface/40 p-5 xl:block'
            }
          >
            {step === REVIEW_STEP && !submitted ? (
              <ReviewSidebar
                draft={draft}
                photos={photos}
                video={video}
                onEdit={(value) => {
                  if (!pending) go(value);
                }}
              />
            ) : step === 4 && !submitted ? (
              <CostsSidebar draft={draft} photo={photos[cover] || photos.find(Boolean)} />
            ) : step === 3 && !submitted ? (
              <MediaSidebar
                draft={draft}
                photos={photos}
                extras={extras}
                video={video}
                cover={cover}
              />
            ) : step === 2 && !submitted ? (
              <PropertySidebar draft={draft} />
            ) : isDesignedStep ? (
              <StepOneSidebar
                draft={draft}
                photoCount={photos.filter(Boolean).length + extras.length}
              />
            ) : (
              <div className="sticky top-5">
                <DraftPreview
                  draft={draft}
                  photo={photos[cover]}
                  step={step}
                  photoCount={photos.filter(Boolean).length}
                  hasVideo={Boolean(video)}
                />
                <Link
                  href="/landlord/guide"
                  className="text-link mt-4 text-sm font-medium text-navy"
                >
                  Xem hướng dẫn đăng tin ↗
                </Link>
              </div>
            )}
          </aside>
        </div>
      </div>
      {isDesignedStep ? (
        <footer className={styles.actionBar}>
          {Object.keys(blockingErrors).length > 0 && (
            <p className={styles.mobileActionAlert} role="status">
              <CircleAlert size={13} className="shrink-0" />
              <span className="truncate">
                {mediaWarning ||
                  `${Object.keys(blockingErrors).length} trường bắt buộc cần hoàn tất`}
              </span>
            </p>
          )}
          <div className={styles.actionInner}>
            <div className={styles.saveGroup}>
              <button
                type="button"
                className={styles.saveButton}
                disabled={pending}
                onClick={() => {
                  save();
                }}
              >
                Lưu nháp
              </button>
              <span role="status" className={styles.saveStatus} title={saveStatus}>
                {savedTime && !dirty && !saveStatus.startsWith('Không') && <Check size={13} />}
                {draftSaveLabel}
              </span>
            </div>
            <div className={styles.nextGroup}>
              {Object.keys(blockingErrors).length > 0 ? (
                <span className={styles.errorCount}>
                  <CircleAlert size={13} />
                  {mediaWarning || `${Object.keys(blockingErrors).length} trường cần sửa`}
                </span>
              ) : (
                <span>
                  Bước {step}/{STEPS.length}
                </span>
              )}
              {step > 1 && step !== REVIEW_STEP && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => go(step - 1)}
                  aria-label={STEPS[step - 2]}
                  className={styles.backButton}
                >
                  <ArrowLeft size={14} />
                  <span className="hidden sm:inline">{STEPS[step - 2]}</span>
                  <span className="sm:hidden">Trước</span>
                </button>
              )}
              {step === REVIEW_STEP && (
                <button
                  type="button"
                  aria-label="Xem trước như người thuê"
                  className={styles.backButton}
                  onClick={() => setPreview(true)}
                >
                  <Eye size={14} />
                  <span className="hidden sm:inline">Xem trước như người thuê</span>
                  <span className="sm:hidden">Xem trước</span>
                </button>
              )}
              <button
                type="submit"
                form="listing-wizard-form"
                className={styles.nextButton}
                disabled={pending || Object.keys(blockingErrors).length > 0}
                aria-label={
                  step === REVIEW_STEP
                    ? pending
                      ? 'Đang gửi tin…'
                      : isEditing
                        ? 'Gửi duyệt bản cập nhật'
                        : 'Gửi tin để duyệt'
                    : `Tiếp tục: ${STEPS[step]}`
                }
              >
                {step === REVIEW_STEP ? (
                  pending ? (
                    'Đang gửi tin…'
                  ) : isEditing ? (
                    'Gửi duyệt bản cập nhật'
                  ) : (
                    'Gửi tin để duyệt'
                  )
                ) : (
                  <>
                    <span className="hidden sm:inline">Tiếp tục: {STEPS[step]}</span>
                    <span className="sm:hidden">Tiếp tục</span>
                  </>
                )}

                <ArrowRight size={15} />
              </button>
            </div>
          </div>
          {saveStatus.startsWith('Không') && (
            <p role="alert" className="mx-auto max-w-[1216px] px-6 pb-3 text-sm text-error">
              {saveStatus}
            </p>
          )}
        </footer>
      ) : (
        <footer className="border-t border-border bg-white">
          <div className="page-container flex flex-wrap items-center justify-between gap-3 py-4">
            <div>
              <button
                type="button"
                disabled={pending || submitted || saving}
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
                Chỉ lưu trên thiết bị khi bạn chọn Lưu nháp. Mở đúng nháp trong Tin đăng để tiếp
                tục; ảnh/video đã tải được giữ lại khi mở nháp.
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
      )}
      <DialogSurface
        open={Boolean(leaveTarget)}
        onClose={() => setLeaveTarget(null)}
        labelledBy="leave-listing-title"
      >
        <div className="p-5">
          <h2 id="leave-listing-title" className="text-lg font-semibold text-navy">
            Lưu bản nháp?
          </h2>
          <p className="mt-2 text-sm text-muted">
            Lưu lại nội dung để tiếp tục chỉnh sửa sau. Bạn có thể mở lại từ danh sách nháp bất cứ
            lúc nào.
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end sm:gap-2.5">
            <button type="button" className="button-outline" onClick={() => setLeaveTarget(null)}>
              Tiếp tục sửa
            </button>
            <button
              type="button"
              className="button-outline text-error hover:border-error"
              onClick={() => finishLeave(false)}
            >
              Không lưu
            </button>
            <button type="button" className="button-solid" onClick={() => finishLeave(true)}>
              Lưu nháp
            </button>
          </div>
          <p role="status" className="mt-3 text-sm text-muted">
            {saveStatus}
          </p>
        </div>
      </DialogSurface>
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
              className="icon-button -mr-1.5 size-8 shrink-0"
              aria-label="Đóng xem trước"
            >
              <X size={20} />
            </button>
          </div>
          <DraftPreview draft={draft} photo={photos[cover]} step={step} />
        </div>
      </DialogSurface>
    </div>
  );
}
