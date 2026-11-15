import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock, Search } from '@/components/ui/icons';
import { JsonLd } from '@/components/seo/JsonLd';
import { formatDate } from '@/lib/format';
import { FOOTER_RENTAL_LINKS } from '@/config/navigation';
import { listingSearchHref } from '@/lib/routes';
import { guideCollectionStructuredData, type RentalGuideArticle } from './data/guides';

export function GuidesIndexView({ articles }: { articles: RentalGuideArticle[] }) {
  return (
    <main
      id="noi-dung"
      className="page-container py-4 sm:py-8 md:py-10 lg:py-14 [&_h1]:text-wrap [&_h2]:text-wrap [&_h3]:text-wrap"
    >
      <nav
        aria-label="Đường dẫn"
        className="mb-3 flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted sm:mb-4 sm:gap-2 sm:text-xs lg:text-sm"
      >
        <Link href="/" className="text-link min-h-0">
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="font-medium text-ink">
          Cẩm nang thuê
        </span>
      </nav>

      <header className="max-w-3xl border-b border-border pb-4 sm:pb-6 lg:pb-8">
        <p className="eyebrow text-[10.5px] sm:text-caption">KIẾN THỨC THUÊ NHÀ THỰC TẾ</p>
        <h1 className="mt-1 text-[20px] leading-snug font-bold tracking-tight text-navy sm:mt-1.5 sm:text-2xl md:text-3xl lg:text-4xl">
          Cẩm nang thuê nhà minh bạch
        </h1>
        <p className="mt-2.5 hidden text-sm leading-relaxed text-muted sm:block md:text-[15px] lg:mt-3 lg:text-base lg:leading-7">
          Kinh nghiệm kiểm tra phòng thực tế, cách tính tiền điện nước, đọc hợp đồng đặt cọc và chọn
          loại hình chỗ ở phù hợp ngân sách.
        </p>
      </header>

      <section aria-label="Danh sách bài viết cẩm nang" className="mt-4 sm:mt-7 lg:mt-10">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6 xl:gap-7">
          {articles.map((article, index) => (
            <article
              key={article.slug}
              className="group relative isolate flex flex-col overflow-hidden rounded-xl border border-border bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-navy/30 hover:shadow-md hover:shadow-navy/5 sm:rounded-2xl"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface">
                <Image
                  src={article.heroImage.src}
                  alt={article.heroImage.alt}
                  fill
                  priority={index < 3}
                  sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
                />
                <span className="absolute top-2.5 left-2.5 rounded-md bg-navy/88 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs backdrop-blur-xs sm:top-3 sm:left-3 sm:text-xs">
                  {article.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4 lg:p-5">
                <div>
                  <h2 className="line-clamp-2 text-[15px] leading-snug font-bold text-navy group-hover:underline sm:text-base lg:text-[17px]">
                    {article.seoTitle}
                  </h2>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted sm:mt-2 sm:line-clamp-3 sm:text-[13px] lg:text-sm">
                    {article.excerpt}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border/80 pt-2.5 text-[11.5px] text-muted sm:mt-4 sm:pt-3 sm:text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={12} />
                    <span>{article.readingMinutes} phút đọc</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(article.updatedAt)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-navy">
                    <span>Đọc bài</span>
                    <ArrowRight size={13} />
                  </span>
                </div>
              </div>

              <Link
                href={`/cam-nang/${article.slug}`}
                aria-label={`Đọc bài viết: ${article.title}`}
                className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-navy focus-visible:outline-none sm:rounded-2xl"
              />
            </article>
          ))}
        </div>
      </section>

      <section
        aria-label="Khám phá tin đăng theo loại hình"
        className="mt-7 rounded-xl border border-border bg-surface p-3.5 sm:mt-10 sm:rounded-2xl sm:p-5 lg:mt-14 lg:p-7"
      >
        <div className="flex flex-col justify-between gap-3 sm:gap-4 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="text-[14.5px] leading-snug font-bold text-navy sm:text-base lg:text-lg">
              Tìm phòng có bảng kê chi phí rõ ràng trên Dwell
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-[13px] lg:text-sm">
              Tiền thuê cơ bản, tiền cọc và từng khoản phí định kỳ được tách thành dòng riêng trên
              mọi tin đăng.
            </p>
          </div>
          <Link href="/search" className="button-primary w-full shrink-0 md:w-auto">
            <Search size={15} />
            <span>Tìm phòng đang cho thuê</span>
          </Link>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-border pt-3.5 sm:mt-4 sm:grid-cols-4 sm:gap-3 sm:pt-4">
          {FOOTER_RENTAL_LINKS.map((item) => (
            <Link
              key={item.label}
              href={listingSearchHref(undefined, item.propertyType, item.typeLabel)}
              className="group flex items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium text-navy transition-colors hover:border-navy sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-[13px] lg:text-sm"
            >
              <span className="truncate">{item.label}</span>
              <ArrowRight
                size={13}
                className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-navy"
              />
            </Link>
          ))}
        </div>
      </section>

      <JsonLd data={guideCollectionStructuredData(articles)} />
    </main>
  );
}
