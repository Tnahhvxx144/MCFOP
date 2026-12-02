# Chuyển Đổi Nhạc Sang MP3

Ứng dụng web tĩnh (không cần backend) giúp chuyển đổi file `.mp4`, `.m4a` sang `.mp3` chất lượng 320kbps, chạy hoàn toàn trong trình duyệt. Thiết kế dành cho người lớn tuổi chuẩn bị nhạc duyệt văn nghệ.

## Công nghệ
- HTML5 + Tailwind CSS (qua CDN) + Vanilla JavaScript
- Web Audio API (`decodeAudioData`) để đọc file âm thanh/video
- [lamejs](https://github.com/zhuker/lamejs) (qua CDN, có fallback) để mã hóa MP3 320kbps
- Không framework, không bước build, không backend

## Chạy thử trên máy
Chỉ cần mở trực tiếp file `index.html` bằng trình duyệt, hoặc chạy một server tĩnh đơn giản:

```bash
npx serve .
```

## Deploy lên Vercel

### Cách 1: Qua GitHub
1. Đẩy toàn bộ thư mục này lên một repository GitHub.
2. Vào [vercel.com](https://vercel.com) → **New Project** → chọn repository.
3. Vercel tự nhận đây là static site (không cần Build Command, không cần Output Directory).
4. Bấm **Deploy**.

### Cách 2: Qua Vercel CLI
```bash
npm install -g vercel
vercel
```

## Cấu trúc dự án
```
mp3-converter/
├── index.html      # Giao diện chính
├── app.js          # Logic chuyển đổi âm thanh
├── vercel.json      # Cấu hình hosting tĩnh, cache header
├── manifest.json   # PWA manifest
├── icon.svg        # Icon ứng dụng
└── README.md
```

## Lưu ý
- Toàn bộ quá trình xử lý diễn ra trên máy người dùng; không có file nào được gửi lên máy chủ.
- Trình duyệt cần hỗ trợ Web Audio API (Chrome, Edge, Safari, Firefox bản mới đều hỗ trợ).
