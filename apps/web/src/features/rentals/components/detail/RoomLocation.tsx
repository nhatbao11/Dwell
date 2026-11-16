import { fullPublicLocationLabel } from '@/lib/location-label';
import { MapPin, ArrowUpRight } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { googleMapsLinks } from '../../utils/google-maps';

export function RoomLocation({ room }: { room: RentalListingDetail }) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property.propertyType === 'COMMERCIAL_SPACE';
  const address = fullPublicLocationLabel(room.property);
  const maps = googleMapsLinks(room.location, address);
  return (
    <section className="detail-section">
      <h2 className="detail-title">Địa chỉ</h2>
      <div className="mt-2.5 overflow-hidden rounded-xl border border-border sm:mt-4">
        <div className="space-y-3 p-3.5 sm:p-5">
          <div className="flex items-start gap-2">
            <MapPin size={16} className="mt-0.5 shrink-0 text-navy sm:mt-1 sm:size-[18px]" />
            <h3 className="min-w-0 text-[13.5px] leading-6 font-medium break-words text-ink sm:text-body">
              {address || 'Chưa cung cấp địa chỉ'}
            </h3>
          </div>
          {maps && (
            <div className="flex flex-wrap gap-2">
              <a
                href={maps.open}
                target="_blank"
                rel="noopener noreferrer"
                className="button-outline inline-flex items-center justify-center gap-1.5 text-sm"
              >
                Mở Google Maps <ArrowUpRight size={15} />
              </a>
              <a
                href={maps.directions}
                target="_blank"
                rel="noopener noreferrer"
                className="button-primary inline-flex items-center justify-center text-sm"
              >
                Chỉ đường
              </a>
            </div>
          )}
          <p className="text-label leading-6 text-muted">
            {maps?.hasPoint
              ? isCommercial
                ? 'Bản đồ theo vị trí người đăng đã xác nhận. Bạn nên xác nhận vị trí và hẹn khảo sát với chủ mặt bằng trước khi đến.'
                : 'Bản đồ theo vị trí người đăng đã xác nhận. Bạn nên xác nhận đường đi với chủ nhà trước khi đến xem.'
              : maps
                ? isCommercial
                  ? 'Bản đồ tìm theo địa chỉ người đăng cung cấp. Hãy xác nhận vị trí chính xác với chủ mặt bằng.'
                  : 'Bản đồ tìm theo địa chỉ người đăng cung cấp. Hãy xác nhận vị trí chính xác với chủ nhà.'
                : isCommercial
                  ? 'Người đăng chưa cung cấp vị trí. Liên hệ chủ mặt bằng để được hướng dẫn.'
                  : 'Người đăng chưa cung cấp vị trí. Liên hệ chủ nhà để được hướng dẫn.'}
          </p>
          {!room.property.addressLine?.trim() && (
            <p className="text-label text-muted">Người đăng chưa cung cấp số nhà hoặc tên đường.</p>
          )}
        </div>
        {maps && (
          <iframe
            src={maps.embed}
            title={`Google Maps: ${address || (isCommercial ? 'Vị trí mặt bằng' : 'Vị trí căn nhà')}`}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="block h-[300px] w-full border-0 border-t border-border sm:h-[380px]"
          />
        )}
      </div>
    </section>
  );
}
