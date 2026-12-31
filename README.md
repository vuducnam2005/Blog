# Vũ Đức Nam: portfolio & blog kỹ thuật bên trong một hố đen 3D

> **Chủ sở hữu:** Vũ Đức Nam (`ducnamdev`)
> **Chuyên môn:** .NET, Spring Boot, NodeJs, ReactJs, ThreeJs
> **Học vấn:** Sinh viên CNTT, Đại học Đại Nam (GPA 3.52 / 4.0)

**Bản đang chạy:** https://blog-tawny-six-59.vercel.app

Trang giới thiệu 6 dự án thực chiến và 5 bài viết kỹ thuật. Phía sau nội dung là một hố đen dựng theo thời gian thực: ánh sáng bị bẻ cong bằng ray-marching, đĩa bồi tụ có hiệu ứng Doppler, một ngôi sao đang bị xé và hàng nghìn hạt bị hút vào.

## Tương tác

| Thao tác | Kết quả |
| --- | --- |
| Lăn chuột / vuốt xuống | Camera lao vào gần hố đen; lăn lên thì lùi ra xa |
| Di chuột hoặc chạm | Thả photon, chúng xoắn vào chân trời sự kiện |
| Nhấp đúp / chạm đúp | Sóng hấp dẫn, và ném một hành tinh vào từ đúng điểm đó |
| Không làm gì | Cứ khoảng 25 giây lại có một hành tinh bị hút vào, kéo giãn, nứt ra rồi nổ tung |
| Nút **Ẩn thông tin** | Ẩn toàn bộ chữ, chỉ còn vũ trụ; vẫn cuộn để lao vào và nhấp đúp để ném hành tinh. Bấm lại hoặc nhấn Esc để hiện lại |
| Nút **Âm thanh** | Mặc định bật, to dần theo cú lao. Trình duyệt chặn tự phát nên tiếng bắt đầu ở lần bấm, chạm hoặc nhấn phím đầu tiên; ai đã tắt thì lần sau vẫn tắt |
| Mở một bài viết | Bảng đọc trượt lên, WebGL dừng hẳn; vuốt xuống để đóng |

## Chạy trên máy

Cần Node.js 20 trở lên.

```bash
cd frontend
npm install
npm run dev
```

```bash
npm run build     # kiểm tra kiểu rồi build ra frontend/dist
npm run preview   # chạy thử bản build
```

Thêm `?tier=eco`, `?tier=pro` hoặc `?tier=ultra` vào địa chỉ để ép mức đồ họa. Bình thường trang tự chọn theo thiết bị và tự hạ độ phân giải khi khung hình bị chậm.

## Cấu trúc

```
frontend/
├── asset/avt.jpg        # Ảnh gốc, không đưa lên web
├── public/media/        # Ảnh đại diện đã nén, favicon
├── src/
│   ├── data/            # Toàn bộ nội dung: hồ sơ, kỹ năng, dự án, bài viết. Sửa chữ ở đây
│   ├── ui/              # Khung HTML và tương tác giao diện
│   ├── styles/          # CSS
│   ├── engine/          # Camera, hạt, hậu kỳ, chọn mức đồ họa
│   │   └── shaders/     # GLSL
│   └── audio/           # Âm thanh tổng hợp bằng Web Audio, không dùng file nhạc
└── vite.config.ts       # Dựng sẵn HTML lúc build
backend/                 # Dành cho phần mở rộng sau này
```

Muốn thêm bài viết hoặc dự án, chỉ cần thêm một mục vào `src/data/articles.ts` hoặc `src/data/projects.ts`. Mỗi bài viết chọn màu và hình minh họa bằng trường `look`; các hình nằm ở `src/ui/article-art.ts`.

## Deploy

Vercel tự build và đưa lên mỗi khi có commit mới trên nhánh `main` (thư mục gốc là `frontend/`).

## Liên hệ

- **Email:** vuducnam12345678@gmail.com
- **Hotline / Zalo:** 0362 183 511
- **GitHub:** [vuducnam2005](https://github.com/vuducnam2005)
- **Facebook:** [Vũ Đức Nam](https://www.facebook.com/ucnam.382441)
