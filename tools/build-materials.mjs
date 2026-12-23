// Build six original design-reference sheets (editable SVG + Chromium-rendered PNG).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '02-materials');
fs.mkdirSync(out, { recursive: true });
const pack = JSON.parse(fs.readFileSync(path.join(root, '03-game/src/data/levels.json'), 'utf8'));
const levels = pack.levels;
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const CN = "'Microsoft YaHei','PingFang SC',sans-serif";
const SERIF = "Georgia,'Songti SC','SimSun',serif";
const EN = "'Outfit','Segoe UI',sans-serif";
const C = { ink0: '#020b12', ink1: '#04141d', ink2: '#0a2533', ink3: '#103544', text: '#f4ecdc', muted: '#94aeb3', faint: '#6c878d', gold: '#f4d29a', gold2: '#d8aa63', teal: '#78dfc8', red: '#ff7d7d', green: '#5fe4ab', blue: '#6fc0ff' };
const defs = '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a2b39"/><stop offset="0.5" stop-color="#04141d"/><stop offset="1" stop-color="#020b12"/></linearGradient>' +
  '<radialGradient id="glowG" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#78dfc8" stop-opacity="0.34"/><stop offset="1" stop-color="#78dfc8" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="glowR" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ff7d7d" stop-opacity="0.32"/><stop offset="1" stop-color="#ff7d7d" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="glowB" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#6fc0ff" stop-opacity="0.3"/><stop offset="1" stop-color="#6fc0ff" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe4b8"/><stop offset="1" stop-color="#d8aa63"/></linearGradient>' +
  '<pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" fill="#dcf6f2" fill-opacity="0.09"/></pattern></defs>';
const frame = (body, bg = 'url(#bg)') => '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">' + defs + '<rect width="1200" height="800" fill="' + bg + '"/>' + body + '</svg>';
const tx = (x, y, size, fill, text, extra = '') => '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill + '" ' + extra + '>' + esc(text) + '</text>';
const footer = (mark) => '<line x1="60" y1="752" x2="1140" y2="752" stroke="#dcf6f2" stroke-opacity="0.14"/>' + tx(60, 778, 14, C.faint, mark + '  ·  原创参考素材  ·  Refract Tide  ·  2026-12-23', 'font-family="' + CN + '" letter-spacing="1.5"') + tx(1140, 778, 14, C.faint, 'REFRACT TIDE / REFERENCE', 'font-family="' + EN + '" text-anchor="end" letter-spacing="3"');

