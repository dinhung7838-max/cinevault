// Cấu hình CineVault — Có thể dán GOOGLE_CLIENT_ID thật của bạn tại đây
// hoặc cấu hình trực tiếp trong giao diện web (nút Đăng nhập Google -> Cấu hình).
export const APP_CONFIG = {
  GOOGLE_CLIENT_ID: '926339183252-t9b144llsenaotth6fhqlcmmcfqvinsv.apps.googleusercontent.com',
  STORAGE_CLIENT_ID_KEY: 'cinevault_google_client_id',
  STORAGE_SESSION_KEY: 'cinevault_user_session',
  DEFAULT_SUB_STYLE: {
    size: 26,
    bottom: 8,
    color: '#ffffff',
    bgAlpha: 0.72,
  },
};

// Các phim mẫu mã nguồn mở (Creative Commons) kèm sẵn phụ đề SONG NGỮ (Việt + Anh)
// Đặt luồng HLS thích ứng băng thông lên đầu để khởi phát tức thì không bị giật lag.
export const DEMO_MOVIES = [
  {
    id: 'demo-tears-of-steel-hls',
    isDemo: true,
    title: 'Tears of Steel (HLS Thích Ứng Nhanh • Song Ngữ)',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/TearsOfSteel.jpg',
    category: 'Khoa học viễn tưởng',
    format: 'HLS',
    addedAt: Date.now() - 86400000 * 3,
    subtitles: [
      {
        id: 'demo-sub-hls-vi',
        name: 'TearsOfSteel.vi.srt',
        label: 'Tiếng Việt',
        lang: 'vi',
        format: 'srt',
        cueCount: 6,
        content: `1
00:00:00,500 --> 00:00:06,500
Chào mừng bạn đến với CineVault — Phim đang phát trực tiếp từ link gốc!

2
00:00:07,000 --> 00:00:13,500
Chế độ Phụ đề Song ngữ (Việt + Anh) đang được bật sẵn ngay trên màn hình.

3
00:00:14,000 --> 00:00:21,000
Bạn có thể nhấn nút "Song ngữ" trên thanh điều khiển để chọn 2 file phụ đề hoặc đảo vị trí trên/dưới.

4
00:00:22,000 --> 00:00:30,000
Luồng HLS (.m3u8) tự động điều chỉnh độ phân giải theo tốc độ mạng để phát mượt nhất.

5
00:00:31,000 --> 00:00:40,000
Nhấn phím [ hoặc ] để đồng bộ độ trễ phụ đề, phím F để xem toàn màn hình.

6
00:00:41,000 --> 00:00:52,000
Đăng nhập Google ở góc trên để lưu toàn bộ link phim và cả 2 tệp phụ đề song ngữ của bạn!
`,
      },
      {
        id: 'demo-sub-hls-en',
        name: 'TearsOfSteel.en.srt',
        label: 'English',
        lang: 'en',
        format: 'srt',
        cueCount: 6,
        content: `1
00:00:00,500 --> 00:00:06,500
Welcome to CineVault — Streaming directly from the original source URL!

2
00:00:07,000 --> 00:00:13,500
Dual Subtitles mode (Vietnamese + English) is active right on screen.

3
00:00:14,000 --> 00:00:21,000
Click the "Song ngữ" button on the player bar to pick two tracks or swap top/bottom positions.

4
00:00:22,000 --> 00:00:30,000
HLS (.m3u8) adaptive streaming automatically matches your network speed for instant playback.

5
00:00:31,000 --> 00:00:40,000
Press [ or ] to adjust subtitle sync offset, and F for Fullscreen with dual captions.

6
00:00:41,000 --> 00:00:52,000
Sign in with Google at the top to permanently save your links and dual subtitle files!
`,
      },
    ],
  },
  {
    id: 'demo-big-buck-bunny',
    isDemo: true,
    title: 'Big Buck Bunny (MP4 Trực Tiếp • Song Ngữ)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg',
    category: 'Hoạt hình',
    format: 'MP4',
    addedAt: Date.now() - 86400000 * 2,
    subtitles: [
      {
        id: 'demo-sub-bbb-vi',
        name: 'BigBuckBunny.vi.srt',
        label: 'Tiếng Việt',
        lang: 'vi',
        format: 'srt',
        cueCount: 5,
        content: `1
00:00:01,000 --> 00:00:06,500
Chào mừng bạn đến với CineVault — Rạp chiếu phim cá nhân chuẩn HD!

2
00:00:07,000 --> 00:00:13,500
Bạn có thể dán bất kỳ link MP4, HLS (.m3u8) nào và tải 2 file phụ đề song ngữ lên.

3
00:00:14,000 --> 00:00:21,000
Nhấn phím [ hoặc ] để căn chỉnh độ trễ phụ đề, phím C để bật/tắt, phím F để toàn màn hình.

4
00:00:22,000 --> 00:00:30,000
Hãy đăng nhập Google ở góc trên để lưu lại phim và phụ đề cho những lần xem sau!

5
00:00:32,000 --> 00:00:42,000
Buổi sáng yên bình trong khu rừng nhỏ — nơi chú thỏ khổng lồ Big Buck Bunny sinh sống.
`,
      },
      {
        id: 'demo-sub-bbb-en',
        name: 'BigBuckBunny.en.srt',
        label: 'English',
        lang: 'en',
        format: 'srt',
        cueCount: 5,
        content: `1
00:00:01,000 --> 00:00:06,500
Welcome to CineVault — Your personal cinema-grade movie player!

2
00:00:07,000 --> 00:00:13,500
Paste any MP4 or HLS (.m3u8) stream URL and upload dual .SRT, .VTT, or .ASS subtitles.

3
00:00:14,000 --> 00:00:21,000
Use [ / ] to fine-tune subtitle sync, C to toggle captions, and F for fullscreen.

4
00:00:22,000 --> 00:00:30,000
Sign in with Google to save your movie links, subtitles, and watch progress!

5
00:00:32,000 --> 00:00:42,000
A peaceful morning in the forest, home to the gentle giant Big Buck Bunny.
`,
      },
    ],
  },
  {
    id: 'demo-sintel',
    isDemo: true,
    title: 'Sintel — Hành Trình Tìm Rồng (MP4 • Song Ngữ)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/Sintel.jpg',
    category: 'Hành động',
    format: 'MP4',
    addedAt: Date.now() - 86400000,
    subtitles: [
      {
        id: 'demo-sub-sintel-vi',
        name: 'Sintel.vi.srt',
        label: 'Tiếng Việt',
        lang: 'vi',
        format: 'srt',
        cueCount: 3,
        content: `1
00:00:01,000 --> 00:00:08,000
Sintel — Phim ngắn hoạt hình 3D mã nguồn mở từ Blender Foundation.

2
00:00:09,000 --> 00:00:17,000
Phim đang phát trực tiếp từ link gốc không qua máy chủ trung gian.

3
00:00:18,000 --> 00:00:28,000
Kéo thả thêm tệp phụ đề .SRT / .VTT / .ASS bất kỳ lúc nào để xem song ngữ.
`,
      },
      {
        id: 'demo-sub-sintel-en',
        name: 'Sintel.en.srt',
        label: 'English',
        lang: 'en',
        format: 'srt',
        cueCount: 3,
        content: `1
00:00:01,000 --> 00:00:08,000
Sintel — An open-source 3D animated short film by the Blender Foundation.

2
00:00:09,000 --> 00:00:17,000
Streaming directly from the original source URL with zero proxy overhead.

3
00:00:18,000 --> 00:00:28,000
Drag and drop any .SRT / .VTT / .ASS files anytime for dual subtitles.
`,
      },
    ],
  },
];

