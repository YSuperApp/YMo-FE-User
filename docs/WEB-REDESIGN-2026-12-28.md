# YMo Web 2.0 — thiết kế lại theo từng màn hình

Phạm vi: YMo-FE-User, web desktop/tablet/mobile; không sửa YMo-FE-Driver, Admin hay backend. Giữ Expo SDK 58 SSR, URLs, API, session, BookingProvider, map/quote, dữ liệu và logo gốc. Native giữ layout hiện tại; các nhãn nội dung chung có thể được làm rõ.

## Benchmark (28/12/2026)

- **Xanh SM**: https://play.google.com/store/apps/details?id=com.gsm.customer — nhận diện nhất quán, giá cước minh bạch.
- **Be**: https://play.google.com/store/apps/details?id=xyz.be.customer — phân nhóm dịch vụ và hỗ trợ chuyến đi.
- **Grab**: https://help.grab.com/passenger/en-vn/360001800748-Overview-of-Grab-Transport-services — chọn điểm đón/đến, so sánh lựa chọn.
- **Uber**: https://www.uber.com/us/en/ride/how-it-works/ — tập trung điểm đến, giá dự kiến, xác minh tài xế và trạng thái trên bản đồ.
- **Lyft**: https://help.lyft.com/hc/en-us/all/articles/115013079988-Ride-history-and-receipts — xác nhận điểm đón, lỗi có hướng khắc phục.

Chỉ học nguyên tắc UX, không sao chép UI, nhận diện, ảnh, bản đồ hay nội dung các app.

## Hướng thiết kế

Giữ Be Vietnam Pro, xanh #0055EB, cam #FF9400, nền sáng #F4F7FB, chữ #142441, đường viền #D8E1EF. Card bo 16–24, control bo 12–14, CTA có độ tương phản cao, focus rõ, hit target 44–48px. Desktop hai cột khi có đủ không gian; mobile cuộn một cột với thanh điều hướng dưới. Không thêm dependency. Chỉ dùng ảnh và tài nguyên YMo đã có.

## Các gói triển khai và nghiệm thu

| Gói | Màn hình / thành phần | Thay đổi và tiêu chí chấp nhận |
| --- | --- | --- |
| UI-001 | Design foundation/nav/header, trạng thái chung | Chuẩn hóa kích thước, nhịp khoảng trắng, màu, focus, trạng thái loading/empty/error; đường dẫn và Back/Forward giữ nguyên; 320–1920px; light UI bất kể OS. |
| UI-002 | Trang chủ / | Form chính nằm bên trái hero trên desktop, ảnh thành phố bên phải; mobile hero gọn rồi form; ba thẻ phương tiện với ảnh sẵn có, chọn rõ; GPS, autocomplete, pin, swap, validation, CTA, banner và link dịch vụ giữ hành vi. |
| UI-003 | /booking và modal chỉnh hành trình | Tiêu đề gọn; map và hành trình trái, giá/xe/thanh toán phải; mobile map rồi hành trình và lựa chọn, CTA không che nội dung; trạng thái quote mới, hết hạn, lỗi, chờ, đăng nhập, retry và double-submit. |
| UI-004 | /booking trong khi yêu cầu và chạy chuyến | Dùng trạng thái thật của server; trạng thái ghép tài xế, tài xế/biển số, GPS mới/cũ/offline, xác nhận hủy, tìm lại. Mở rộng card hiện hành trước, sau đó thiết kế bố cục map-first theo luồng và nghiệm thu realtime riêng. |
| UI-005 | Kết thúc chuyến, biên nhận, đánh giá | Tiền mặt, tổng cước, trạng thái thực, biên nhận, rating 1–5, giới hạn bình luận, phản hồi lỗi và retry. Không hiển thị số liệu giả. |
| UI-006 | /history | Tổng quan, trạng thái/rỗng/guest, card chuyến, chi tiết, trang tiếp theo và đặt lại; nghiệm thu với tài khoản DEV. |
| UI-007 | /account, đăng nhập, hồ sơ, quyền và hỗ trợ | Card desktop hai cột, mobile một cột; nhóm theo tác vụ; giữ auth/guest, profile validation, permission, đăng xuất, support form/list và thông tin chuyến. Tách tinh chỉnh form và sự tương tác riêng. |
| UI-008 | /explore, /schedule, /wallet, thông báo, 404 | Đồng bộ card trạng thái và hướng dẫn; không giả lập đặt lịch, số dư hoặc thanh toán điện tử chưa tương thích. Nút chỉ dẫn quay lại tác vụ thật; làm rõ giới hạn DEV. |
| UI-009 | Regression + preview DEV | Lint, typecheck, test:design, booking, session, API, maps và full web hosting. Browser route, 320/390/768/1024/1440/1920, focus, zoom, back, map, loading/error và fixture flows. Verify real DEV authentication, quote, booking/dispatch/receipt/history/profile/support separately before merge. |
| UI-010 | Hoàn thiện và triển khai | Review desktop/mobile, chỉnh các điểm phát hiện, ưu tiên DEV; stable native build và Phase 11 không bị cản trở. Production chỉ sau nghiệm thu riêng. |

Đợt đầu của branch triển khai UI-001/002 và nền tảng trình bày 003–008; chưa tuyên bố hoàn thành luồng xác thực hoặc realtime. Các bài test hình học trang chủ phải kiểm chứng bố cục mới thay vì các thông số overlap cũ; giữ nguyên kiểm tra tương tác, khả năng truy cập, route, CORS và dữ liệu. Các hạng mục còn lại cần kiểm thử đầy đủ trước khi công bố.

## Kiểm chứng đợt đầu (local, bản export SSR)

- npm ci, lint, typecheck, build:web: đạt.
- 128 unit/design/booking/session/API/history/profile/support/trips/maps/quote/route tests: đạt.
- 13 Vercel SSR hosting/deep-link tests: đạt.
- Browser mới: npm run build:web rồi phục vụ dist/client + api/index.ts; dùng cùng biến môi trường ở build và SSR runtime. Chạy test bằng `YMO_BROWSER_ORIGIN=http://127.0.0.1:8082 node tests/web-redesign-browser.cjs` (tùy chọn `YMO_PLAYWRIGHT_MODULE`, `YMO_CHROME_PATH`). Test chặn customer API và dùng quote fixture, không tạo chuyến thật. Màn hình map fallback đã được quan sát; Google Maps trực tiếp, realtime, đăng nhập thực tế, trạng thái tài xế, receipt/rating, lịch sử/hồ sơ/hỗ trợ có xác thực cần nghiệm thu DEV riêng.

Kết quả browser cho đợt đầu: 7 routes × 6 viewport (320,390,768,1024,1440,1920) = 42 trường hợp đạt; kiểm tra validation, đổi điểm đón/đến, chọn xe, xem giá 82.000 đ từ fixture và Back tại 390/1440 đạt. Không có lỗi page JS với biến môi trường build/runtime đồng nhất. Đây là kiểm thử dữ liệu giả lập, không phải báo giá thật.