// 01 — mood and key art
function mood() {
  const b = '<rect width="1200" height="800" fill="url(#dots)"/>' +
    '<circle cx="905" cy="255" r="310" fill="url(#glowG)"/><circle cx="1015" cy="575" r="260" fill="url(#glowR)"/><circle cx="625" cy="635" r="230" fill="url(#glowB)"/>' +
    '<path d="M0 642 C180 580 300 700 470 642 S760 594 900 652 S1110 700 1200 636 L1200 800 L0 800Z" fill="#031019" fill-opacity="0.78"/>' +
    '<path d="M0 676 C190 620 330 724 520 674 S820 622 980 680 S1120 710 1200 672" fill="none" stroke="#78dfc8" stroke-opacity="0.3" stroke-width="2"/>' +
    '<path d="M0 704 C210 652 360 752 580 702 S850 658 1020 708 S1130 730 1200 704" fill="none" stroke="#f4d29a" stroke-opacity="0.24" stroke-width="2"/>' +
    '<g transform="translate(100 160)"><path d="M55 0 110 55 55 110 0 55Z" fill="none" stroke="#f4d29a" stroke-opacity="0.52" stroke-width="2"/><path d="M55 18 92 55 55 92 18 55Z" fill="none" stroke="#f4d29a" stroke-width="2.2"/><path d="M22 67c13-11 25-11 36 0s21 10 34 0" fill="none" stroke="#f4d29a" stroke-width="3.2" stroke-linecap="round"/><circle cx="55" cy="55" r="4.5" fill="#f4d29a"/></g>' +
    tx(100, 342, 68, C.text, '折光潮汐', 'font-family="' + SERIF + '" font-weight="600" letter-spacing="10"') +
    tx(105, 386, 22, C.gold, 'R E F R A C T   T I D E', 'font-family="' + EN + '" letter-spacing="4"') +
    tx(105, 458, 25, C.text, '把三束光，留在退潮之前。', 'font-family="' + CN + '" letter-spacing="2"') +
    tx(105, 500, 17, C.muted, '深海墨蓝做夜，暖金做灯火；三色光穿过镜面与棱镜，汇成一夜潮汐。', 'font-family="' + CN + '"') +
    '<g transform="translate(660 355)"><circle cx="88" cy="155" r="26" fill="url(#glowR)"/><path d="M88 155 C88 70 152 50 240 50 L430 50" fill="none" stroke="#ff7d7d" stroke-width="5" opacity="0.9"/><path d="M430 50 L520 50" stroke="#ff7d7d" stroke-width="10" opacity="0.18"/><path d="M88 155 L88 192" stroke="#ff7d7d" stroke-width="2" opacity="0.8"/></g>' +
    '<g transform="translate(606 205)"><path d="M116 0 232 116 116 232 0 116Z" fill="#06202b" stroke="#f4d29a" stroke-opacity="0.45" stroke-width="2"/><line x1="38" y1="192" x2="182" y2="40" stroke="#f4d29a" stroke-width="6" stroke-linecap="round"/><path d="M116 116 L250 116" stroke="#78dfc8" stroke-width="4" opacity="0.9"/><path d="M116 116 L116 246" stroke="#f4d29a" stroke-width="3" opacity="0.9"/></g>' +
    '<g transform="translate(546 112)"><path d="M300 0 L432 0" stroke="#f4d29a" stroke-width="5" opacity="0.85"/><circle cx="440" cy="0" r="20" fill="#f4d29a" fill-opacity="0.15"/><circle cx="440" cy="0" r="9" fill="#f4d29a"/></g>' +
    tx(905, 236, 16, C.faint, 'M O O D   /   K E Y   A R T', 'font-family="' + EN + '" text-anchor="middle" letter-spacing="4"') +
    '<g transform="translate(920 430)"><path d="M0 0 L70 0 L105 35 L70 70 L0 70 L-35 35Z" fill="#0b3442" stroke="#6fc0ff" stroke-opacity="0.55" stroke-width="2"/><path d="M0 35 L105 35" stroke="#6fc0ff" stroke-width="4"/><path d="M70 35 L70 105" stroke="#f4d29a" stroke-width="3"/><circle cx="70" cy="105" r="9" fill="#6fc0ff" fill-opacity="0.2"/></g>' +
    footer('M01 · 情绪板 / 视觉基调');
  return frame(b);
}

