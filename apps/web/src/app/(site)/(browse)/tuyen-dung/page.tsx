import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { absoluteUrl } from '@/config/seo';
import { publicPageMetadata } from '@/lib/seo';
import { RecruitmentBuilderView } from '@/features/recruitment/RecruitmentBuilderView';

export const instant = false;

export function generateMetadata(): Metadata {
  return publicPageMetadata({
    title: 'Tạo Sơ yếu lý lịch & Đơn xin việc công nhân KCN xuất file PDF miễn phí',
    description:
      'Công cụ điền Sơ yếu lý lịch tự thuật và Đơn xin việc chuẩn mới nhất cho công nhân khu công nghiệp trên điện thoại. Xuất ngay file PDF khổ A4 rõ nét, không lưu thông tin cá nhân trên hệ thống.',
    path: '/tuyen-dung',
  });
}

export default function RecruitmentPage() {
  return (
    <>
      <RecruitmentBuilderView />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              '@id': absoluteUrl('/tuyen-dung#webapp'),
              url: absoluteUrl('/tuyen-dung'),
              name: 'Công cụ tạo Sơ yếu lý lịch & Đơn xin việc PDF miễn phí | Dwell',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'All',
              inLanguage: 'vi-VN',
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'VND',
              },
              description:
                'Điền thông tin và xuất file PDF Sơ yếu lý lịch tự thuật và Đơn xin việc chuẩn cho công nhân khu công nghiệp ngay trên điện thoại, không lưu dữ liệu cá nhân.',
            },
            {
              '@type': 'BreadcrumbList',
              '@id': absoluteUrl('/tuyen-dung#breadcrumb'),
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: absoluteUrl('/') },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'Hồ sơ xin việc PDF',
                  item: absoluteUrl('/tuyen-dung'),
                },
              ],
            },
          ],
        }}
      />
    </>
  );
}
