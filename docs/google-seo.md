# SEO Google cho Dwell

Tên miền chuẩn: **https://dwell.vn**. Thương hiệu: **Dwell**.

## Phạm vi lập chỉ mục

| Trang                                                                               | Chính sách                                                         |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `/`                                                                                 | Index trên Production dùng dữ liệu thật                            |
| `/search`, `/search?page=N`                                                         | Index khi có tin; canonical riêng cho từng trang                   |
| `/search` có bộ lọc hoặc sắp xếp                                                    | Noindex, follow; canonical chuẩn hóa bỏ tham số ngoài danh sách    |
| `/khu-vuc/[slug]`, `?page=N`                                                        | Trang tỉnh/thành hữu hạn, có tin thật; SSR và canonical từng trang |
| `/rooms/[id]`                                                                       | Tin công khai; giá, ảnh, khu vực và metadata lấy từ API            |
| Khu vực lạ, khu vực không có tin, trang phân trang vượt giới hạn, tin không tồn tại | 404 và noindex                                                     |
| Auth, tài khoản, chủ trọ, Admin, CTV, API                                           | Noindex; các khu vực riêng tư có thêm header X-Robots-Tag          |
| Development, Preview hoặc dữ liệu mẫu                                               | Chặn index toàn site                                               |

Với phản hồi streaming đã gửi header, Next.js có thể giữ HTTP 200 cho trang không
tồn tại nhưng vẫn chèn noindex; kiểm thử xác nhận noindex cho Googlebot và HTTP 404
cho Google-InspectionTool nhận metadata trước nội dung.

`/khu-vuc/ho-chi-minh` đã được gỡ (kể cả `?page=N`): trả trang không tồn tại
và noindex, không còn liên kết nội bộ, dữ liệu điều hướng JSON-LD hoặc mục sitemap.

Root layout tiếp tục mặc định noindex; chỉ trang công khai opt in. Robots không chặn
crawl trang tài khoản để crawler đọc được noindex; quyền truy cập do xác thực API
kiểm soát. Không tạo trang SEO từ mọi tổ hợp bộ lọc hoặc dữ liệu mẫu.

## Nội dung và liên kết

- Trang chủ: WebSite, Organization, WebPage; thông tin liên hệ trùng footer.
- Chi tiết tin: RealEstateListing, Accommodation, giá thuê theo tháng và BreadcrumbList;
  không tạo đánh giá, xếp hạng hoặc xác minh không có thật.
- Trang tỉnh/thành: CollectionPage, ItemList và BreadcrumbList. Tin hiển thị có liên
  kết HTML tới chi tiết; trước/sau là liên kết crawl được, không phụ thuộc nút tải thêm.
- Trang chủ và địa chỉ trên tin liên kết tới trang tỉnh/thành. Danh mục slug lấy từ
  danh sách tỉnh/thành hiện có; trang chỉ hiển thị khi truy vấn API có kết quả.
- `/sitemap.xml`: sitemap index; `/sitemaps/pages.xml` chứa trang chủ, tìm kiếm và
  tỉnh/thành có tin trong danh mục khu vực API; các shard còn lại chứa tin thật.
  Danh mục `/rentals/areas` hiện giới hạn 10 khu vực phổ biến; sitemap khu vực chưa
  phải danh mục toàn bộ tỉnh/thành. Các trang tỉnh/thành khác được liên kết từ tin.
- Sitemap dùng thời gian cập nhật thật, trả 503 khi API lỗi và 404 với shard không hợp lệ.
- Open Graph/Twitter, ảnh chia sẻ và canonical cùng dùng SITE_URL. Alias `www` về
  tên miền chuẩn bằng 308; cần cấu hình DNS/TLS/hosting cho alias trước khi dùng.
- Ảnh đã dùng Next Image với AVIF/WebP trên host cho phép; giữ kích thước/sizes và
  tải ưu tiên ảnh đầu trang. Hiệu năng thực tế cần đo trên bản deploy và thiết bị thật.

## Cấu hình khi triển khai

Production:

```dotenv
SITE_URL=https://dwell.vn
RENTALS_DATA_SOURCE=api
SEO_INDEXING_ENABLED=true
# GOOGLE_SITE_VERIFICATION=<token HTML do Search Console cấp, nếu dùng cách này>
```

Staging/Preview phải đặt `SEO_INDEXING_ENABLED=false`. Biến môi trường của dịch vụ
hosting có thể ghi đè mặc định trong code; cần kiểm tra SITE_URL cũ và build/deploy
lại để metadata, redirect và header dùng đúng cấu hình. Không sửa hoặc commit file bí mật.

## Sau khi deploy

1. Xác minh quyền sở hữu `dwell.vn` trong Google Search Console bằng DNS hoặc token HTML.
2. Gửi `https://dwell.vn/sitemap.xml` tại mục Sitemaps.
3. Dùng URL Inspection kiểm tra trang chủ, một trang khu vực, một tin và trang 2:
   Google truy cập được HTML, canonical đúng, không có noindex trên trang công khai.
4. Kiểm tra trang hết hạn/không tồn tại trả 404; trang tài khoản có noindex.
5. Theo dõi Page Indexing, Crawl Stats và Core Web Vitals sau khi có dữ liệu thực tế.

Việc xác minh/gửi sitemap trên tài khoản Google và deploy không được tự thực hiện
trong thay đổi code này. JSON-LD không bảo đảm rich results; thứ hạng do Google quyết định.

## Kiểm tra tại local

```bash
node --test apps/web/tests/seo.test.mjs
SITE_URL=https://dwell.vn SEO_INDEXING_ENABLED=true VERCEL_ENV=production RENTALS_DATA_SOURCE=api npm run build --workspace=@dwell/web
npm run test:seo-browser --workspace=@dwell/web
```

Browser test chạy bản Production với API fixture riêng, không gửi dữ liệu lên Google
hoặc chỉnh dữ liệu backend thật. Kiểm tra HTML Googlebot, metadata, schema, sitemap,
redirect www, trang khu vực/phân trang, trang lỗi và header chặn index riêng tư.

## Nguồn hướng dẫn

- [Canonical và cấu trúc URL](https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites)
- [Phân trang và tải thêm](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading)
- [Tạo và gửi sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Noindex và quyền crawler](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- [Tên website](https://developers.google.com/search/docs/appearance/site-names)
- [Nguyên tắc dữ liệu có cấu trúc](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