// 02 — palette and typography
function palette() {
  const sw = [['深海墨', '#020b12', C.ink0], ['海沟蓝', '#103544', C.ink3], ['暖金', '#f4d29a', C.gold], ['潮青', '#78dfc8', C.teal], ['灯红', '#ff7d7d', C.red], ['灯绿', '#5fe4ab', C.green], ['灯蓝', '#6fc0ff', C.blue], ['纸白', '#f4ecdc', C.text]];
  let b = '<rect width="1200" height="800" fill="url(#dots)"/>' + tx(60, 84, 43, C.text, '视觉系统', 'font-family="' + SERIF + '" font-weight="600" letter-spacing="4"') + tx(64, 119, 15, C.faint, 'P A L E T T E   /   T Y P O G R A P H Y   /   T O N E', 'font-family="' + EN + '" letter-spacing="3"') + tx(1140, 88, 15, C.faint, 'M02 · 2 / 6', 'font-family="' + EN + '" text-anchor="end" letter-spacing="3"') + '<line x1="60" y1="144" x2="1140" y2="144" stroke="#dcf6f2" stroke-opacity="0.18"/>';
  sw.forEach((s, i) => { const x = 60 + (i % 4) * 272; const y = i < 4 ? 176 : 335; b += '<rect x="' + x + '" y="' + y + '" width="252" height="86" rx="14" fill="' + s[1] + '" stroke="#dcf6f2" stroke-opacity="0.25"/><rect x="' + (x + 252 - 36) + '" y="' + (y + 14) + '" width="22" height="22" rx="5" fill="#020b12" fill-opacity="0.35"/>' + tx(x, y + 121, 18, C.text, s[0], 'font-family="' + CN + '" font-weight="700"') + tx(x + 252, y + 121, 14, C.faint, s[2].toUpperCase(), 'font-family="' + EN + '" text-anchor="end" letter-spacing="1.5"'); });
  b += '<line x1="60" y1="500" x2="1140" y2="500" stroke="#dcf6f2" stroke-opacity="0.18"/>' + tx(60, 541, 12, C.gold, 'D I S P L A Y   /   F R A U N C E S   6 0 0   +   C J K   S E R I F', 'font-family="' + EN + '" letter-spacing="2"') + tx(60, 642, 60, C.text, '初光  ·  潮汐与你同频', 'font-family="' + SERIF + '" font-weight="600" letter-spacing="2"') + tx(60, 693, 16, C.muted, '标题使用有书刊感的衬线大字；拉丁与数字优先 Fraunces，中文回退到系统宋体。', 'font-family="' + CN + '"') +
    '<line x1="760" y1="522" x2="760" y2="708" stroke="#dcf6f2" stroke-opacity="0.18"/>' + tx(792, 551, 12, C.gold, 'U I   /   O U T F I T   5 0 0 – 7 0 0', 'font-family="' + EN + '" letter-spacing="2"') + tx(792, 602, 38, C.gold, '16 / 16', 'font-family="' + EN + '" font-weight="600"') + tx(792, 632, 15, C.muted, 'TIDE RESERVE  ·  每转一次 −1', 'font-family="' + CN + '" letter-spacing="1"') + tx(792, 679, 28, C.text, '轻触镜片 · 顺时针 90°', 'font-family="' + CN + '" font-weight="500"') + footer('M02 · 配色与字体');
  return frame(b);
}

