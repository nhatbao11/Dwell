import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock } from '@/components/ui/icons';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getRentalGuides } from './data/guides';

export function HomeGuidesSection() {
  const guides = getRentalGuides().slice(0, 6);

  return (
    <section
      id="cam-nang-thue"
      className="page-container section-space [&_h2]:text-wrap [&_h3]:text-wrap"
    >
      <div className="border-t border-border pt-7 sm:pt-12 lg:pt-16">
        <SectionHeading
          title="Cẩm nang thuê nhà minh bạch"
          description="Kinh nghiệm kiểm tra phòng thực tế, cách tính tiền điện nước, hợp đồng và đặt cọc an toàn."
          action={
            <Link href="/cam-nang" className="text-link">
              Xem toàn bộ cẩm nang <ArrowRight size={16} />
            </Link>
          }
        />

        <ul className="mt-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-7 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3 lg:gap-6">
          {guides.map((guide) => (
            <li
              key={guide.slug}
              className="group relative isolate flex w-[80%] max-w-[296px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-navy/30 hover:shadow-md hover:shadow-navy/5 sm:w-auto sm:max-w-none sm:shrink sm:rounded-2xl"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface">
                <Image
                  src={guide.heroImage.src}
                  alt={guide.heroImage.alt}
                  fill
                  sizes="(max-width: 639px) 296px, (max-width: 1023px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
                />
                <span className="absolute top-2.5 left-2.5 rounded-md bg-navy/88 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs backdrop-blur-xs sm:top-3 sm:left-3 sm:text-xs">
                  {guide.category}
                </span>
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5 sm:p-4 lg:p-5">
                <div>
                  <h3 className="line-clamp-2 text-[15px] leading-snug font-bold text-navy group-hover:underline sm:text-base">
                    {guide.seoTitle}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted sm:text-[13px] lg:text-sm">
                    {guide.excerpt}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border/80 pt-2.5 text-[11.5px] text-muted sm:mt-4 sm:pt-3 sm:text-xs">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} />
                    {guide.readingMinutes} phút đọc
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-navy">
                    <span>Đọc bài viết</span>
                    <ArrowRight size={13} />
                  </span>
                </div>
              </div>

              <Link
                href={`/cam-nang/${guide.slug}`}
                aria-label={`Đọc hướng dẫn: ${guide.title}`}
                className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-navy focus-visible:outline-none sm:rounded-2xl"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
