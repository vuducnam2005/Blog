export type ProjectTag = 'backend' | 'ai' | 'security';

export interface Project {
  title: string;
  context: string;
  body: string;
  stack: string[];
  tags: ProjectTag[];
  url: string;
}

export const projectsIntro = {
  title: '6\u00a0dự\u00a0án thực\u00a0tế đã triển\u00a0khai',
  body: 'Mỗi dự án đều tập trung giải quyết bài toán nghiệp vụ chuyên sâu: từ hệ thống Business Intelligence AI, tài chính cá nhân Flutter, mật mã học RSA đến thương mại điện tử C# .NET.',
} as const;

export const flagship: Project & { summary: string } = {
  title:
    'Xây dựng hệ thống Web Business Intelligence tích hợp AI hỗ trợ phân tích và ra quyết định trong hoạt động bán lẻ',
  context: 'Đề tài trọng điểm, Capstone Research 2025',
  summary:
    'Hệ thống phân tích dữ liệu bán lẻ thông minh ứng dụng Machine Learning / AI: Tự động hóa báo cáo chỉ số KPI, dự báo nhu cầu thị trường, phân tích hành vi mua sắm và tối ưu hóa quyết định kinh doanh.',
  body: 'Nghiên cứu và triển khai nền tảng Web Business Intelligence (BI) toàn diện dành riêng cho ngành bán lẻ. Tích hợp các thuật toán Trí tuệ nhân tạo (AI) và Học máy (Machine Learning) nhằm tự động xử lý chuỗi dữ liệu lớn (Big Data), dự báo biến động cung - cầu, phân tích chuyên sâu hành vi khách hàng và trực quan hóa Dashboard đa chiều thời gian thực (Real-time Analytics), giúp các nhà quản trị đưa ra quyết định kinh doanh chuẩn xác và kịp thời.',
  stack: [
    'Business Intelligence (BI)',
    'AI & Machine Learning',
    'Decision Support System (DSS)',
    'Retail Analytics',
    'Python & C# .NET',
    'SQL Server & Data Warehouse',
    'Interactive Dashboard',
  ],
  tags: ['ai', 'backend'],
  url: 'https://github.com/vuducnam2005',
};

export const flagshipMail =
  'mailto:vuducnam12345678@gmail.com?subject=' +
  encodeURIComponent('Trao đổi về Đề tài Business Intelligence & AI');

export const projects: Project[] = [
  {
    title: 'One More Coin (Quản Lý Chi Tiêu AI)',
    context: 'AI & Mobile, 2025',
    body: 'Ứng dụng di động quản lý tài chính cá nhân bằng Flutter và CSDL SQLite. Tích hợp AI tự động phân loại giao dịch, phân tích xu hướng tiêu dùng và đưa ra gợi ý tiết kiệm thông minh.',
    stack: ['Flutter', 'Dart', 'SQLite', 'AI Integration'],
    tags: ['ai'],
    url: 'https://github.com/vuducnam2005/One_more_coin',
  },
  {
    title: 'Xác Thực Chữ Ký Số An Toàn',
    context: 'Bảo mật, 2024',
    body: 'Hệ thống Web bảo mật cho phép tải lên, tạo và xác minh chữ ký điện tử trên file văn bản. Tích hợp mã hóa phi đối xứng RSA-2048 và hàm băm SHA-256 đảm bảo toàn vẹn tài liệu số tuyệt đối.',
    stack: ['Python Flask', 'RSA-2048', 'SHA-256', 'JavaScript'],
    tags: ['security'],
    url: 'https://github.com/vuducnam2005/xac_thuc_chu_ky_so_an_toan',
  },
  {
    title: 'Chat Âm Thanh Bảo Mật E2EE',
    context: 'Real-time Voice, 2024',
    body: 'Nền tảng đàm thoại âm thanh Real-time bảo mật cao. Mã hóa lưu lượng Voice với chuẩn DES-CBC và giao thức xác thực danh tính RSA ngăn chặn triệt để tấn công nghe lén Man-in-the-Middle.',
    stack: ['Python', 'DES-CBC', 'RSA E2EE', 'JavaScript'],
    tags: ['security'],
    url: 'https://github.com/vuducnam2005/chat_am_thanh_bao_mat_DES_RSA',
  },
  {
    title: 'Hệ Thống Quản Lý Khóa Học Online',
    context: 'FullStack Web, 2024',
    body: 'Hệ thống Web FullStack quản lý hơn 300+ User và 60 Module bài học online. Đảm nhận FullStack, kết nối học viên với nhau qua diễn đàn nhúng và thiết kế Module thanh toán & tự chấm điểm online.',
    stack: ['PHP', 'JavaScript', 'HTML/CSS', 'SQL Server'],
    tags: ['backend'],
    url: 'https://github.com/vuducnam2005/QLKH_online.git',
  },
  {
    title: 'Website Bán Điện Thoại Di Động',
    context: 'C# .NET Backend, 2024',
    body: 'Nền tảng TMĐT quản lý hơn 80 thiết bị công nghệ. Phát triển bằng kiến trúc Backend C#. Luồng tương tác bao gồm giỏ hàng, thanh toán online, phát hành hóa đơn và trích xuất số liệu doanh thu Analytics.',
    stack: ['C# .NET', 'REST API', 'SQL Server', 'Analytics'],
    tags: ['backend'],
    url: 'https://github.com/vuducnam2005/ban_dien_thoai.git',
  },
];

export const filters: { id: ProjectTag | 'all'; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'backend', label: 'Backend & .NET' },
  { id: 'ai', label: 'AI & BI' },
  { id: 'security', label: 'Bảo mật & Mật mã' },
];