// 03 — symbol system
function symbols() {
  let b = '<rect width="1200" height="800" fill="url(#dots)"/>' + tx(60, 82, 42, C.text, '符号系统', 'font-family="' + SERIF + '" font-weight="600" letter-spacing="4"') + tx(64, 116, 15, C.faint, 'S H A P E   +   C O L O R   D U A L   C O D E', 'font-family="' + EN + '" letter-spacing="2.5"') + tx(1140, 88, 15, C.faint, 'M03 · 3 / 6', 'font-family="' + EN + '" text-anchor="end" letter-spacing="3"');
  const cards = [[C.red, '红', 'RED / 圆', 'circle'], [C.green, '绿', 'GREEN / 三角', 'tri'], [C.blue, '蓝', 'BLUE / 菱形', 'dia']];
  cards.forEach((c, i) => { const x = 60 + i * 370; const cx = x + 185; b += '<rect x="' + x + '" y="158" width="340" height="230" rx="24" fill="#061d28" stroke="' + c[0] + '" stroke-opacity="0.35"/>' + '<circle cx="' + cx + '" cy="246" r="80" fill="' + c[0] + '" fill-opacity="0.08"/><circle cx="' + cx + '" cy="246" r="48" fill="none" stroke="' + c[0] + '" stroke-width="1.5" stroke-dasharray="4 8" opacity="0.7"/>'; if (c[3] === 'circle') b += '<circle cx="' + cx + '" cy="246" r="27" fill="' + c[0] + '"/>'; else if (c[3] === 'tri') b += '<path d="M' + cx + ' 215 L' + (cx + 31) + ' 272 L' + (cx - 31) + ' 272Z" fill="' + c[0] + '"/>'; else b += '<path d="M' + cx + ' 211 L' + (cx + 34) + ' 246 L' + cx + ' 281 L' + (cx - 34) + ' 246Z" fill="' + c[0] + '"/>'; b += tx(cx, 336, 24, c[0], c[1] + '灯标', 'font-family="' + CN + '" font-weight="700" text-anchor="middle"') + tx(cx, 365, 13, C.muted, c[2], 'font-family="' + CN + '" text-anchor="middle" letter-spacing="1"'); });
  b += '<line x1="60" y1="422" x2="1140" y2="422" stroke="#dcf6f2" stroke-opacity="0.18"/>' +
    '<rect x="60" y="452" width="300" height="270" rx="22" fill="#061d28" stroke="#dcf6f2" stroke-opacity="0.14"/>' + tx(82, 492, 22, C.gold, '平镜 / Mirror', 'font-family="' + CN + '" font-weight="700"') +
    '<line x1="150" y1="518" x2="210" y2="576" stroke="#f4d29a" stroke-width="8" stroke-linecap="round" opacity="0.35"/><line x1="118" y1="572" x2="176" y2="520" stroke="#f4d29a" stroke-width="8" stroke-linecap="round"/><line x1="228" y1="566" x2="274" y2="612" stroke="#f4d29a" stroke-width="8" stroke-linecap="round"/>' + tx(112, 646, 15, C.muted, '╲ 与 ╱ 两种朝向', 'font-family="' + CN + '"') + tx(112, 676, 14, C.faint, '点击一次翻转 90°，反射 90°', 'font-family="' + CN + '"') +
    '<rect x="390" y="452" width="540" height="270" rx="22" fill="#061d28" stroke="#dcf6f2" stroke-opacity="0.14"/>' + tx(412, 492, 22, C.gold, '分束棱镜 / Splitter', 'font-family="' + CN + '" font-weight="700"') +
    tx(412, 525, 14, C.muted, '主光直行；支光以主光方向为基准，随顺时针旋转依次：', 'font-family="' + CN + '"');
  const labs = ['右转', '折返', '左转', '同向不分束']; const branches = ['M0 0 L0 21 M-5 15 L0 21 L5 15', 'M0 0 L-21 0 M-15 -5 L-21 0 L-15 5', 'M0 0 L0 -21 M-5 -15 L0 -21 L5 -15', ''];
  labs.forEach((lab, i) => { const x = 420 + i * 125; const y = 613; const main = 'M0 0 L21 0 M15 -5 L21 0 L15 5'; b += '<rect x="' + (x - 23) + '" y="' + (y - 55) + '" width="92" height="118" rx="14" fill="#0a2a37" stroke="#dcf6f2" stroke-opacity="0.12"/><g transform="translate(' + (x + 23) + ' ' + (y - 8) + ')"><path d="M0 -16 L16 0 L0 16 L-16 0Z" fill="#103b49" stroke="#78dfc8" stroke-opacity="0.8"/><path d="' + main + '" fill="none" stroke="#78dfc8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' + (branches[i] ? '<path d="' + branches[i] + '" fill="none" stroke="#f4d29a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</g>' + tx(x + 23, y + 35, 13, C.muted, lab, 'font-family="' + CN + '" text-anchor="middle"'); });
  b += '<rect x="960" y="452" width="180" height="270" rx="22" fill="#061d28" stroke="#dcf6f2" stroke-opacity="0.14"/>' + tx(982, 492, 22, C.gold, '光源 / 礁石', 'font-family="' + CN + '" font-weight="700"') +
    '<circle cx="1012" cy="557" r="19" fill="#0a2a37" stroke="#6fc0ff" stroke-width="4"/><path d="M1012 557 L1074 557 M1064 549 L1074 557 L1064 565" fill="none" stroke="#6fc0ff" stroke-width="3" stroke-linecap="round"/>' + tx(1012, 606, 13, C.muted, '同色光源', 'font-family="' + CN + '" text-anchor="middle"') +
    '<path d="M1025 633 L1052 637 L1068 654 L1063 671 L1041 681 L1017 672 L1011 653 L1018 641Z" fill="#132b35" stroke="#03202b" stroke-width="3"/><path d="M1025 642 L1052 652 L1059 669 L1035 671 L1024 655Z" fill="#1e3b45" opacity="0.8"/>' + tx(1040, 704, 13, C.muted, '礁石吸光', 'font-family="' + CN + '" text-anchor="middle"') + footer('M03 · 符号系统 / 颜色与形状双编码');
  return frame(b);
}

// 04 — wireframe on warm paper
function wireframe() {
  let b = '<rect width="1200" height="800" fill="#f4ecdc"/>' + tx(50, 68, 32, '#0a2533', '界面布局线框', 'font-family="' + CN + '" font-weight="700"') + tx(50, 98, 14, '#517078', 'WIREFRAME  /  1440 × 1000 VIEWPORT  /  PROPORTIONS, NOT PIXEL FINAL', 'font-family="' + EN + '" letter-spacing="2"') + tx(1150, 68, 13, '#517078', 'M04 · 4 / 6', 'font-family="' + EN + '" text-anchor="end" letter-spacing="3"');
  const box = (x, y, w, h, label, rx = 16, dashed = false) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="#fbf7ec" stroke="#0a2533" stroke-opacity="0.38" ' + (dashed ? 'stroke-dasharray="6 6" ' : '') + '/>' + (label ? tx(x + 14, y + 24, 14, '#3e5c63', label, 'font-family="' + CN + '"') : '');
  b += '<rect x="38" y="122" width="1124" height="600" rx="24" fill="none" stroke="#0a2533" stroke-opacity="0.3"/>' + box(60, 137, 1080, 58, '', 14) + tx(340, 172, 14, '#3e5c63', '顶栏：品牌标识（左） · 声音 / 规则 / 关卡地图（右）', 'font-family="' + CN + '"') +
    '<circle cx="92" cy="166" r="15" fill="none" stroke="#b58637" stroke-width="2"/><path d="M78 176c6-5 11-5 16 0s10 5 15 0" fill="none" stroke="#b58637" stroke-width="2"/>' + '<rect x="120" y="154" width="116" height="16" rx="4" fill="#0a2533" opacity="0.8"/><rect x="120" y="175" width="82" height="8" rx="3" fill="#b58637" opacity="0.8"/>' + '<rect x="900" y="151" width="70" height="30" rx="15" fill="none" stroke="#0a2533" stroke-opacity="0.4"/><rect x="982" y="151" width="56" height="30" rx="15" fill="none" stroke="#0a2533" stroke-opacity="0.4"/><rect x="1050" y="151" width="76" height="30" rx="15" fill="#e8b972" opacity="0.85"/>' +
    box(70, 216, 646, 456, '棋盘列 · 9×9 到 11×11 · 保持近似正方形', 24) + '<rect x="92" y="244" width="602" height="384" rx="20" fill="#0a2836" opacity="0.92"/><g opacity="0.28" stroke="#dcf6f2">' + Array.from({ length: 8 }, (_, i) => '<line x1="' + (92 + (i + 1) * 60.2) + '" y1="252" x2="' + (92 + (i + 1) * 60.2) + '" y2="620"/><line x1="100" y1="' + (252 + (i + 1) * 40.5) + '" x2="686" y2="' + (252 + (i + 1) * 40.5) + '"/>').join('') + '</g>' + tx(86, 694, 13, '#517078', '棋盘下方：操作提示 · 图例；窄屏时折叠次要键盘提示', 'font-family="' + CN + '"') +
    box(758, 205, 360, 500, '', 22) + tx(782, 246, 12, '#b58637', 'HUD / 当前关卡', 'font-family="' + EN + '" letter-spacing="2"') + '<rect x="782" y="264" width="232" height="46" rx="6" fill="#0a2533" opacity="0.88"/><rect x="782" y="322" width="308" height="12" rx="4" fill="#0a2533" opacity="0.28"/><rect x="782" y="342" width="262" height="12" rx="4" fill="#0a2533" opacity="0.17"/>' +
    box(782, 376, 312, 104, '潮位余量 7 / 7　▬ ▬ ▬ ▬ ▬ ▬ ▬', 16) + box(782, 492, 96, 92, '亮灯', 14) + box(890, 492, 96, 92, '已转', 14) + box(998, 492, 96, 92, '得分', 14) + box(782, 596, 312, 50, '最佳记录 · 尚无记录 / S A B', 14) + box(782, 646, 150, 44, '撤销 Z', 14) + box(944, 646, 150, 44, '重开', 14) +
    tx(50, 746, 13, '#517078', '网格：桌面双栏（棋盘 1.14fr / HUD 0.82fr）；≤1120px 单栏；≤760px 收紧间距；≤380px 进一步紧凑但不得横向溢出。', 'font-family="' + CN + '"') +
    '<line x1="50" y1="760" x2="1150" y2="760" stroke="#0a2533" stroke-opacity="0.2"/>' + tx(50, 783, 13, '#517078', 'M04 · 界面布局线框  ·  原创参考素材  ·  Refract Tide  ·  2026-12-23', 'font-family="' + CN + '"') + tx(1150, 783, 13, '#517078', 'REFRACT TIDE / WIREFRAME', 'font-family="' + EN + '" text-anchor="end" letter-spacing="2"');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">' + b + '</svg>';
}

// Shared board diagram rendering for 05
function shape(color, cx, cy, r, filled = true) {
  const fill = filled ? color : 'none'; const stroke = color; const sw = filled ? 0 : 2.5;
  if (color === C.red || color === '#ff7d7d') return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
  if (color === C.green || color === '#5fe4ab') return '<path d="M' + cx + ' ' + (cy - r * 1.18) + ' L' + (cx + r * 1.04) + ' ' + (cy + r * 0.8) + ' L' + (cx - r * 1.04) + ' ' + (cy + r * 0.8) + 'Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
  return '<path d="M' + cx + ' ' + (cy - r * 1.18) + ' L' + (cx + r) + ' ' + cy + ' L' + cx + ' ' + (cy + r * 1.18) + ' L' + (cx - r) + ' ' + cy + 'Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
}
function anatomy() {
  const lv = levels.find((l) => l.id === '1-1'); const n = lv.size; const S = 600; const cell = S / n; const bx = 64; const by = 122; const cc = (c, r) => [bx + (c + 0.5) * cell, by + (r + 0.5) * cell];
  const col = { R: C.red, G: C.green, B: C.blue }; const dArrow = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  let b = '<rect width="1200" height="800" fill="url(#dots)"/>' + tx(60, 76, 38, C.text, '第 1-1 关「' + lv.name + '」棋盘解剖', 'font-family="' + SERIF + '" font-weight="600" letter-spacing="3"') + tx(1140, 78, 15, C.faint, 'M05 · 5 / 6', 'font-family="' + EN + '" text-anchor="end" letter-spacing="3"') +
    '<rect x="' + (bx - 10) + '" y="' + (by - 10) + '" width="' + (S + 20) + '" height="' + (S + 20) + '" rx="28" fill="url(#bg)" stroke="#dcf6f2" stroke-opacity="0.22"/>' +
    '<rect x="' + bx + '" y="' + by + '" width="' + S + '" height="' + S + '" rx="18" fill="#0a2836" stroke="#78dfc8" stroke-opacity="0.3"/>';
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) { const [x, y] = cc(c, r); b += '<rect x="' + (x - cell * 0.46) + '" y="' + (y - cell * 0.46) + '" width="' + cell * 0.92 + '" height="' + cell * 0.92 + '" rx="8" fill="#0f3543" stroke="#dcf6f2" stroke-opacity="0.07"/>'; }
  for (const [c, r] of lv.rocks || []) { const [x, y] = cc(c, r); const s = cell * 0.29; b += '<path d="M' + (x - s * 0.2) + ' ' + (y - s) + ' L' + (x + s * 0.65) + ' ' + (y - s * 0.55) + ' L' + (x + s) + ' ' + (y + s * 0.3) + ' L' + (x + s * 0.25) + ' ' + (y + s) + ' L' + (x - s * 0.9) + ' ' + (y + s * 0.5) + ' L' + (x - s) + ' ' + (y - s * 0.3) + 'Z" fill="#17343f" stroke="#03202b" stroke-width="3"/><path d="M' + (x - s * 0.25) + ' ' + (y - s * 0.55) + ' L' + (x + s * 0.5) + ' ' + (y - s * 0.15) + ' L' + (x - s * 0.1) + ' ' + (y + s * 0.35) + 'Z" fill="#294a54" opacity="0.6"/>'; }
  for (const o of lv.optics) { const [x, y] = cc(o.c, o.r); b += '<circle cx="' + x + '" cy="' + y + '" r="' + cell * 0.42 + '" fill="#f4d29a" fill-opacity="0.07"/>'; if (o.type === 'mirror') b += '<line x1="' + (x - cell * 0.25) + '" y1="' + (y + cell * 0.25) + '" x2="' + (x + cell * 0.25) + '" y2="' + (y - cell * 0.25) + '" stroke="' + C.gold + '" stroke-width="7" stroke-linecap="round"/>'; else b += '<path d="M' + x + ' ' + (y - cell * 0.3) + ' L' + (x + cell * 0.3) + ' ' + y + ' L' + x + ' ' + (y + cell * 0.3) + ' L' + (x - cell * 0.3) + ' ' + y + 'Z" fill="#0a2533" stroke="' + C.teal + '" stroke-width="2.5"/>'; }
  for (const s of lv.sources) { const [x, y] = cc(s.c, s.r); const color = col[s.color]; const [dx, dy] = dArrow[s.dir]; b += '<circle cx="' + x + '" cy="' + y + '" r="' + cell * 0.55 + '" fill="' + color + '" fill-opacity="0.07"/><circle cx="' + x + '" cy="' + y + '" r="' + cell * 0.27 + '" fill="#0a2533" stroke="' + color + '" stroke-width="4"/><circle cx="' + x + '" cy="' + y + '" r="' + cell * 0.08 + '" fill="' + color + '"/><line x1="' + (x + dx * cell * 0.32) + '" y1="' + (y + dy * cell * 0.32) + '" x2="' + (x + dx * cell * 0.68) + '" y2="' + (y + dy * cell * 0.68) + '" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/><path d="M' + (x + dx * cell * 0.68) + ' ' + (y + dy * cell * 0.68) + ' L' + (x + dx * cell * 0.56 - dy * cell * 0.08) + ' ' + (y + dy * cell * 0.56 + dx * cell * 0.08) + ' M' + (x + dx * cell * 0.68) + ' ' + (y + dy * cell * 0.68) + ' L' + (x + dx * cell * 0.56 + dy * cell * 0.08) + ' ' + (y + dy * cell * 0.56 - dx * cell * 0.08) + '" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/>'; }
  for (const k of lv.beacons) { const [x, y] = cc(k.c, k.r); const color = col[k.color]; b += '<circle cx="' + x + '" cy="' + y + '" r="' + cell * 0.43 + '" fill="' + color + '" fill-opacity="0.08"/><circle cx="' + x + '" cy="' + y + '" r="' + cell * 0.39 + '" fill="none" stroke="' + color + '" stroke-opacity="0.75" stroke-width="1.8" stroke-dasharray="5 5"/>' + shape(color, x, y, cell * 0.17, true); }
  const P = (x, y, w, h, fill, stroke = '#dcf6f2', op = 0.13, rx = 18) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-opacity="' + op + '"/>';
  b += tx(730, 140, 14, C.teal, 'C H A P T E R  I  ·  浅 湾', 'font-family="' + EN + '" letter-spacing="2"') + tx(730, 196, 58, C.text, '初光', 'font-family="' + SERIF + '" font-weight="600" letter-spacing="4"') + tx(730, 234, 16, C.muted, '三束光第一次照进浅湾。把斜镜转到位，', 'font-family="' + CN + '"') + tx(730, 260, 16, C.muted, '让红、绿、蓝各自找到灯标。', 'font-family="' + CN + '"');
  const stats = [['棋盘', '9 × 9'], ['潮位', lv.tideLimit + ''], ['par', lv.par + ''], ['S / A', '≤' + lv.rating.sMax + ' / ≤' + lv.rating.aMax]];
  stats.forEach((s, i) => { const x = 730 + (i % 2) * 214; const y = 290 + Math.floor(i / 2) * 84; b += P(x, y, 198, 70, '#061d28') + tx(x + 16, y + 25, 12, C.faint, s[0], 'font-family="' + CN + '"') + tx(x + 16, y + 55, 27, C.gold, s[1], 'font-family="' + EN + '" font-weight="600"'); });
  b += P(730, 474, 410, 118, '#061d28') + tx(750, 504, 13, C.gold, '这张图是参考输入', 'font-family="' + CN + '" font-weight="700"') + tx(750, 533, 15, C.text, '光源、三色灯标、3 枚平镜与礁石的初始摆盘；', 'font-family="' + CN + '"') + tx(750, 558, 15, C.text, '浅色标记仅作示意，实机中由 Canvas 实时绘制。', 'font-family="' + CN + '"') + tx(730, 640, 13, C.muted, '红：圆   ●   绿：三角 ▲   蓝：菱形 ◆', 'font-family="' + CN + '" letter-spacing="1"') + tx(730, 668, 13, C.muted, '初始状态下，三组光路尚未全部抵达目标。', 'font-family="' + CN + '"') + footer('M05 · 关卡素材 / 第 1-1 关棋盘解剖');
  return frame(b);
}

