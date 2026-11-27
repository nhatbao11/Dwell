import type { RentalListingDetail } from '@dwell/types';
import { absoluteUrl } from '@/config/seo';
import { fullPublicLocationLabel, searchableArea } from '@/lib/location-label';
import { listingSearchHref } from '@/lib/routes';

export function roomStructuredData(room: RentalListingDetail, url: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'RealEstateListing',
        '@id': url,
        url,
        name: room.title,
        description:
          room.description.join(' ') ||
          `${room.typeLabel} tại ${fullPublicLocationLabel(room.property)}.`,
        inLanguage: 'vi-VN',
        publisher: { '@id': absoluteUrl('/#organization') },
        dateModified: room.updatedAt,
        isPartOf: {
          '@type': 'WebSite',
          '@id': absoluteUrl('/#website'),
          name: 'Dwell',
          url: absoluteUrl('/'),
        },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: {
          '@type': room.typeLabel === 'Mặt bằng' ? 'Place' : 'Accommodation',
          name: room.title,
          image: room.gallery.length
            ? room.gallery.map((photo) => absoluteUrl(photo.src))
            : [absoluteUrl(room.image.src)],
          floorSize: { '@type': 'QuantitativeValue', value: room.areaSqm, unitCode: 'MTK' },
          address: {
            '@type': 'PostalAddress',
            ...(room.property.addressLine?.trim()
              ? { streetAddress: room.property.addressLine.trim() }
              : {}),
            addressCountry: 'VN',
            addressRegion: room.property.province,
            addressLocality: room.property.ward || room.property.district,
          },
        },
        offers: {
          '@type': 'Offer',
          url,
          businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
          ...(room.basePriceMonthly === null
            ? { description: room.priceLabel || 'Thương lượng' }
            : {
                priceSpecification: {
                  '@type': 'UnitPriceSpecification',
                  price: room.basePriceMonthly,
                  priceCurrency: 'VND',
                  unitText: 'tháng',
                  description:
                    'Giá thuê cơ bản mỗi tháng; tiền cọc và các khoản phí được liệt kê riêng trong tin đăng.',
                },
              }),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { name: 'Trang chủ', item: absoluteUrl('/') },
          {
            name: `Cho thuê ${room.typeLabel.toLocaleLowerCase('vi-VN')}`,
            item: absoluteUrl(
              listingSearchHref(undefined, room.property.propertyType, room.typeLabel),
            ),
          },
          {
            name: searchableArea(room.property),
            item: absoluteUrl(listingSearchHref(searchableArea(room.property))),
          },
          { name: room.title, item: url },
        ].map((item, index) => ({ '@type': 'ListItem', position: index + 1, ...item })),
      },
      {
        '@type': 'Organization',
        '@id': absoluteUrl('/#organization'),
        name: 'Dwell',
        url: absoluteUrl('/'),
        logo: {
          '@type': 'ImageObject',
          url: absoluteUrl('/icon-512.png'),
          width: 512,
          height: 512,
        },
      },
    ],
  };
}
