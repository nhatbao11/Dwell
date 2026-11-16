import Link from 'next/link';
import { ChevronRight, CircleDashed, MapPin, Store } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { listingSearchHref } from '@/lib/routes';
import { formatDate } from '@/lib/format';
import { fullPublicLocationLabel, searchableArea } from '@/lib/location-label';
import { SaveListingButton } from '@/features/rentals/components/SaveListingButton';
import { ShareListingButton } from '@/features/rentals/components/detail/ShareListingButton';
import { ReportListingButton } from '@/features/rentals/components/detail/ReportListingButton';
import { rentalProvinceHref } from '@/features/rentals/utils/area-seo';
import { RoomBackButton } from '@/features/rentals/components/detail/RoomBackButton';

export function RoomHeading({ room }: { room: RentalListingDetail }) {
  const provinceHref = rentalProvinceHref(room.property.province);
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property.propertyType === 'COMMERCIAL_SPACE';
  return (
    <>
      <div className="flex items-start gap-2 pt-2.5 sm:gap-3 sm:pt-5">
        <RoomBackButton />
        <nav aria-label="Đường dẫn" className="room-breadcrumb min-w-0 flex-1 pt-1.5">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-caption text-muted sm:text-label">
            <li>
              <Link href="/" className="text-link">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={13} />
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
              <ChevronRight size={13} />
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
      </div>
      <div className="mt-1.5 flex flex-col justify-between gap-2.5 sm:mt-2 sm:gap-4 lg:flex-row lg:gap-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {isCommercial && (
              <span className="inline-flex items-center gap-1 rounded-md bg-navy/10 px-2 py-0.5 text-[11px] font-semibold text-navy sm:text-caption">
                <Store size={12} />
                Mặt bằng kinh doanh
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-navy/25 px-2 py-0.5 text-[11px] text-muted sm:text-caption">
              <CircleDashed size={12} />
              Thông tin do người đăng cung cấp
            </span>
            <time
              dateTime={room.updatedAt}
              aria-label={`Cập nhật ${formatDate(room.updatedAt)}`}
              className="text-[11px] text-muted sm:text-caption"
            >
              <span>Cập nhật </span>
              {formatDate(room.updatedAt)}
            </time>
          </div>
          <h1 className="mt-1.5 max-w-[720px] text-[17.5px] leading-[1.35] font-semibold tracking-[-.012em] text-wrap text-navy sm:mt-2.5 sm:text-[23px] lg:mt-3 lg:text-[28px] xl:text-[30px]">
            {room.title}
          </h1>
          <div className="mt-1 text-[12.5px] text-muted sm:mt-2 sm:text-[13.5px] lg:text-body">
            <span className="flex items-start gap-1.5 leading-6">
              <MapPin size={14} className="mt-[5px] shrink-0 text-navy" />
              {provinceHref ? (
                <Link
                  href={provinceHref}
                  className="min-w-0 break-words transition-colors hover:text-[#31588a]"
                  title={`Xem tin tại ${room.property.province}`}
                >
                  {fullPublicLocationLabel(room.property)}
                </Link>
              ) : (
                <span className="min-w-0 break-words">
                  {fullPublicLocationLabel(room.property)}
                </span>
              )}
            </span>
          </div>
        </div>
        <div className="room-heading-actions items-center gap-1.5 self-start sm:gap-2 lg:pt-6">
          <SaveListingButton id={room.id} title={room.title} listing={room} variant="outline" />
          <ShareListingButton id={room.id} title={room.title} />
          <ReportListingButton roomId={room.id} title={room.title} variant="heading" />
        </div>
      </div>
    </>
  );
}