// 06 — progression map
function progression() {
  const accents = ['#7fe3c4', '#ffd58a', '#a9b8ff'];
  let b = '<rect width="1200" height="800" fill="url(#dots)"/>' + tx(60, 76, 40, C.text, '十二盏灯 · 三章进阶地图', 'font-family="' + SERIF + '" font-weight="600" letter-spacing="3"') + tx(64, 108, 14, C.faint, 'T W E L V E   L I G H T S   /   T H R E E   C H A P T E R S', 'font-family="' + EN + '" letter-spacing="2.4"') + tx(1140, 80, 15, C.faint, 'M06 · 6 / 6', 'font-family="' + EN + '" text-anchor="end" letter-spacing="3"');
  pack.chapters.forEach((ch, ci) => { const y = 160 + ci * 184; const ac = accents[ci]; const list = levels.filter((l) => l.chapter === ch.id); b += '<rect x="60" y="' + y + '" width="1080" height="156" rx="22" fill="#061d28" fill-opacity="0.86" stroke="' + ac + '" stroke-opacity="0.26"/>' + '<rect x="60" y="' + (y + 22) + '" width="5" height="112" rx="2" fill="' + ac + '"/>' + tx(88, y + 52, 14, ac, 'C H A P T E R  0' + (ci + 1), 'font-family="' + EN + '" font-weight="600" letter-spacing="2"') + tx(88, y + 95, 35, C.text, ch.name, 'font-family="' + SERIF + '" font-weight="600" letter-spacing="3"') + tx(90, y + 124, 13, C.muted, ch.line, 'font-family="' + CN + '"');
    list.forEach((lv, i) => { const x = 310 + i * 207; const prisms = lv.optics.filter((o) => o.type === 'prism').length; b += '<rect x="' + x + '" y="' + (y + 20) + '" width="193" height="116" rx="15" fill="#0a2a37" stroke="' + ac + '" stroke-opacity="0.22"/><circle cx="' + (x + 24) + '" cy="' + (y + 45) + '" r="4" fill="' + ac + '"/>' + tx(x + 37, y + 50, 14, ac, '关卡 ' + lv.id, 'font-family="' + CN + '" font-weight="700"') + tx(x + 17, y + 84, 24, C.text, lv.name, 'font-family="' + CN + '" font-weight="700"') + tx(x + 17, y + 113, 12, C.muted, lv.size + '×' + lv.size + ' · par ' + lv.par + ' · 潮位 ' + lv.tideLimit + ' · 灯 ' + lv.beacons.length, 'font-family="' + EN + ',' + CN + '"'); }); });
  b += tx(60, 724, 14, C.muted, '每章 4 关，棋盘从 9×9 到 10×10 再到 11×11；第二、三章逐步增加分束棱镜与灯标数量。', 'font-family="' + CN + '"') + footer('M06 · 关卡进阶地图');
  return frame(b);
}

const assets = [['01-mood-ocean-tide', mood, 1200, 800], ['02-palette-typography', palette, 1200, 800], ['03-symbol-system', symbols, 1200, 800], ['04-hud-wireframe', wireframe, 1200, 800], ['05-level-1-1-anatomy', anatomy, 1200, 800], ['06-level-progression', progression, 1200, 800]];
const browser = await chromium.launch({ headless: true });
try {
  for (const [name, fn, w, h] of assets) {
    const svg = fn();
    if (!svg.startsWith('<svg')) throw new Error('invalid SVG for ' + name);
    const svgPath = path.join(out, name + '.svg');
    fs.writeFileSync(svgPath, svg + '\n', 'utf8');
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(svgPath).href);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(out, name + '.png'), type: 'png' });
    await page.close();
    console.log('wrote', name + '.svg', 'and', name + '.png');
  }
} finally { await browser.close(); }
