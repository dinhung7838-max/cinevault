# CineVault — Web Xem Phim Cá Nhân Chuẩn Rạp Chiếu

Ứng dụng web xem phim cho phép **dán link phim trực tiếp**, **tải phụ đề lên** (hỗ trợ song ngữ), **đăng nhập Google để lưu lại kho phim & tệp phụ đề**, kèm đầy đủ các tính năng tiêu chuẩn của một trang web chiếu phim.

## Tính năng nổi bật

1. **Dán Link Phim & Phát Đa Định Dạng**
   - Hỗ trợ link trực tiếp `.mp4`, `.webm`, `.mov`, `.mkv` (theo codec trình duyệt).
   - Hỗ trợ luồng streaming thích ứng **HLS (`.m3u8`)** qua `hls.js` kèm menu chọn độ phân giải (Auto / 1080p / 720p...).
   - Tự nhận diện link **YouTube** và **Google Drive**, cùng tính năng mở tệp video trực tiếp từ máy tính.
   - Kèm sẵn 3 phim mẫu mã nguồn mở (MP4 & HLS) có phụ đề Tiếng Việt/Tiếng Anh để thử ngay.

2. **Tải Phụ Đề & Bộ Máy Phụ Đề Chuyên Nghiệp**
   - Hỗ trợ tải lên tệp `.srt`, `.vtt`, `.ass`/`.ssa` (tự nhận bảng mã UTF-8, UTF-16, Windows-1258 cho tiếng Việt).
   - **Phụ đề song ngữ (Dual Subtitles)**: Hiển thị đồng thời 2 ngôn ngữ (phụ đề chính + phụ đề thứ 2).
   - **Căn chỉnh độ trễ phụ đề (Sync Offset)** từng `0.2s` / `1s` (phím tắt `[` và `]`).
   - Tuỳ chỉnh cỡ chữ, màu sắc, độ mờ nền và vị trí hiển thị; giữ nguyên giao diện phụ đề khi bật Toàn màn hình.
   - Kéo thả tệp phụ đề trực tiếp vào màn hình video.

3. **Đăng Nhập Google & Lưu Kho Phim / Phụ Đề**
   - Tích hợp **Google Identity Services (OAuth 2.0)** chính thức (chỉ cần dán `Google Client ID` trong phần cài đặt hoặc `js/config.js`).
   - Có sẵn **Chế độ Hồ sơ Google cục bộ** dùng ngay không cần cấu hình Google Cloud.
   - Lưu riêng theo từng tài khoản bằng **IndexedDB** (lưu được nhiều tệp phụ đề dung lượng lớn mà không bị giới hạn 5MB như `localStorage`), hỗ trợ **Xuất / Nhập bản sao lưu `.json`**.

4. **Tiêu Chuẩn Của Một Web Chiếu Phim**
   - Trình phát tùy chỉnh: Thanh tua có xem trước mốc thời gian, `-10s`/`+10s`, tốc độ phát `0.5x–2x`, âm lượng, Picture-in-Picture, chế độ Rạp chiếu (Theater Mode), Toàn màn hình tự ẩn điều khiển, đổi tỷ lệ khung hình (`16:9`, `21:9`, `Lấp đầy`), chụp ảnh khung hình.
   - Đầy đủ phím tắt (`Space`, `J/K/L`, `←/→`, `↑/↓`, `M`, `F`, `T`, `P`, `C`, `[/]`, `0-9`, `?`).
   - **Tiếp tục xem (Continue Watching)** tự động lưu vị trí xem dở, mục Yêu thích, Lịch sử xem, Hàng đợi tự chuyển tập, Tìm kiếm & Lọc.
   - Đầy đủ thông tin pháp lý chuẩn: Miễn trừ & Bản quyền (DMCA), Điều khoản sử dụng, Chính sách bảo mật, Phân loại độ tuổi và Hướng dẫn khắc phục lỗi CORS.

## Cách chạy trên Windows (không cần cài Node hay Python)

Mở PowerShell tại thư mục dự án và chạy:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-server.ps1
```

Sau đó mở trình duyệt và truy cập: **http://localhost:8080**

## Kích hoạt Google Sign-In thật (OAuth 2.0)

1. Truy cập [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Tạo **OAuth 2.0 Client ID** (loại *Web application*).
3. Thêm `http://localhost:8080` (hoặc tên miền deploy của bạn) vào mục **Authorized JavaScript origins**.
4. Sao chép **Client ID** và dán trực tiếp vào nút **Đăng nhập Google → Cấu hình Google Client ID** trên web (hoặc gán vào `APP_CONFIG.GOOGLE_CLIENT_ID` trong `js/config.js`).
