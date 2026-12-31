export interface Milestone {
  when: string;
  kind: string;
  title: string;
  body: string;
}

export const milestones: Milestone[] = [
  {
    when: '2025',
    kind: 'Đồ án thực hành',
    title: 'Vai trò FullStack Developer',
    body: 'Nghiên cứu chuyên sâu về Flutter, SQLite, SQL Server và phát triển ứng dụng di động cho hệ điều hành Android.',
  },
  {
    when: '2024',
    kind: 'Đồ án thực hành',
    title: 'Dự án Quản Lý Khóa Học Online',
    body: 'Thiết kế và phát triển toàn bộ hệ thống Backend cho Web Quản lý khóa học, tích hợp RESTful API và CSDL SQL Server.',
  },
  {
    when: '2023 — Hiện tại',
    kind: 'Đại học Đại Nam',
    title: 'Sinh viên Công Nghệ Thông Tin',
    body: 'Khoa CNTT - Đại học Đại Nam. Nghiên cứu chuyên sâu về Kiến trúc phần mềm, Cấu trúc dữ liệu & giải thuật. Trọng tâm vào lập trình Backend (.NET, Spring Boot, NodeJs) và Giao diện hiện đại (ReactJs, ThreeJs).',
  },
];

export interface Award {
  title: string;
  body: string;
  icon: 'trophy' | 'certificate' | 'cap';
}

export const awards: Award[] = [
  {
    title: 'Giải Nhì — Tài Năng Lập Trình Khoa CNTT',
    body: 'Cuộc thi Tài năng Lập trình cơ bản Khoa CNTT ĐH Đại Nam. Thiết kế giải thuật tối ưu với C/C++ và Python.',
    icon: 'trophy',
  },
  {
    title: 'Chứng Chỉ Gemini University Student',
    body: 'Top sinh viên nổi bật tiếp cận công nghệ học máy (Machine Learning) và ứng dụng trí tuệ nhân tạo Gemini.',
    icon: 'certificate',
  },
  {
    title: 'Học Bổng Xuất Sắc ĐH Đại Nam',
    body: 'Đạt thành tích học tập xuất sắc nhiều kỳ liên tiếp với điểm trung bình GPA 3.52 / 4.0 thuộc Top đầu trường.',
    icon: 'cap',
  },
];
