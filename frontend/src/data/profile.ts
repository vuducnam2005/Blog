export const profile = {
  name: 'Vũ Đức Nam',
  handle: 'ducnamdev',
  status: 'Sẵn sàng nhận việc • Backend Developer Fresher',
  role: 'Kỹ sư lập trình Backend & Hệ thống Web',
  direction: 'Backend Developer Fresher / Systems & FullStack Engineer',
  quote: 'Sinh viên CNTT. Mong muốn phát triển chuyên sâu về hệ thống Backend, Server và REST API.',
  motto: 'Tư duy logic vững chắc, nhiệt huyết và cam kết chất lượng hệ thống cao nhất.',
  school: 'Đại học Đại Nam',
  faculty: 'Khoa CNTT, 2023–2027',
  gpa: '3.52',
  gpaScale: '4.0',
  gpaNote: 'Top sinh viên xuất sắc',
  location: 'Hợp Nhất, Đoan Hùng, Phú Thọ • Hà Nội',
  phone: '0362 183 511',
  phoneHref: 'tel:0362183511',
  email: 'vuducnam12345678@gmail.com',
  emailHref: 'mailto:vuducnam12345678@gmail.com',
  emailNote: 'Phản hồi nhanh trong ngày',
  github: 'https://github.com/vuducnam2005',
  facebook: 'https://www.facebook.com/ucnam.382441',
  instagram: 'https://www.instagram.com/duc_nam205/',
  coreStack: ['.NET', 'Spring Boot', 'NodeJs', 'ReactJs', 'ThreeJs'],
} as const;

export const about = {
  title: 'Kiến\u00a0trúc vững\u00a0vàng từ thuật\u00a0toán & tư\u00a0duy hệ\u00a0thống.',
  lead: 'Tôi là một Backend Developer (Fresher) nhiệt huyết với đam mê tạo ra các hệ thống web tối ưu, an toàn và ổn định cao.',
  body: 'Hiện đang theo học ngành CNTT tại <strong>Đại học Đại Nam (2023–2027)</strong> với thành tích GPA xuất sắc <strong>3.52 / 4.0</strong>, tôi tập trung chuyên sâu vào <strong>.NET, Spring Boot, NodeJs, ReactJs và ThreeJs</strong>. Mục tiêu của tôi là xây dựng các giải pháp kiến trúc hệ thống hiện đại, tối ưu hiệu năng cao và trải nghiệm tương tác 3D WebGL đột phá.',
} as const;

export interface Stat {
  value: string;
  label: string;
  tone: 'doppler' | 'plain' | 'amber';
}

export const stats: Stat[] = [
  { value: '3.52', label: 'GPA ĐH Đại Nam', tone: 'doppler' },
  { value: '3+ Năm', label: 'Mài dũa code', tone: 'plain' },
  { value: '10+', label: 'Dự án thực chiến', tone: 'plain' },
  { value: 'Giải Nhì', label: 'Tài năng Lập trình CNTT', tone: 'amber' },
];

export const contact = {
  title: 'Hãy cùng\u00a0nhau tạo\u00a0nên hệ\u00a0thống vượt\u00a0trội!',
  body: 'Tôi luôn sẵn sàng đón nhận các cơ hội nghề nghiệp <strong>Backend Developer (Fresher) / FullStack Developer</strong>, các dự án phần mềm mới hoặc cùng trao đổi chuyên môn. Hãy kết nối với tôi ngay hôm nay!',
} as const;