// Nội dung pháp lý & hỗ trợ tiêu chuẩn của một web chiếu phim
export const LEGAL_DOCS = {
  dmca: {
    title: 'Tuyên bố miễn trừ & Chính sách bản quyền (DMCA)',
    html: `
      <h4>1. Vai trò công cụ phát đa phương tiện</h4>
      <p>CineVault là trình phát video cá nhân hoạt động trực tiếp trên trình duyệt web. Chúng tôi <strong>không lưu trữ, không tải lên, không phát sóng và không phân phối</strong> bất kỳ tệp phim hay nội dung có bản quyền nào trên máy chủ công cộng.</p>
      <h4>2. Trách nhiệm người dùng</h4>
      <p>Mọi đường dẫn video và tệp phụ đề do người dùng tự dán hoặc tải lên từ thiết bị cá nhân. Bạn cam kết chỉ sử dụng các nguồn nội dung hợp pháp, thuộc quyền sở hữu của bạn hoặc được phép sử dụng theo luật bản quyền hiện hành.</p>
      <h4>3. Quy trình báo cáo vi phạm (DMCA)</h4>
      <p>Vì CineVault không lưu trữ nội dung phim công khai, các yêu cầu gỡ bỏ liên kết gốc cần được gửi trực tiếp tới nhà cung cấp dịch vụ lưu trữ nguồn video đó.</p>
    `,
  },
  terms: {
    title: 'Điều khoản sử dụng dịch vụ',
    html: `
      <h4>1. Chấp nhận điều khoản</h4>
      <p>Khi sử dụng CineVault, bạn đồng ý sử dụng ứng dụng cho mục đích xem và quản lý bộ sưu tập video cá nhân hợp pháp.</p>
      <h4>2. Quy định độ tuổi &amp; phân loại nội dung</h4>
      <p>Người dùng dưới 13 tuổi cần có sự hướng dẫn của phụ huynh. Không sử dụng trình phát cho nội dung vi phạm pháp luật hoặc trái thuần phong mỹ tục.</p>
      <h4>3. Giới hạn kỹ thuật</h4>
      <p>Khả năng phát của một liên kết phụ thuộc vào máy chủ chứa tệp video đó (băng thông, chứng chỉ HTTPS, chính sách CORS và định dạng codec trình duyệt hỗ trợ như H.264/AAC/VP9/AV1).</p>
    `,
  },
  privacy: {
    title: 'Chính sách bảo mật & Dữ liệu Google',
    html: `
      <h4>1. Dữ liệu chúng tôi lưu trữ</h4>
      <ul>
        <li><strong>Thông tin tài khoản Google:</strong> Tên hiển thị, địa chỉ email và ảnh đại diện (nhận từ Google Identity Services hoặc hồ sơ cục bộ do bạn nhập).</li>
        <li><strong>Dữ liệu thư viện phim:</strong> Danh sách liên kết phim, tên phim, ảnh bìa, mục yêu thích, lịch sử/tiến độ xem và nội dung tệp phụ đề bạn đã tải lên.</li>
      </ul>
      <h4>2. Nơi lưu trữ &amp; Quyền kiểm soát</h4>
      <p>Dữ liệu được lưu riêng theo từng mã tài khoản trong cơ sở dữ liệu <strong>IndexedDB</strong> trên trình duyệt của bạn (không chia sẻ cho bên thứ ba). Bạn có thể <strong>Xuất sao lưu (.json)</strong>, nhập lại ở thiết bị khác hoặc xoá sạch bất cứ lúc nào.</p>
    `,
  },
  cors: {
    title: 'Hướng dẫn dán link phim & khắc phục lỗi không phát được',
    html: `
      <h4>1. Các định dạng liên kết hoạt động tốt nhất</h4>
      <ul>
        <li><strong>Link video trực tiếp:</strong> Kết thúc bằng <code>.mp4</code>, <code>.webm</code>, <code>.ogg</code>, <code>.mov</code>.</li>
        <li><strong>Link streaming HLS:</strong> Kết thúc bằng <code>.m3u8</code> (hỗ trợ chọn độ phân giải 1080p/720p/Auto).</li>
        <li><strong>YouTube:</strong> Dán link <code>youtube.com/watch?v=...</code> hoặc <code>youtu.be/...</code> (phát bằng khung nhúng).</li>
        <li><strong>Tệp trên máy tính:</strong> Dùng nút <em>Mở Video Từ Máy</em> hoặc kéo thả thẳng vào màn hình chiếu.</li>
      </ul>
      <h4>2. Tại sao một số link báo lỗi CORS / Không phát được?</h4>
      <ul>
        <li>Máy chủ nguồn chặn nhúng từ tên miền khác (chính sách <code>CORS</code> hoặc kiểm tra <code>Referer</code>) → Hãy bấm nút <strong>Thử lại không dùng CORS</strong> trên màn hình lỗi.</li>
        <li>Link hết hạn (nhiều trang phim tạo link tạm chỉ sống 1–2 giờ) → Cần lấy lại link mới.</li>
        <li>Tệp <code>.mkv</code> dùng âm thanh AC3/DTS mà trình duyệt chưa hỗ trợ → Nên dùng định dạng MP4 (H.264 + AAC) hoặc WebM.</li>
      </ul>
    `,
  },
};
