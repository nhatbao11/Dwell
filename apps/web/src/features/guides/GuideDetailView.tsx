import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock, Search } from '@/components/ui/icons';
import { JsonLd } from '@/components/seo/JsonLd';
import { formatDate } from '@/lib/format';
import { guideArticleStructuredData, type RentalGuideArticle } from './data/guides';

export function GuideDetailView({
  article,
  relatedArticles,
}: {
  article: RentalGuideArticle;
  relatedArticles: RentalGuideArticle[];
}) {
  return (
    <main id="noi-dung" className="page-container py-4 sm:py-8 lg:py-12">
      <article className="mx-auto max-w-4xl [&_h1]:text-wrap [&_h2]:text-wrap [&_h3]:text-wrap">
        {/* Đường dẫn (Breadcrumb) */}
        <nav
          aria-label="Đường dẫn"
          className="mb-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted sm:mb-4 sm:gap-2 sm:text-sm"
        >
          <Link href="/" className="transition-colors hover:text-navy hover:underline">
            Trang chủ
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/cam-nang" className="transition-colors hover:text-navy hover:underline">
            Cẩm nang thuê
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-medium text-navy">
            {article.category}
          </span>
        </nav>

        {/* Phần đầu bài viết */}
        <header>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted sm:gap-x-3 sm:text-sm">
            <span className="font-semibold text-navy">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock size={13} />
              <span>{article.readingMinutes} phút đọc</span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex">
              <CalendarDays size={13} />
              <span>Đăng {formatDate(article.publishedAt)}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Cập nhật {formatDate(article.updatedAt)}</span>
          </div>

          <h1 className="mt-2 text-[18.5px] leading-[1.35] font-bold tracking-tight text-navy sm:mt-3 sm:text-2xl md:text-3xl lg:text-[32px] lg:leading-[1.3]">
            {article.title}
          </h1>

          <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted sm:mt-3 sm:text-base sm:leading-7">
            {article.excerpt}
          </p>
        </header>

        {/* Ảnh đại diện bài viết */}
        <figure className="mt-4 sm:mt-7">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-surface sm:rounded-2xl">
            <Image
              src={article.heroImage.src}
              alt={article.heroImage.alt}
              fill
              priority
              sizes="(max-width: 896px) 100vw, 896px"
              className="object-cover"
            />
          </div>
          <figcaption className="mt-1.5 text-[11.5px] leading-normal text-muted sm:mt-2 sm:text-xs">
            {article.heroImage.caption}
          </figcaption>
        </figure>

        {/* Điểm cốt lõi cần lưu ý */}
        <section
          aria-labelledby="tom-tat-nhanh"
          className="mt-5 rounded-r-xl border-l-4 border-navy bg-surface py-3.5 pr-3.5 pl-3.5 sm:mt-8 sm:py-5 sm:pr-6 sm:pl-5"
        >
          <h2 id="tom-tat-nhanh" className="text-[13.5px] font-bold text-navy sm:text-base">
            Điểm cốt lõi cần lưu ý
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed text-ink sm:mt-2.5 sm:text-[15px] sm:leading-7">
            {article.keyTakeaways.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {/* Nội dung bài viết liền mạch */}
        <div className="mt-6 space-y-6 sm:mt-10 sm:space-y-10">
          {article.sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-3 sm:space-y-4">
              <h2 className="text-[16px] leading-snug font-bold text-navy sm:text-xl lg:text-2xl">
                {section.heading}
              </h2>

              <div className="space-y-3 sm:space-y-3.5">
                {section.paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className="text-[13.5px] leading-[1.7] text-ink sm:text-[15.5px] sm:leading-8"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* Danh sách chi tiết */}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-2.5 pt-0.5 pl-4 sm:space-y-3.5 sm:pt-1 sm:pl-5">
                  {section.bullets.map((bullet) => (
                    <li
                      key={bullet.title}
                      className="list-disc text-[13.5px] leading-[1.7] text-ink marker:text-navy sm:text-[15.5px] sm:leading-8"
                    >
                      <strong className="font-semibold text-navy">{bullet.title}: </strong>
                      <span>{bullet.detail}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Lưu ý thực tế */}
              {section.callout && (
                <div className="rounded-r-xl border-l-4 border-gold bg-warning-soft/60 py-3 pr-3.5 pl-3.5 sm:py-4 sm:pr-5 sm:pl-5">
                  <p className="text-[13.5px] font-bold text-navy sm:text-[15px]">
                    {section.callout.title}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink sm:text-[15px] sm:leading-7">
                    {section.callout.body}
                  </p>
                </div>
              )}

              {/* Ảnh minh họa trong bài */}
              {section.image && (
                <figure className="pt-1 sm:pt-2">
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-surface sm:rounded-2xl">
                    <Image
                      src={section.image.src}
                      alt={section.image.alt}
                      fill
                      sizes="(max-width: 896px) 100vw, 896px"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="mt-1.5 text-[11.5px] leading-normal text-muted sm:mt-2 sm:text-xs">
                    {section.image.caption}
                  </figcaption>
                </figure>
              )}

              {/* Bảng số liệu chuẩn có kẻ ô rõ ràng trên cả Mobile & Desktop */}
              {section.table && (
                <div className="pt-1 sm:pt-2">
                  <div className="overflow-hidden rounded-xl border border-border bg-white">
                    <div className="border-b border-border bg-surface px-3 py-2.5 sm:px-4 sm:py-3">
                      <p className="text-xs font-semibold text-navy sm:text-sm">
                        {section.table.caption}
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs sm:text-sm">
                        <caption className="sr-only">{section.table.caption}</caption>
                        <thead>
                          <tr className="divide-x divide-border border-b border-border bg-surface/65 text-navy">
                            {section.table.headers.map((header, idx) => (
                              <th
                                key={header}
                                scope="col"
                                className={`px-2.5 py-2.5 font-semibold sm:px-4 sm:py-3 ${
                                  idx === 0 ? 'w-[28%] sm:w-[25%]' : ''
                                }`}
                              >
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {section.table.rows.map((row, rowIndex) => (
                            <tr
                              key={rowIndex}
                              className="divide-x divide-border align-top even:bg-surface/25"
                            >
                              {row.map((cell, cellIndex) => (
                                <td
                                  key={cellIndex}
                                  className={`px-2.5 py-2.5 leading-relaxed sm:px-4 sm:py-3 ${
                                    cellIndex === 0 ? 'font-semibold text-navy' : 'text-ink'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Câu hỏi thường gặp (FAQ) */}
        {article.faqs.length > 0 && (
          <section
            id="cau-hoi-thuong-gap"
            aria-labelledby="tieu-de-faq"
            className="mt-7 border-t border-border pt-6 sm:mt-10 sm:pt-9"
          >
            <h2 id="tieu-de-faq" className="text-[16px] font-bold text-navy sm:text-xl lg:text-2xl">
              Câu hỏi thường gặp
            </h2>
            <div className="mt-3 divide-y divide-border sm:mt-4">
              {article.faqs.map((faq, index) => (
                <div key={faq.question} className="py-3.5 first:pt-0 last:pb-0 sm:py-4">
                  <h3 className="text-[13.5px] leading-snug font-semibold text-navy sm:text-base">
                    {index + 1}. {faq.question}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted sm:mt-1.5 sm:text-[15px] sm:leading-7">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Khối CTA cuối bài gọn gàng trên cả Mobile & Desktop */}
        <footer className="mt-7 border-t border-border pt-5 sm:mt-10 sm:pt-8">
          <div className="flex flex-col justify-between gap-3.5 rounded-xl bg-surface p-4 sm:flex-row sm:items-center sm:p-6">
            <div>
              <p className="text-[14.5px] font-bold text-navy sm:text-base">
                Tìm phòng minh bạch chi phí trên Dwell
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-sm">
                Xem trước tiền thuê cơ bản, tiền cọc, điện nước và phí dịch vụ trên từng tin đăng.
              </p>
            </div>
            <Link
              href={article.ctaSearchHref}
              className="button-primary w-full shrink-0 whitespace-nowrap sm:w-auto"
            >
              <Search size={15} className="shrink-0" />
              <span>{article.ctaSearchLabel}</span>
            </Link>
          </div>
        </footer>
      </article>

      {/* Bài viết liên quan */}
      {relatedArticles.length > 0 && (
        <section
          aria-labelledby="bai-viet-lien-quan"
          className="mx-auto mt-8 max-w-4xl border-t border-border pt-6 sm:mt-14 sm:pt-10 [&_h2]:text-wrap [&_h3]:text-wrap"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="bai-viet-lien-quan" className="text-base font-bold text-navy sm:text-xl">
              Bài viết cẩm nang khác
            </h2>
            <Link href="/cam-nang" className="text-link text-xs font-medium text-navy sm:text-sm">
              Xem tất cả <ArrowRight size={15} />
            </Link>
          </div>
          <div className="mt-3.5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-5 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:pb-0">
            {relatedArticles.map((item) => (
              <article
                key={item.slug}
                className="group relative isolate flex w-[80%] max-w-[280px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border bg-white transition-colors hover:border-navy/30 sm:w-auto sm:max-w-none sm:shrink"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface">
                  <Image
                    src={item.heroImage.src}
                    alt={item.heroImage.alt}
                    fill
                    sizes="(max-width: 639px) 280px, 300px"
                    className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-navy/88 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs backdrop-blur-xs">
                    {item.category}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5 sm:p-4">
                  <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-navy group-hover:underline">
                    {item.seoTitle}
                  </h3>
                  <div className="mt-2.5 flex items-center justify-between border-t border-border/80 pt-2 text-[11.5px] text-muted sm:mt-3">
                    <span>{item.readingMinutes} phút đọc</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-navy">
                      Đọc bài <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
                <Link
                  href={`/cam-nang/${item.slug}`}
                  aria-label={`Đọc bài viết: ${item.title}`}
                  className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-navy focus-visible:outline-none"
                />
              </article>
            ))}
          </div>
        </section>
      )}

      <JsonLd data={guideArticleStructuredData(article)} />
    </main>
  );
}
