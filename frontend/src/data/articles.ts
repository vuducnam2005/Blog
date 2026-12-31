/** Colour and drawing of the card, see ui/article-art.ts. */
export type ArticleLook = 'layers' | 'bits' | 'voice' | 'forecast' | 'index';

export interface Article {
  look: ArticleLook;
  /** Shown in the list. */
  title: string;
  summary: string;
  topic: string;
  minutes: number;
  /** Shown at the top of the reader. */
  fullTitle: string;
  tag: string;
  /** Trusted, hand-written HTML. */
  body: string;
}

export const articlesIntro = {
  title: '5 bài viết chuyên sâu',
  body: 'Bấm vào bất kỳ bài viết nào bên dưới để mở giao diện đọc trực tiếp. Chia sẻ kinh nghiệm thực tế về kiến trúc C# .NET, mật mã học RSA và tối ưu cơ sở dữ liệu.',
} as const;

export const articles: Article[] = [
  {
    title: 'Kiến trúc Backend với C# .NET 9 & RESTful API',
    summary:
      'Xây dựng hệ thống REST API chuẩn Clean Architecture, tích hợp Entity Framework Core và tối ưu hiệu năng xử lý hàng nghìn request/giây.',
    topic: 'C# .NET 9',
    minutes: 14,
    look: 'layers',
    fullTitle: 'Kiến trúc Backend với C# .NET 9 & RESTful API',
    tag: 'C# / .NET 9 • Clean Architecture',
    body: `
<h3>1. Tổng quan &amp; Triết lý Thiết kế</h3>
<p>Trong quá trình phát triển ứng dụng phân tán, việc tổ chức mã nguồn theo <strong>Clean Architecture</strong> kết hợp với <strong>CQRS (Command Query Responsibility Segregation)</strong> là giải pháp tối ưu để tách biệt hoàn toàn nghiệp vụ cốt lõi (Domain Logic) khỏi các tầng phụ thuộc như Database hay UI.</p>

<h3>2. Cấu trúc Solution chuẩn .NET 9</h3>
<ul>
  <li><code>Core / Domain</code>: Thực thể (Entities), Value Objects, Domain Events, Domain Exceptions.</li>
  <li><code>Core / Application</code>: DTOs, Mappings, Interfaces cho Repository, Use Cases, CQRS Handlers (MediatR).</li>
  <li><code>Infrastructure</code>: DbContext (Entity Framework Core), Redis Cache Service, Email Sender, External APIs.</li>
  <li><code>Presentation / WebAPI</code>: Minimal APIs hoặc Controllers, Middlewares (Global Exception, JWT Auth, Rate Limiting).</li>
</ul>

<h3>3. Tối ưu Hiệu năng &amp; Connection Pooling</h3>
<p>Sử dụng <code>AsNoTracking()</code> cho các truy vấn chỉ đọc (read-only queries) và <code>IDbContextFactory</code> để tránh nút thắt cổ chai kết nối đồng thời. Đồng thời cấu hình Connection Resiliency với Polly để tự động thử lại khi gặp lỗi mạng tạm thời.</p>
`,
  },
  {
    title: 'Ứng dụng Mật mã học RSA-2048 & SHA-256 trong Bảo Mật Số',
    summary:
      'Nguyên lý mã hóa bất đối xứng, kỹ thuật ký số trên văn bản file và kiểm tra tính toàn vẹn dữ liệu chống can thiệp trái phép.',
    topic: 'An toàn thông tin',
    minutes: 18,
    look: 'bits',
    fullTitle: 'Ứng dụng Mật mã học RSA-2048 & SHA-256 trong Xác thực Số',
    tag: 'Cybersecurity • Cryptography',
    body: `
<h3>1. Bài toán Toàn vẹn Dữ liệu Số</h3>
<p>Khi truyền tải các văn bản, hợp đồng điện tử qua môi trường Internet công cộng, việc chứng minh văn bản không bị sửa đổi (Integrity) và xác định đúng danh tính người gửi (Authenticity, Non-repudiation) là sống còn.</p>

<h3>2. Cơ chế Hoạt động của Chữ Ký Số</h3>
<ol>
  <li><strong>Bước 1 - Tạo Hash:</strong> Văn bản đầu vào được đưa qua hàm băm <code>SHA-256</code> để tạo ra một chuỗi Digest 256-bit duy nhất.</li>
  <li><strong>Bước 2 - Ký (Signing):</strong> Khối Digest được mã hóa bằng <strong>Private Key (RSA-2048)</strong> của người gửi để tạo ra Chữ ký số (Digital Signature).</li>
  <li><strong>Bước 3 - Xác thực (Verifying):</strong> Người nhận sử dụng <strong>Public Key</strong> của người gửi để giải mã chữ ký, so sánh kết quả với Hash của văn bản nhận được. Nếu khớp 100%, tài liệu hoàn toàn nguyên vẹn.</li>
</ol>

<h3>3. Triển khai trong Dự án Thực tế</h3>
<p>Dự án <em>Nền tảng Xác thực Chữ ký số</em> tôi xây dựng bằng Python Flask, thư viện <code>cryptography</code> và JavaScript client-side đã bảo vệ an toàn cho hàng trăm tài liệu kỹ thuật số mà không làm lộ khóa bí mật.</p>
`,
  },
  {
    title: 'Voice Chat Real-time mã hóa E2EE chống nghe lén MitM',
    summary:
      'Thiết lập đường truyền âm thanh trực tiếp với chuẩn mã hóa DES-CBC, kết hợp giao thức trao đổi khóa RSA bảo mật tuyệt đối.',
    topic: 'Real-time & Crypto',
    minutes: 21,
    look: 'voice',
    fullTitle: 'Xây dựng Voice Chat Real-time mã hóa E2EE chống nghe lén MitM',
    tag: 'Real-time • E2EE Encryption',
    body: `
<h3>1. Thách thức trong Đàm thoại Thời gian thực</h3>
<p>Mã hóa dữ liệu luồng âm thanh (Voice Streaming) đòi hỏi độ trễ cực thấp (&lt; 50ms) để không gây giật lag cuộc gọi, đồng thời phải đảm bảo ngay cả Server trung gian cũng không thể giải mã nội dung cuộc trò chuyện (End-to-End Encryption).</p>

<h3>2. Kiến trúc Kết hợp (Hybrid Encryption)</h3>
<ul>
  <li><strong>Xác thực &amp; Trao đổi Khóa:</strong> Sử dụng thuật toán bất đối xứng <strong>RSA</strong> để xác minh danh tính hai bên tham gia và trao đổi Session Key an toàn.</li>
  <li><strong>Mã hóa Luồng Âm thanh:</strong> Sử dụng thuật toán đối xứng <strong>DES-CBC</strong> với Session Key để mã hóa các gói tin âm thanh nhị phân (Audio Buffers) với tốc độ xử lý phần cứng tính bằng micro-giây.</li>
</ul>

<h3>3. Kết quả Thử nghiệm</h3>
<p>Hệ thống ngăn chặn hoàn toàn các kỹ thuật Packet Sniffing (Wireshark) và tấn công Man-in-the-Middle (MitM) trên mạng nội bộ LAN và Internet công cộng.</p>
`,
  },
  {
    title: 'Tích hợp Trí tuệ Nhân tạo (AI) vào Ứng dụng Tài chính với Flutter',
    summary:
      'Phân loại giao dịch tài chính tự động, xây dựng mô hình dự báo chi tiêu thông minh trên nền tảng di động và CSDL SQLite.',
    topic: 'AI & Mobile',
    minutes: 17,
    look: 'forecast',
    fullTitle: 'Tích hợp Trí tuệ Nhân tạo (AI) vào Ứng dụng Tài chính với Flutter',
    tag: 'AI Integration • Mobile Dev',
    body: `
<h3>1. Ý tưởng Đằng sau Dự án One More Coin</h3>
<p>Quản lý tài chính cá nhân thường nhàm chán vì người dùng phải nhập tay từng danh mục chi tiêu. Bằng cách tích hợp mô hình AI ngôn ngữ và phân loại dữ liệu, ứng dụng tự động nhận diện hóa đơn, phân loại khoản chi và đưa ra cảnh báo thâm hụt ngân sách thông minh.</p>

<h3>2. Kiến trúc Ứng dụng Flutter &amp; SQLite</h3>
<p>Dữ liệu giao dịch được lưu trữ cục bộ (Local First) trong CSDL <code>SQLite</code> để đảm bảo tốc độ mở app tức thì và bảo mật thông tin tài chính người dùng. Module AI hoạt động bất đồng bộ để phân tích thói quen tiêu dùng theo tuần và tháng.</p>
`,
  },
  {
    title: 'Tối ưu hóa Truy vấn Cơ sở Dữ liệu SQL Server & Caching với Redis',
    summary:
      'Kinh nghiệm thiết kế chỉ mục (Indexing), tối ưu Execution Plan và áp dụng Redis Caching giúp giảm tải 80% áp lực cho database.',
    topic: 'Cơ sở dữ liệu',
    minutes: 22,
    look: 'index',
    fullTitle: 'Tối ưu hóa Truy vấn Cơ sở Dữ liệu SQL Server & Caching',
    tag: 'Database • SQL Server & Redis',
    body: `
<h3>1. Phân tích Execution Plan trong SQL Server</h3>
<p>Nhận diện các truy vấn gây <em>Index Scan</em> hoặc <em>Table Scan</em> chiếm dụng 90% CPU. Thay thế bằng <strong>Covering Indexes</strong> (Include Columns) để truy vấn đạt trạng thái <em>Index Seek</em> nhanh nhất.</p>

<h3>2. Áp dụng Chiến lược Cache-Aside Pattern với Redis</h3>
<p>Đối với các bảng danh mục sản phẩm, cấu hình hệ thống hoặc dữ liệu ít thay đổi, áp dụng tầng Redis Cache phía trước SQL Server giúp giảm thời gian phản hồi API từ 180ms xuống chỉ còn 4ms.</p>
`,
  },
];
