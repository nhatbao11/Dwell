import Link from 'next/link';
import { ChevronRight, CircleDashed, MapPin } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { listingSearchHref } from '@/lib/routes';
import { formatDate } from '@/lib/format';
import { fullPublicLocationLabel, searchableArea } from '@/lib/location-label';
import { SaveListingButton } from '@/features/rentals/components/SaveListingButton';
import { ShareListingButton } from '@/features/rentals/components/detail/ShareListingButton';
import { ReportListingButton } from '@/features/rentals/components/detail/ReportListingButton';

export function RoomHeading({ room }: { room: RentalListingDetail }) {
  return (
    <>
      <nav aria-label="Đường dẫn" className="room-breadcrumb pt-4 sm:pt-5">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-label text-muted">
          <li>
            <Link href="/" className="text-link">
              Trang chủ
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight size={14} />
          </li>
          <li>
            <Link
              href={listingSearchHref(undefined, room.property.propertyType, room.typeLabel)}
              className="text-link"
            >
              Cho thuê {room.typeLabel.toLocaleLowerCase('vi-VN')}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight size={14} />
          </li>
          <li>
            <Link href={listingSearchHref(searchableArea(room.property))} className="text-link">
              {searchableArea(room.property)}
            </Link>
          </li>
          <li aria-hidden="true" className="hidden sm:list-item">
            <ChevronRight size={14} />
          </li>
          <li aria-current="page" className="hidden sm:list-item">
            Tin đăng
          </li>
        </ol>
      </nav>
      <div className="mt-2 flex flex-col justify-between gap-4 lg:flex-row lg:gap-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-navy/25 px-2 py-1 text-caption text-muted">
              <CircleDashed size={13} />
              Thông tin do người đăng cung cấp
            </span>
            <time
              dateTime={room.updatedAt}
              aria-label={`Cập nhật ${formatDate(room.updatedAt)}`}
              className="text-caption text-muted"
            >
              <span className="hidden sm:inline">Cập nhật </span>
              {formatDate(room.updatedAt)}
            </time>
          </div>
          <h1 className="mt-3 max-w-[720px] text-[26px] leading-snug font-semibold tracking-[-.012em] text-navy sm:text-[30px]">
            {room.title}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-body text-muted">
            <MapPin size={16} className="mt-1 shrink-0" />
            <span>{fullPublicLocationLabel(room.property)}</span>
            <span className="hidden h-3.5 border-l border-border xl:block" aria-hidden="true" />
            <span className="text-label">
              Địa chỉ chính xác do chủ nhà cung cấp khi bạn liên hệ.
            </span>
          </p>
        </div>
        <div className="room-heading-actions items-center gap-2 self-start lg:pt-6">
          <SaveListingButton id={room.id} title={room.title} listing={room} variant="outline" />
          <ShareListingButton id={room.id} title={room.title} />
          <ReportListingButton roomId={room.id} title={room.title} />
        </div>
      </div>
    </>
  );
}
