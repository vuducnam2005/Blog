/** The whole page as HTML. Runs at build time only (see vite.config.ts). */
import { articles, articlesIntro } from '../data/articles';
import { awards, milestones } from '../data/journey';
import { about, contact, profile as me, stats } from '../data/profile';
import { filters, flagship, flagshipMail, type Project, projects, projectsIntro } from '../data/projects';
import { skills, skillsIntro } from '../data/skills';
import { articleArt } from './article-art';
import { icon, type IconName } from './icons';
import { keepCodes } from './text';

const esc = (s: string) => keepCodes(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const each = <T>(list: readonly T[], f: (item: T, i: number) => string) => list.map(f).join('');
const pills = (list: readonly string[], cls = '') =>
  `<ul class="pills ${cls}">${each(list, (t) => `<li>${esc(t)}</li>`)}</ul>`;
const out = (url: string, label: string, cls: string) =>
  `<a class="${cls}" href="${url}" target="_blank" rel="noopener">${label}${icon('external', 17)}</a>`;

const avatar = (size: 128 | 320, cls: string, eager = false) =>
  `<img class="avatar ${cls}" src="/media/avt-${size}.webp" width="${size}" height="${size * 1.5}" alt="Ảnh chân dung ${me.name}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

interface Link {
  id: string;
  label: string;
  icon?: IconName;
}
// Entries without an icon appear in the desktop bar only.
const links: Link[] = [
  { id: 'vu-tru', label: 'Vũ trụ', icon: 'hole' },
  { id: 'ho-so', label: 'Hồ sơ', icon: 'person' },
  { id: 'ky-nang', label: 'Kỹ năng', icon: 'stack' },
  { id: 'hanh-trinh', label: 'Hành trình' },
  { id: 'du-an', label: 'Dự án', icon: 'folder' },
  { id: 'blog', label: 'Blog', icon: 'article' },
  { id: 'lien-he', label: 'Liên hệ', icon: 'mail' },
];

const soundButton = (cls: string, text = '') =>
  `<button type="button" class="sound ${cls}" data-sound aria-pressed="false" aria-label="Âm thanh vũ trụ">${icon('mute', 21)}${icon('sound', 21)}${text}</button>`;

const gazeButton = () =>
  `<button type="button" class="gaze" data-gaze aria-label="Ẩn thông tin" title="Ẩn thông tin">${icon('eyeOff', 20)}<span>Ẩn thông tin</span></button>`;

const topbar = () => `
<header class="topbar">
  <a class="brand" href="#vu-tru">${avatar(128, 'avatar-sm', true)}<span><b>${me.name}</b><small>${me.handle}</small></span></a>
  <nav aria-label="Các mục">${each(links, (l) => `<a href="#${l.id}" data-nav="${l.id}">${l.label}</a>`)}${gazeButton()}</nav>
  <div class="topbar-end">
    ${soundButton('btn btn-ghost btn-sm', '<span>Âm thanh</span>')}
    <a class="btn btn-ghost btn-sm" href="${me.emailHref}">Gửi email</a>
  </div>
</header>`;

const dock = () => `
<div class="dockbar">
<nav class="dock" aria-label="Các mục">
  <span class="dock-mark" aria-hidden="true"></span>
  ${each(links.filter((l) => l.icon), (l) => `<a href="#${l.id}" data-nav="${l.id}">${icon(l.icon!, 21)}<span>${l.label}</span></a>`)}
</nav>
${gazeButton()}
${soundButton('sound-round')}
</div>`;

const hero = () => `
<section class="hero" id="vu-tru" data-chapter>
  <div class="hero-top">
    <p class="status"><i aria-hidden="true"></i>${me.status}</p>
    <h1>VŨ ĐỨC NAM</h1>
    <p class="role">${esc(me.role)}</p>
  </div>
  <div class="hero-window" data-space>
    <p class="hint"><span class="on-touch">Chạm để bật tiếng, chạm đúp để ném hành tinh</span><span class="on-mouse">Di chuột để thả photon, nhấp đúp để ném một hành tinh vào hố đen, lăn chuột để lao vào gần</span></p>
  </div>
  <div class="hero-card glass">
    <div class="id">
      ${avatar(320, 'avatar-id', true)}
      <div>
        <p class="id-school">${me.school}</p>
        <p class="id-sub">${me.faculty}</p>
        <p class="id-gpa"><b>GPA ${me.gpa}</b> / ${me.gpaScale}</p>
      </div>
    </div>
    ${pills(me.coreStack, 'pills-core')}
    <div class="actions">
      <a class="btn btn-solid" href="#du-an">Xem 6 dự án</a>
      <a class="btn btn-ghost" href="#lien-he">Liên hệ ngay</a>
    </div>
  </div>
</section>`;

const profile = () => {
  const [gpa, years, count, prize] = stats;
  const cell = (label: string, value: string, cls = '') =>
    `<div class="cell ${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  return `
<section class="section" id="ho-so" data-chapter>
  <div class="split">
    <div class="head">
      <h2>${esc(about.title)}</h2>
      <p class="lead">${about.lead}</p>
      <p>${about.body}</p>
      <figure class="motto">
        ${avatar(128, 'avatar-md')}
        <div><blockquote><p>${me.quote}</p><p>${me.motto}</p></blockquote><figcaption>${me.name} (@${me.handle})</figcaption></div>
      </figure>
    </div>
    <dl class="bento glass reveal">
      <div class="cell cell-wide cell-gpa">
        <dt>${gpa!.label}</dt>
        <dd><strong class="figure tone-doppler">${gpa!.value}</strong> / ${me.gpaScale}<span>${me.gpaNote}</span></dd>
        <dd class="gauge" aria-hidden="true"><i style="--v:${Number(me.gpa) / Number(me.gpaScale)}"></i></dd>
      </div>
      ${cell(years!.label, `<strong class="figure">${years!.value}</strong>`)}
      ${cell(count!.label, `<strong class="figure">${count!.value}</strong>`)}
      ${cell(prize!.label, `<strong class="figure tone-amber">${prize!.value}</strong>`)}
      ${cell('Điện thoại &amp; Zalo', `<a href="${me.phoneHref}">${me.phone}</a>`)}
      ${cell('Email', `<a href="${me.emailHref}">${me.email}</a><span>${me.emailNote}</span>`, 'cell-wide')}
      ${cell('Quê quán &amp; cư trú', me.location, 'cell-wide')}
      ${cell('Định hướng', esc(me.direction), 'cell-wide')}
    </dl>
  </div>
</section>`;
};

const skillSection = () => `
<section class="section" id="ky-nang" data-chapter>
  <div class="head">
    <h2>${skillsIntro.title}</h2>
    <p>${skillsIntro.body}</p>
  </div>
  <div class="skills">
    ${each(skills, (g) => `
    <article class="card glass reveal tone-${g.tone}">
      <header><span class="badge-icon">${icon(g.icon, 24)}</span><div><h3>${esc(g.title)}</h3><p>${esc(g.kind)}</p></div></header>
      <p>${esc(g.summary)}</p>
      <ul class="pills">${each(g.core, (t) => `<li class="hot">${esc(t)}</li>`)}${each(g.others, (t) => `<li>${esc(t)}</li>`)}</ul>
    </article>`)}
  </div>
</section>`;

const journey = () => `
<section class="section" id="hanh-trinh" data-chapter>
  <div class="split split-even">
    <div>
      <div class="head"><h2>Hành trình thực chiến</h2></div>
      <ol class="timeline glass reveal">
        ${each(milestones, (m) => `
        <li><p class="when"><b>${m.when}</b> ${m.kind}</p><h3>${m.title}</h3><p>${esc(m.body)}</p></li>`)}
      </ol>
    </div>
    <div>
      <div class="head"><h2>Chứng chỉ &amp; giải thưởng</h2></div>
      <ul class="awards glass reveal">
        ${each(awards, (a) => `
        <li><span class="badge-icon">${icon(a.icon, 24)}</span><div><h3>${a.title}</h3><p>${esc(a.body)}</p></div></li>`)}
      </ul>
    </div>
  </div>
</section>`;

const projectCard = (p: Project) => `
<article class="card project glass reveal" data-tags="${p.tags.join(' ')}">
  <p class="context">${esc(p.context)}</p>
  <h3>${esc(p.title)}</h3>
  <p>${esc(p.body)}</p>
  ${pills(p.stack)}
  ${out(p.url, 'Xem mã nguồn GitHub', 'btn btn-ghost')}
</article>`;

const projectSection = () => {
  const all = [flagship, ...projects];
  const count = (id: string) => (id === 'all' ? all.length : all.filter((p) => (p.tags as string[]).includes(id)).length);
  return `
<section class="section" id="du-an" data-chapter>
  <div class="head">
    <h2>${projectsIntro.title}</h2>
    <p>${projectsIntro.body}</p>
  </div>
  <div class="filters" role="group" aria-label="Lọc dự án">
    ${each(filters, (f) => `<button type="button" data-filter="${f.id}" aria-pressed="${f.id === 'all'}">${esc(f.label)} <span>(${count(f.id)})</span></button>`)}
  </div>
  <div class="projects" data-view="all">
    <article class="card flagship glass reveal" data-tags="${flagship.tags.join(' ')}">
      <p class="context">${icon('trophy', 20)}${flagship.context}</p>
      <h3>${flagship.title}</h3>
      <p class="lead">${esc(flagship.summary)}</p>
      <p>${flagship.body}</p>
      ${pills(flagship.stack)}
      <div class="actions">
        ${out(flagship.url, 'Khám phá trên GitHub', 'btn btn-solid')}
        <a class="btn btn-ghost" href="${flagshipMail}">Trao đổi về đề tài</a>
      </div>
    </article>
    ${each(projects, projectCard)}
  </div>
</section>`;
};

const blog = () => `
<section class="section" id="blog" data-chapter>
  <div class="head">
    <h2>${articlesIntro.title}</h2>
    <p>${articlesIntro.body}</p>
  </div>
  <ul class="articles">
    ${each(articles, (a, i) => `
    <li class="reveal look-${a.look}"><button type="button" class="glass" data-article="${i}" aria-haspopup="dialog">
      <span class="a-art" aria-hidden="true">${articleArt(a.look)}</span>
      <span class="a-topic">${esc(a.topic)}</span>
      <span class="a-title">${esc(a.title)}</span>
      <span class="a-sum">${esc(a.summary)}</span>
      <span class="a-foot"><span>${a.minutes} phút đọc</span><b>Đọc bài</b></span>
    </button></li>`)}
  </ul>
</section>`;

const contactSection = () => `
<section class="section contact" id="lien-he" data-chapter>
  <div class="head">
    <h2>${contact.title}</h2>
    <p>${contact.body}</p>
  </div>
  <div class="hub glass reveal">
    <a class="hub-main" href="${me.emailHref}">${icon('mail', 24)}<span><small>Email cá nhân</small>${me.email}</span></a>
    <a class="hub-main" href="${me.phoneHref}">${icon('phone', 24)}<span><small>Hotline / Zalo trực tiếp</small>${me.phone}</span></a>
    <p class="hub-note">${me.school}, GPA ${me.gpa} / ${me.gpaScale}. ${me.location}.</p>
    <div class="actions">
      <a class="btn btn-solid" href="${me.emailHref}">Gửi email</a>
      <a class="btn btn-ghost" href="${me.phoneHref}">Gọi / nhắn Zalo</a>
    </div>
    <div class="social">
      ${out(me.github, 'GitHub', 'link')}${out(me.facebook, 'Facebook', 'link')}${out(me.instagram, 'Instagram', 'link')}
    </div>
  </div>
  <footer class="foot">
    <p>Sát chân trời sự kiện, thời gian trong mô phỏng này chỉ còn trôi ở tốc độ 0,28 lần.</p>
    <p>© 2026 ${me.name} (${me.handle}), Phú Thọ / Hà Nội</p>
  </footer>
</section>`;

const reader = () => `
<dialog class="reader" aria-labelledby="reader-title">
  <div class="sheet">
    <div class="sheet-bar" data-drag>
      <span class="grip" aria-hidden="true"></span>
      <p class="sheet-tag"></p>
      <button type="button" class="sheet-close" aria-label="Đóng bài viết">${icon('close', 22)}</button>
      <span class="sheet-progress" aria-hidden="true"><i></i></span>
    </div>
    <div class="sheet-body" tabindex="0">
      <article>
        <h2 id="reader-title"></h2>
        <div class="byline">${avatar(128, 'avatar-sm')}<p><b>${me.name} (${me.handle})</b><span>Sinh viên CNTT, ĐH Đại Nam</span></p></div>
        <div class="prose"></div>
      </article>
    </div>
  </div>
</dialog>`;

export const renderPage = (): string => `
<canvas id="space" aria-hidden="true"></canvas>
<a class="skip" href="#ho-so">Bỏ qua phần mở đầu</a>
${topbar()}
<main>
${hero()}
${profile()}
${skillSection()}
${journey()}
${projectSection()}
${blog()}
${contactSection()}
</main>
${dock()}
${reader()}`;
