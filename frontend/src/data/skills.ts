export interface SkillGroup {
  title: string;
  kind: string;
  summary: string;
  tone: 'amber' | 'doppler' | 'violet';
  icon: 'server' | 'cube' | 'shield';
  core: string[];
  others: string[];
}

export const skillsIntro = {
  title: 'Bộ kỹ\u00a0năng kỹ\u00a0thuật đã tích\u00a0lũy',
  body: 'Trọng tâm vào phát triển hệ thống Backend chịu tải, thiết kế cơ sở dữ liệu quan hệ, tích hợp API bảo mật và trải nghiệm đồ họa WebGL hiện đại.',
} as const;

export const skills: SkillGroup[] = [
  {
    title: 'Backend & Database',
    kind: 'Chuyên môn cốt lõi',
    summary:
      'Thiết kế kiến trúc hệ thống hiện đại, Clean Architecture với .NET, Spring Boot và NodeJs, xây dựng RESTful API và tối ưu hóa CSDL.',
    tone: 'amber',
    icon: 'server',
    core: ['.NET', 'Spring Boot', 'NodeJs'],
    others: ['SQL Server', 'RESTful API', 'Entity Framework', 'PostgreSQL', 'MongoDB'],
  },
  {
    title: 'Frontend & 3D',
    kind: 'Giao diện tương tác',
    summary:
      'Xây dựng giao diện ứng dụng web mượt mà với ReactJs, tối ưu hiệu năng và tích hợp đồ họa ThreeJs WebGL ấn tượng.',
    tone: 'doppler',
    icon: 'cube',
    core: ['ReactJs', 'ThreeJs'],
    others: ['JavaScript / ES6+', 'TypeScript', 'Vite', 'TailwindCSS', 'HTML5 / CSS3'],
  },
  {
    title: 'Bảo mật & Kỹ năng mềm',
    kind: 'An toàn & Tư duy',
    summary:
      'Áp dụng mật mã học hiện đại bảo vệ dữ liệu số, tư duy giải thuật chặt chẽ và khả năng phối hợp nhóm.',
    tone: 'violet',
    icon: 'shield',
    core: ['Mã hóa RSA-2048', 'Hàm băm SHA-256'],
    others: ['Mã hóa DES-CBC', 'Tư duy Logic', 'Đọc hiểu English', 'Làm việc nhóm'],
  },
];
