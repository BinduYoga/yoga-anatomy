/* ===== Posable écorché figure engine =====
   Angle convention (degrees, world space, figure faces +x / right):
   0 = pointing down, 90 = forward (+x), 180 = up, -90 / 270 = backward (-x).
   Every segment is drawn in local space along +y from its joint.
   Local +x maps to world (cos φ, -sin φ): anterior for limbs, posterior for torso/head. */

const SEG_LEN = { abd: 22, chest: 30, uarm: 28, farm: 25, hand: 9, thigh: 41, shin: 40, foot: 12, head: 0 };
const SEG_HW = { abd: 11, chest: 11.5, uarm: 5.5, farm: 4, hand: 3, thigh: 8, shin: 6, foot: 4 };

const MUSCLES = {
  neck:  { zh: '頸部肌群', en: 'Sternocleidomastoid & Scalenes', reg: 'neck' },
  trap:  { zh: '斜方肌', en: 'Trapezius', reg: 'neck' },
  delt:  { zh: '三角肌', en: 'Deltoid', reg: 'neck' },
  pec:   { zh: '胸大肌', en: 'Pectoralis Major', reg: 'chest' },
  serr:  { zh: '前鋸肌', en: 'Serratus Anterior', reg: 'chest' },
  lat:   { zh: '背闊肌', en: 'Latissimus Dorsi', reg: 'back' },
  erec:  { zh: '豎脊肌', en: 'Erector Spinae', reg: 'back' },
  bic:   { zh: '肱二頭肌', en: 'Biceps Brachii', reg: 'arms' },
  tri:   { zh: '肱三頭肌', en: 'Triceps Brachii', reg: 'arms' },
  fore:  { zh: '前臂與腕部肌群', en: 'Forearm Flexors & Extensors', reg: 'arms' },
  rect:  { zh: '腹直肌', en: 'Rectus Abdominis', reg: 'core' },
  obl:   { zh: '腹斜肌', en: 'Obliques', reg: 'core' },
  psoas: { zh: '髂腰肌（深層）', en: 'Iliopsoas (deep)', reg: 'hips' },
  gmax:  { zh: '臀大肌', en: 'Gluteus Maximus', reg: 'hips' },
  gmed:  { zh: '臀中肌', en: 'Gluteus Medius', reg: 'hips' },
  rot:   { zh: '深層外旋肌（梨狀肌）', en: 'Deep Rotators / Piriformis (deep)', reg: 'hips' },
  quad:  { zh: '股四頭肌', en: 'Quadriceps', reg: 'legs' },
  ham:   { zh: '膕旁肌（大腿後側）', en: 'Hamstrings', reg: 'legs' },
  add:   { zh: '內收肌群', en: 'Adductors', reg: 'legs' },
  calf:  { zh: '小腿三頭肌', en: 'Gastrocnemius & Soleus', reg: 'legs' },
  tib:   { zh: '脛前肌', en: 'Tibialis Anterior', reg: 'legs' },
};
const REGIONS = { neck: '肩頸', chest: '胸部', back: '背部', arms: '手臂', core: '核心', hips: '髖臀', legs: '腿部' };
const ROLE_TXT = { s: '伸展', c: '收縮・強化', t: '穩定' };

function f1(n) { return (Math.round(n * 10) / 10).toString(); }
/* fusiform muscle belly from A to B with widths at A, middle, B and rounded ends */
function fus(x1, y1, x2, y2, wa, wm, wb) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const ha = Math.max(wa / 2, 0.3), hb = Math.max(wb / 2, 0.3), hm = wm / 2;
  const k = (4 * hm - ha - hb) / 2;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return 'M' + f1(x1 + nx * ha) + ' ' + f1(y1 + ny * ha) +
    'Q' + f1(mx + nx * k) + ' ' + f1(my + ny * k) + ' ' + f1(x2 + nx * hb) + ' ' + f1(y2 + ny * hb) +
    'A' + f1(hb) + ' ' + f1(hb) + ' 0 0 0 ' + f1(x2 - nx * hb) + ' ' + f1(y2 - ny * hb) +
    'Q' + f1(mx - nx * k) + ' ' + f1(my - ny * k) + ' ' + f1(x1 - nx * ha) + ' ' + f1(y1 - ny * ha) +
    'A' + f1(ha) + ' ' + f1(ha) + ' 0 0 0 ' + f1(x1 + nx * ha) + ' ' + f1(y1 + ny * ha) + 'Z';
}
function ell(cx, cy, rx, ry) {
  return 'M' + f1(cx - rx) + ' ' + f1(cy) + 'a' + rx + ' ' + ry + ' 0 1 0 ' + (2 * rx) + ' 0a' + rx + ' ' + ry + ' 0 1 0 ' + (-2 * rx) + ' 0Z';
}

/* Part kinds: b = bone, t = tendon/fascia, g = generic muscle, m = named muscle (key), deep flag */
const PARTS = {
  thigh: [
    ['u', fus(0, -2, 0.4, 41, 15, 15.5, 9.5)],
    ['b', ell(0, 0, 7.5, 7)],
    ['m', 'add', fus(-1.2, 2, -0.6, 26, 7, 7.5, 1.5)],
    ['m', 'ham', fus(-3.8, 4, -2.6, 40, 6, 9.5, 3)],
    ['m', 'quad', fus(3.4, 1, 2.4, 37, 7, 10.5, 4.5)],
    ['t', fus(0.4, 13, 0.8, 41, 1.8, 2, 2.4)],
    ['b', ell(4.4, 40, 2.6, 3.4)],
  ],
  shin: [
    ['u', fus(0, 0, 0.6, 40, 11, 11, 6)],
    ['b', ell(0, 0, 6, 5.5)],
    ['b', fus(3.6, 2, 2.6, 39, 2.2, 2.4, 2)],
    ['m', 'calf', fus(-1.8, 12, -0.9, 34, 5, 7, 2)],
    ['m', 'calf', fus(-2.2, 1, -1.2, 29, 6, 10, 2.4)],
    ['m', 'tib', fus(2.2, 3, 1.4, 33, 4.5, 5, 1.4)],
    ['t', fus(-1.2, 27, -1.5, 40.5, 2.2, 2, 3)],
    ['b', ell(0, 40, 3.6, 3.6)],
  ],
  foot: [
    ['b', ell(-2.2, -0.5, 3.6, 3.8)],
    ['t', fus(0, -2, 0.4, 12, 6.4, 5.6, 3.4)],
    ['g', fus(-2.4, 0, -1.6, 10, 3, 3.4, 1.6)],
  ],
  uarm: [
    ['u', fus(0, -1, 0, 28, 10, 10.5, 7)],
    ['b', ell(0, 0, 5.5, 5.5)],
    ['m', 'tri', fus(-2.4, 2, -1.6, 26, 6, 8, 3.5)],
    ['g', fus(0.8, 10, 0.6, 26, 4, 4.5, 3)],
    ['m', 'bic', fus(2.2, 6, 1.6, 25, 4, 7, 2.5)],
    ['m', 'delt', fus(0.2, -6, 0.9, 13, 12, 12, 2.6)],
    ['b', ell(0, 28, 3.6, 3.6)],
  ],
  farm: [
    ['u', fus(0, -1, 0, 25, 8, 7.5, 5)],
    ['m', 'fore', fus(0, 0.5, 0, 20, 6.5, 7, 3.4)],
    ['t', fus(0, 17, 0, 25, 3.2, 3.4, 3.6)],
  ],
  hand: [
    ['t', fus(0, -0.5, 0, 9, 4.4, 5.6, 3)],
  ],
  abd: [
    ['u', fus(-0.5, -9, -0.5, 25, 20, 23, 22)],
    ['b', ell(1, -1, 10, 7)],
    ['m', 'erec', fus(7.5, -7, 7.6, 24, 5, 6, 5)],
    ['m', 'obl', fus(-3.2, -1, -3.6, 22, 8, 11, 9)],
    ['m', 'rect', fus(-9, -6, -9.6, 23, 3.6, 5, 5)],
    ['m', 'gmed', fus(4.6, 5, 3, -5, 6, 9, 4)],
    ['m', 'psoas', fus(-2, 17, -5.5, -7, 3.5, 5, 3), 1],
  ],
  pelvis: [
    ['m', 'gmax', fus(7.2, 2, 4.5, -15, 7, 14, 6)],
    ['m', 'rot', fus(1.5, -4, 8.5, -7, 2.4, 3, 2), 1],
  ],
  chest: [
    ['u', fus(-1, -3, -0.5, 31, 22, 25.5, 17)],
    ['b', ell(-1, 14, 10.5, 13.5)],
    ['m', 'erec', fus(8, -2, 6.6, 28, 5, 5.5, 3.5)],
    ['m', 'lat', fus(5, 0, 1, 22, 6, 12, 4)],
    ['m', 'obl', fus(-6, -3, -5, 8, 8, 8, 3)],
    ['m', 'rect', fus(-9.6, -3, -9.6, 12, 5, 5.5, 4.4)],
    ['m', 'serr', fus(-4, 4, -3, 17, 3, 5, 3)],
    ['m', 'pec', fus(-8, 13, -6, 28, 6, 10, 6)],
    ['m', 'trap', fus(6, 14, 1, 36, 5, 9, 4)],
    ['b', fus(-10, 29.5, 0, 30.5, 1.8, 2, 1.8)],
  ],
  head: [
    ['m', 'neck', fus(0, -1, -1, 11, 10, 8, 9)],
    ['b', ell(0.5, 19, 10, 11.5)],
    ['b', 'M-9.4 16.6L-12.6 20.6L-9.4 21.8Z'],
    ['b', fus(-8, 10.5, -0.5, 9.5, 2.4, 3, 2)],
    ['g', fus(-5, 12.5, -3.6, 19.5, 3.4, 4.4, 3)],
    ['g', fus(4, 23, -4, 26.5, 3.6, 5, 3)],
    ['e', ell(-6, 21, 1.8, 1.4)],
  ],
};

function dirv(a) { const r = a * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; }
function l2w(s, lx, ly) {
  const r = s.phi * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
  return [s.x + lx * c + ly * sn, s.y - lx * sn + ly * c];
}

function normAngles(a) {
  const A = Object.assign({ t1: 180, t2: 180, a1: 3, l1: 0 }, a);
  if (A.hd == null) A.hd = A.t2;
  if (A.a2 == null) A.a2 = A.a1;
  if (A.ah == null) A.ah = A.a2;
  if (A.b1 == null) { A.b1 = A.a1; if (a.b2 == null) A.b2 = A.a2; if (a.bh == null) A.bh = A.ah; }
  if (A.b2 == null) A.b2 = A.b1;
  if (A.bh == null) A.bh = A.b2;
  if (A.l2 == null) A.l2 = A.l1;
  if (A.lf == null) A.lf = A.l2 + 90;
  if (A.m1 == null) { A.m1 = A.l1; if (a.m2 == null) A.m2 = A.l2; if (a.mf == null) A.mf = A.lf; }
  if (A.m2 == null) A.m2 = A.m1;
  if (A.mf == null) A.mf = A.m2 + 90;
  return A;
}

function buildSkeleton(ang) {
  const A = normAngles(ang);
  const segs = [];
  const add = (k, x, y, phi, layer) => {
    const s = { k, x, y, phi, layer }; segs.push(s);
    const [dx, dy] = dirv(phi); const L = SEG_LEN[k];
    return [x + dx * L, y + dy * L];
  };
  const [ax, ay] = add('abd', 0, 0, A.t1, 'torso');
  const [cx, cy] = add('chest', ax, ay, A.t2, 'torso');
  const [d2x, d2y] = dirv(A.t2);
  const sx = ax + d2x * 25, sy = ay + d2y * 25;
  segs.push({ k: 'head', x: cx, y: cy, phi: A.hd, layer: 'torso' });
  segs.push({ k: 'pelvis', x: 0, y: 0, phi: A.t1, layer: 'pelvis' });
  const arm = (u, f, h, layer) => { const e = add('uarm', sx, sy, u, layer); const w = add('farm', e[0], e[1], f, layer); add('hand', w[0], w[1], h, layer); };
  const leg = (t, s, ft, layer) => { const k = add('thigh', 0, 0, t, layer); const n = add('shin', k[0], k[1], s, layer); add('foot', n[0], n[1], ft, layer); };
  arm(A.b1, A.b2, A.bh, 'farArm');
  leg(A.m1, A.m2, A.mf, 'farLeg');
  leg(A.l1, A.l2, A.lf, 'nearLeg');
  arm(A.a1, A.a2, A.ah, 'nearArm');

  // ground + bounds
  const pts = [];
  for (const s of segs) {
    if (s.k === 'pelvis') continue;
    if (s.k === 'head') {
      const [hx, hy] = l2w(s, 0.5, 19);
      pts.push([hx - 11, hy], [hx + 11, hy], [hx, hy - 11.5], [hx, hy + 11.5]);
      continue;
    }
    const hw = SEG_HW[s.k], L = SEG_LEN[s.k];
    for (const ly of [0, L]) for (const lx of [-hw, hw]) pts.push(l2w(s, lx, ly));
  }
  if (ang.seat !== false) { /* sitting bones: just below the hip joint, whatever the pelvis tilt */ pts.push([-3, 12], [5, 12]); }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  return { segs, A, minX, maxX, minY, maxY };
}

const LAYER_ORDER = ['farArm', 'farLeg', 'torso', 'nearLeg', 'pelvis', 'nearArm'];
const TORSO_ORDER = { abd: 0, chest: 1, head: 2 };

function renderPart(p, roles, fib) {
  const kind = p[0];
  if (kind === 'u') return '<path class="ul" d="' + p[1] + '"/>';
  if (kind === 'b') return '<path class="bn" d="' + p[1] + '"/>';
  if (kind === 't') return '<path class="tn" d="' + p[1] + '"/>';
  if (kind === 'g') return '<path class="mx" d="' + p[1] + '"/>' + (fib ? '<path class="fib" d="' + p[1] + '"/>' : '');
  if (kind === 'e') return '<path class="eye" d="' + p[1] + '"/>';
  const key = p[1], d = p[2], deep = p[3];
  const r = roles && roles[key];
  const cls = 'mu' + (deep ? ' deep' : '') + (r ? ' r-' + r : '');
  return '<path class="' + cls + '" data-m="' + key + '" d="' + d + '"/>' + (fib && !deep ? '<path class="fib" d="' + d + '"/>' : '');
}

/* opts: {fib:bool, roles:{key:'s'|'c'|'t'}, mirror:bool, label:string, cls:string} */
function figureSVG(ang, opts) {
  opts = opts || {};
  const sk = buildSkeleton(ang);
  const bw = sk.maxX - sk.minX, bh = sk.maxY - sk.minY;
  const aspect = opts.aspect || 260 / 228;
  const cw = Math.max(bw + 28, 96), ch = Math.max(bh + 26, 84);
  let W, H;
  if (cw / ch < aspect) { H = ch; W = ch * aspect; } else { W = cw; H = cw / aspect; }
  const floor = H - 9;
  const tx = W / 2 - (sk.minX + sk.maxX) / 2, ty = floor - sk.maxY;
  const roles = opts.roles || null;
  const focus = roles && Object.keys(roles).length ? ' focus' : '';
  let body = '';
  for (const layer of LAYER_ORDER) {
    let segs = sk.segs.filter(s => s.layer === layer);
    if (layer === 'torso') segs.sort((a, b) => TORSO_ORDER[a.k] - TORSO_ORDER[b.k]);
    let g = '';
    for (const s of segs) {
      const parts = PARTS[s.k];
      g += '<g transform="translate(' + f1(s.x) + ' ' + f1(s.y) + ') rotate(' + f1(-s.phi) + ')">' +
        parts.map(p => renderPart(p, roles, opts.fib)).join('') + '</g>';
    }
    body += (layer === 'farArm' || layer === 'farLeg') ? '<g class="far">' + g + '</g>' : g;
  }
  const mir = opts.mirror ? ' transform="translate(' + f1(W) + ' 0) scale(-1 1)"' : '';
  return '<svg class="fig' + focus + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="0 0 ' + f1(W) + ' ' + f1(H) + '" role="img" aria-label="' + (opts.label || '') + '">' +
    '<g' + mir + '><rect class="mat" x="' + f1(W * 0.1) + '" y="' + f1(floor) + '" width="' + f1(W * 0.8) + '" height="3.2" rx="1.6"/>' +
    '<g transform="translate(' + f1(tx) + ' ' + f1(ty) + ')">' + body + '</g></g></svg>';
}

/* ===== Pose database =====
   P(id, sanskrit, zh, en, category, angles, stretch, contract, stabilize, benefits('|' separated), caution, breaths) */
const CATS = {
  sun: '拜日・串連', stand: '站立', fold: '前彎', back: '後彎', twist: '扭轉',
  inv: '倒立', arm: '手臂平衡', bal: '平衡', hip: '髖部開展', seat: '坐姿', core: '核心', rest: '休息',
};
const POSES = [];
const POSE = Object.create(null);   /* 無原型：'constructor'、'__proto__' 之類的 id 查不到 */
function P(id, sk, zh, en, cat, ang, s, c, t, ben, cau, br) {
  const roles = {};
  for (const k of (t || '').split(' ').filter(Boolean)) roles[k] = 't';
  for (const k of (c || '').split(' ').filter(Boolean)) roles[k] = 'c';
  for (const k of (s || '').split(' ').filter(Boolean)) roles[k] = 's';
  const p = { id, sk, zh, en, cat, ang, roles, ben: ben.split('|'), cau, br: br == null ? 5 : br };
  POSES.push(p); POSE[id] = p;
}

/* ---------- 拜日式與串連 ---------- */
P('surya-a', 'Surya Namaskara A', '拜日式 A', 'Sun Salutation A', 'sun',
  { t1: 45, t2: 42, hd: 35, a1: 40, a2: 40, ah: 90, l1: -36, l2: -36, lf: 65 },
  'ham calf lat pec rect', 'tri delt quad erec serr', 'obl',
  '9 個 vinyasa 把呼吸和動作串在一起，讓全身暖起來|提高心率和體溫，為後面的體式做準備|建立呼吸、凝視（Drishti）和收束（Bandha）的節奏',
  '照自己的呼吸長度做，不要憋氣；手腕不適可先屈膝', 13);
P('surya-b', 'Surya Namaskara B', '拜日式 B', 'Sun Salutation B', 'sun',
  { a1: 178, hd: 192, l1: 88, l2: 2, lf: 92, m1: -65, m2: -65, mf: 45 },
  'psoas ham calf lat pec', 'quad gmax tri delt erec', 'add obl',
  '加入椅子式和戰士一式，進一步強化下肢|17 個 vinyasa，提升心肺耐力|反覆伸展髖屈肌，平衡久坐造成的緊繃',
  '戰士式前膝對齊腳尖；膝蓋不適時減少屈膝幅度', 21);
P('vinyasa', 'Vinyasa', '串連（跳回・跳過）', 'Half Vinyasa', 'sun',
  { t1: 88, t2: 90, hd: 95, a1: -88, a2: 2, ah: 90, l1: -78, l2: -78, lf: -15 },
  'rect psoas', 'tri pec serr rect delt', 'quad erec',
  '在坐姿體式之間重新暖身，維持熱能|重置脊椎和骨盆，左右兩側之間做中和|鍛鍊跳回、跳過需要的核心和手臂力量',
  '手腕或肩膀疲勞時可走回、走過，不必跳', 3);
P('samasthiti', 'Samasthitih', '站立山式', 'Equal Standing', 'stand',
  { a1: 3 },
  '', 'quad rect', 'erec calf tib gmed',
  '建立正確站姿和身體中線，改善體態|啟動腳掌和大腿，穩定膝蓋和骨盆|練習 Ujjayi 呼吸，把注意力收回來',
  '膝蓋不要鎖死過伸；重心平均分在雙腳', 3);
P('urdhva-hastasana', 'Urdhva Hastasana', '上舉手臂式', 'Upward Salute', 'sun',
  { a1: 178, hd: 192 },
  'lat pec rect', 'delt trap tri', 'erec quad',
  '伸展體側和背闊肌，打開肩關節|抬高胸廓，幫助深吸氣|喚醒全身，提振精神',
  '肩膀夾擠或受傷時，雙手可以打開與肩同寬', 1);
P('uttanasana', 'Uttanasana', '站立前彎', 'Standing Forward Bend', 'fold',
  { t1: 22, t2: 2, hd: -8, a1: -26, l1: 3, a2: 70, ah: 90 },
  'ham calf erec gmax', 'quad psoas', 'tib',
  '深度伸展膕旁肌和小腿後側|放鬆頸部和背部的緊張|頭低於心臟，讓神經系統平靜下來',
  '腰椎間盤突出時屈膝，背部保持延長', 1);
P('ardha-uttanasana', 'Ardha Uttanasana', '半站立前彎', 'Half Forward Bend', 'fold',
  { t1: 88, t2: 94, hd: 112, a1: 2, l1: 3 },
  'ham calf', 'erec trap', 'quad rect',
  '延長脊椎，強化背部伸展肌|伸展大腿後側|練習從髖關節屈曲，而不是彎腰駝背',
  '大腿後側很緊時，手可放在小腿上或微屈膝', 1);
P('chaturanga', 'Chaturanga Dandasana', '四柱支撐', 'Four-Limbed Staff', 'arm',
  { t1: 88, t2: 90, hd: 95, a1: -88, a2: 2, ah: 90, l1: -78, l2: -78, lf: -15 },
  '', 'tri pec serr rect delt', 'quad obl erec',
  '強化手臂、胸部和肩膀前側|鍛鍊全身像一塊木板般的核心穩定|為手臂平衡體式打基礎',
  '手肘夾近身體，肩膀不要低於手肘；手腕受傷時先用膝蓋著地練', 1);
P('urdhva-mukha', 'Urdhva Mukha Svanasana', '上犬式', 'Upward-Facing Dog', 'back',
  { t1: 118, t2: 150, hd: 168, a1: 4, a2: 4, ah: 90, l1: -82, l2: -82, lf: -25 },
  'rect psoas pec quad', 'erec tri gmax trap', 'delt serr',
  '伸展胸腔、腹部和髖屈肌|強化背部和手臂，改善駝背|擴張胸廓，提升呼吸容量',
  '下背不適時收緊臀部和腹部；肩膀遠離耳朵', 1);
P('adho-mukha', 'Adho Mukha Svanasana', '下犬式', 'Downward-Facing Dog', 'inv',
  { t1: 45, t2: 42, hd: 35, a1: 40, a2: 40, ah: 90, l1: -36, l2: -36, lf: 65 },
  'ham calf lat erec', 'delt tri quad serr', 'rect fore',
  '同時伸展整條身體後側鏈|強化肩膀、手臂和手腕|輕度倒轉，幫助血液回流、安定心神',
  '高血壓或青光眼時不要停留太久；手腕痛時把重量分散到整個手掌', 5);

/* ---------- 站立體式 ---------- */
P('padangusthasana', 'Padangusthasana', '手抓大腳趾前彎', 'Big Toe Pose', 'fold',
  { t1: 16, t2: -4, hd: -12, a1: -30, a2: 70, l1: 3, ah: 90 },
  'ham calf erec gmax', 'bic quad psoas', 'fore',
  '伸展大腿後側、小腿和整條背部|拉手的動作帶出更深的髖屈曲|安定心神，消除疲勞',
  '腰背不適時屈膝；不要硬拉造成駝背');
P('padahastasana', 'Padahastasana', '手墊腳下前彎', 'Hand Under Foot', 'fold',
  { t1: 8, t2: -14, hd: -20, a1: -66, a2: 12, ah: 90, l1: 3 },
  'ham calf erec fore', 'quad bic', 'tib',
  '比手抓腳趾更深地伸展身體後側|伸展手腕屈肌|刺激消化，緩解腹脹',
  '腕關節不適時改回手抓腳趾');
P('utthita-trikonasana', 'Utthita Trikonasana', '三角式', 'Extended Triangle', 'stand',
  { v: 'f', t1: 108, t2: 104, hd: 112, a1: -2, b1: 182, l1: 32, l2: 32, lf: 120, m1: -32, m2: -32, mf: 60 },
  'ham add obl lat', 'quad delt', 'gmed erec obl',
  '伸展大腿後側、內收肌和體側|強化腿部和核心側面的穩定|打開胸腔和肩膀，改善呼吸',
  '頸部不適時看前方或地面；前腿膝蓋不要過伸');
P('parivrtta-trikonasana', 'Parivrtta Trikonasana', '扭轉三角式', 'Revolved Triangle', 'twist',
  { v: 'f', t1: 100, t2: 96, hd: 100, a1: 2, b1: 180, l1: 25, l2: 25, lf: 115, m1: -25, m2: -25, mf: 60 },
  'ham gmed obl erec', 'obl quad', 'add delt',
  '扭轉脊椎，增加胸椎的活動度|伸展大腿後側和臀部外側|按摩腹部器官，幫助消化',
  '下背或骶髂關節不適時縮小步距，扭轉從胸椎開始');
P('utthita-parsvakonasana', 'Utthita Parsvakonasana', '側角伸展式', 'Extended Side Angle', 'stand',
  { v: 'f', t1: 116, t2: 122, hd: 130, a1: 2, b1: 128, l1: 90, l2: 0, lf: 90, m1: -67, m2: -67, mf: 30 },
  'add lat obl psoas', 'quad gmax delt', 'gmed obl',
  '從後腳跟到指尖拉長整個身體側線|強化大腿和臀部|伸展內收肌，開展髖部',
  '前膝對齊第二腳趾，不要內扣');
P('parivrtta-parsvakonasana', 'Parivrtta Parsvakonasana', '扭轉側角式', 'Revolved Side Angle', 'twist',
  { v: 'f', t1: 112, t2: 116, hd: 120, a1: 0, b1: 130, l1: 90, l2: 0, lf: 90, m1: -67, m2: -67, mf: 30 },
  'gmed obl erec psoas', 'obl quad gmax', 'add',
  '深度扭轉，刺激腹部和消化系統|強化腿部，提升平衡感|伸展後腿的髖屈肌',
  '平衡不穩時後膝可著地；不要用手臂硬扭');
P('prasarita-padottanasana', 'Prasarita Padottanasana', '寬腿前彎', 'Wide-Legged Forward Bend', 'fold',
  { v: 'f', t1: 2, t2: -2, hd: -4, a1: -90, a2: -25, ah: 0, b1: 90, b2: 25, bh: 0, l1: 24, l2: 24, lf: 100, m1: -24, m2: -24, mf: 80 },
  'ham add erec calf', 'quad', 'tri delt',
  '伸展大腿後側和內收肌|頭部向下，達到輕度倒轉的效果|A、B、C、D 四個變化分別加入手臂和肩膀的伸展',
  '低血壓者起身要慢；頭頂不要承受太多重量');
P('parsvottanasana', 'Parsvottanasana', '加強側伸展', 'Intense Side Stretch', 'fold',
  { t1: 30, t2: 14, hd: 4, a1: 195, a2: 20, l1: 22, l2: 22, lf: 110, m1: -22, m2: -22, mf: 60 },
  'ham calf erec pec delt', 'quad rot', 'gmed add',
  '單腿深度伸展大腿後側|反轉祈禱手打開肩膀前側和胸口|鍛鍊骨盆在不對稱站姿下的平衡',
  '肩膀緊時雙手改抓手肘；前膝微彎保護膝蓋');
P('utthita-hasta-padangusthasana', 'Utthita Hasta Padangusthasana', '手抓腳趾單腿站立', 'Extended Hand-to-Big-Toe', 'stand',
  { a1: 84, a2: 88, b1: -35, b2: 55, l1: 90, l2: 90, lf: 170, m1: 0, m2: 0, mf: 90 },
  'ham calf add', 'psoas quad rect', 'gmed calf tib',
  '強化支撐腿和腳踝，大幅提升平衡感|伸展抬起腿的大腿後側|訓練專注力，穩定凝視點',
  '抬腿那側的膝蓋可以微彎，或用瑜伽繩輔助');
P('ardha-baddha-padmottanasana', 'Ardha Baddha Padmottanasana', '半蓮花站立前彎', 'Half-Bound Lotus Forward Bend', 'hip',
  { t1: 14, t2: -2, hd: -10, a1: 200, a2: 110, b1: -60, b2: 30, bh: 90, l1: 40, l2: 205, lf: 205, m1: 0, m2: 0, mf: 90 },
  'rot ham gmax pec delt', 'quad', 'gmed calf',
  '打開髖關節外旋|伸展支撐腿的後側|蓮花腳跟壓在腹部，按摩消化器官',
  '膝蓋有任何刺痛就停止；髖外旋不足時不要硬做蓮花');
P('utkatasana', 'Utkatasana', '椅子式', 'Chair', 'stand',
  { t1: 145, t2: 158, hd: 170, a1: 165, a2: 168, l1: 60, l2: -18, lf: 90 },
  'lat', 'quad gmax erec delt calf', 'rect add',
  '強化大腿、臀部和小腿|鍛鍊背部伸展肌和肩膀的耐力|產生熱能，提升心肺耐力',
  '膝蓋不適時減少屈膝；保持下背自然弧度');
P('virabhadrasana-a', 'Virabhadrasana A', '戰士一式', 'Warrior I', 'stand',
  { a1: 178, hd: 192, l1: 88, l2: 2, lf: 92, m1: -65, m2: -65, mf: 45 },
  'psoas quad lat calf', 'quad gmax delt erec', 'add obl',
  '伸展後腿的髂腰肌和小腿|強化前腿的大腿和臀部|打開胸腔和肩膀，提升專注和耐力',
  '前膝對齊第二腳趾，不要內扣');
P('virabhadrasana-b', 'Virabhadrasana B', '戰士二式', 'Warrior II', 'stand',
  { v: 'f', a1: 90, a2: 90, ah: 90, b1: -90, b2: -90, bh: -90, hd: 180, l1: 88, l2: 0, lf: 90, m1: -65, m2: -65, mf: 45 },
  'add psoas', 'quad gmax delt trap', 'gmed obl',
  '強化大腿、臀部和肩膀的耐力|開展髖部和內收肌|培養穩定與專注',
  '肩膀放鬆遠離耳朵；前膝在腳踝正上方');

/* ---------- 初級坐姿 ---------- */
P('dandasana', 'Dandasana', '手杖式', 'Staff', 'seat',
  { a1: 0, ah: 90, l1: 85, l2: 85, lf: 180 },
  'ham calf', 'erec quad psoas rect', 'tri',
  '建立坐姿的脊椎延長和骨盆中立|啟動股四頭肌和腳掌|為所有坐姿前彎做準備',
  '大腿後側很緊時坐在摺疊毯上');
P('paschimottanasana', 'Paschimottanasana', '坐姿前彎', 'Seated Forward Bend', 'fold',
  { t1: 112, t2: 104, hd: 96, a1: 92, a2: 92, ah: 120, l1: 85, l2: 85, lf: 175 },
  'ham calf erec gmax lat', 'psoas quad bic', 'rect',
  '完整伸展身體後側，從腳跟到頭頂|安定神經系統，舒緩壓力|按摩腹部器官，促進消化',
  '腰椎間盤突出時保持背部平直，或微屈膝');
P('purvottanasana', 'Purvottanasana', '反向棒式', 'Upward Plank', 'back',
  { t1: 241, t2: 245, hd: 300, a1: 0, a2: 0, ah: 90, l1: 61, l2: 61, lf: 50 },
  'pec delt psoas rect bic', 'gmax ham erec tri trap', 'quad',
  '中和前彎，伸展身體前側|強化臀部、大腿後側和手臂|打開肩膀前側和胸口',
  '頸部不適時下巴微收，不要讓頭往後掉');
P('ardha-baddha-padma-paschimottanasana', 'Ardha Baddha Padma Paschimottanasana', '半蓮花坐姿前彎', 'Half-Bound Lotus Forward Bend', 'hip',
  { t1: 112, t2: 104, hd: 96, a1: -120, a2: 150, b1: 92, b2: 92, bh: 120, l1: 88, l2: -88, lf: -80, m1: 85, m2: 85, mf: 175 },
  'ham rot erec calf pec', 'psoas', 'rect',
  '同時開展髖部外旋並伸展另一條腿|蓮花腳跟壓腹，刺激消化|背後綁手打開肩膀',
  '膝蓋有壓力就不要綁手，改用手抓腳');
P('triang-mukhaikapada-paschimottanasana', 'Triang Mukhaikapada Paschimottanasana', '單腿跪伸展前彎', 'Three-Limbed Forward Bend', 'fold',
  { t1: 112, t2: 104, hd: 96, a1: 92, a2: 92, ah: 120, l1: 88, l2: -92, lf: -92, m1: 85, m2: 85, mf: 175 },
  'ham quad tib calf erec', 'psoas', 'add obl',
  '伸展彎曲腿的股四頭肌和腳背|鍛鍊骨盆左右平衡|放鬆足弓和腳踝',
  '膝蓋內側疼痛時在臀下墊毯子');
P('janu-sirsasana-a', 'Janu Sirsasana A', '頭碰膝前彎 A', 'Head-to-Knee A', 'fold',
  { t1: 112, t2: 104, hd: 96, a1: 92, a2: 92, ah: 120, l1: 78, l2: -92, lf: -60, m1: 82, m2: 82, mf: 175 },
  'ham erec add rot lat', 'psoas', 'obl',
  '單側伸展大腿後側和下背|開展彎曲腿的髖部和內收肌|鎮定神經系統，舒緩焦慮',
  '彎曲腿的膝蓋不要懸空太高，可在下方墊支撐');
P('janu-sirsasana-b', 'Janu Sirsasana B', '頭碰膝前彎 B（坐腳跟）', 'Head-to-Knee B', 'fold',
  { t1: 112, t2: 104, hd: 96, a1: 92, a2: 92, ah: 120, l1: 78, l2: -96, lf: -15, m1: 82, m2: 82, mf: 175 },
  'ham erec add rot', 'psoas', 'obl',
  '會陰坐在腳跟上，啟動根鎖（Mula Bandha）|伸展大腿後側和背部|調理骨盆底和泌尿系統',
  '腳踝不適時減少坐上去的重量');
P('janu-sirsasana-c', 'Janu Sirsasana C', '頭碰膝前彎 C（腳趾著地）', 'Head-to-Knee C', 'fold',
  { t1: 112, t2: 104, hd: 96, a1: 92, a2: 92, ah: 120, l1: 78, l2: -120, lf: 0, m1: 82, m2: 82, mf: 175 },
  'ham erec rot add tib', 'psoas', 'obl',
  '強烈伸展腳趾、腳踝和髖部外旋|強化足弓|鍛鍊膝關節在扭轉中的控制',
  '膝蓋有扭轉壓力時立刻退出，不要勉強');
P('marichyasana-a', 'Marichyasana A', '聖哲馬里奇 A', 'Marichi A', 'fold',
  { t1: 112, t2: 104, hd: 96, a1: 10, a2: -90, b1: -70, b2: -140, l1: 140, l2: 2, lf: 92, m1: 82, m2: 82, mf: 175 },
  'ham gmax erec pec delt', 'psoas', 'add',
  '伸展大腿後側和彎曲腿的臀部|綁手打開肩膀前側|按摩腹部，刺激消化',
  '肩膀很緊時用瑜伽繩連接雙手');
P('marichyasana-b', 'Marichyasana B', '聖哲馬里奇 B', 'Marichi B', 'hip',
  { t1: 112, t2: 104, hd: 96, a1: 20, a2: -130, b1: -70, b2: -140, l1: 140, l2: 2, lf: 92, m1: 88, m2: -88, mf: -80 },
  'rot gmax erec pec delt', 'psoas', 'add',
  '結合半蓮花和前彎，深度開展髖部|蓮花腳跟壓腹，強化消化|綁手打開肩膀',
  '蓮花那側的膝蓋要有支撐，疼痛就停止');
P('marichyasana-c', 'Marichyasana C', '聖哲馬里奇 C（扭轉）', 'Marichi C', 'twist',
  { a1: -40, a2: 90, b1: 70, b2: 200, l1: 140, l2: 2, lf: 92, m1: 90, m2: 90, mf: 175 },
  'obl erec gmax pec', 'obl erec', 'add rect',
  '扭轉脊椎，維持椎間盤的活動|按摩腹部器官，幫助排毒和消化|打開胸口和肩膀',
  '先坐高延長脊椎再扭轉；不要用手臂撬');
P('marichyasana-d', 'Marichyasana D', '聖哲馬里奇 D（蓮花扭轉）', 'Marichi D', 'twist',
  { a1: -40, a2: 90, b1: 70, b2: 200, l1: 140, l2: 2, lf: 92, m1: 88, m2: -88, mf: -80 },
  'obl erec rot gmax pec', 'obl', 'add rect',
  '初級序列中最深的扭轉，結合髖外旋|強力按摩腹部器官|提升脊椎和髖部的整體活動度',
  '半蓮花不穩時先練 Marichyasana C');
P('navasana', 'Navasana', '船式', 'Boat', 'core',
  { t1: 212, t2: 205, hd: 190, a1: 92, a2: 92, ah: 92, l1: 138, l2: 138, lf: 150 },
  'ham', 'psoas rect quad add obl', 'erec',
  '強化腹肌和髖屈肌|鍛鍊坐骨上的平衡|Ashtanga 中做 5 次，每次之間抬臀，產生大量熱能',
  '下背不適時屈膝；保持胸口上提，不要塌背');
P('bhujapidasana', 'Bhujapidasana', '壓臂式', 'Shoulder-Pressing', 'arm',
  { t1: 70, t2: 65, hd: 80, a1: -4, a2: -4, ah: 90, l1: 72, l2: 40, lf: 60, seat: false },
  'add ham rot', 'tri serr pec rect psoas', 'fore delt',
  '強化手臂、手腕和核心|開展髖部和內收肌|提升身體控制和協調',
  '手腕受傷時不要做；下巴碰地時注意頸部');
P('kurmasana', 'Kurmasana', '龜式', 'Tortoise', 'fold',
  { t1: 92, t2: 90, hd: 90, a1: -90, a2: -92, ah: -90, l1: 91, l2: 80, lf: 180 },
  'ham erec gmax add lat', 'quad psoas', 'rect',
  '深度伸展背部和大腿後側|向內收攝感官（Pratyahara），安定心神|打開肩胛之間',
  '腰背不適時不要強求胸口貼地');
P('supta-kurmasana', 'Supta Kurmasana', '臥龜式', 'Sleeping Tortoise', 'hip',
  { t1: 95, t2: 92, hd: 92, a1: -100, a2: -170, l1: 120, l2: 60, lf: 60 },
  'ham gmax erec rot add', 'rect', 'neck',
  '極度開展髖部和下背|雙手背後相扣，打開肩膀|深度內攝，練習放下抵抗',
  '頸部或下背有傷時避免雙腿繞到頭後');
P('garbha-pindasana', 'Garbha Pindasana', '胎兒式', 'Embryo in the Womb', 'hip',
  { t1: 205, t2: 180, hd: 150, a1: 100, a2: 172, l1: 140, l2: -50, lf: -50 },
  'rot add erec', 'rect psoas', 'obl',
  '蓮花坐姿中按摩脊椎（前後滾 9 次）|強化腹部和核心控制|開展髖部，培養耐心',
  '沒有穩定的蓮花坐時不要穿手；在軟墊上滾動');
P('kukkutasana', 'Kukkutasana', '公雞式', 'Rooster', 'arm',
  { t1: 175, t2: 175, hd: 175, a1: 2, a2: 2, ah: 90, l1: 125, l2: -50, lf: -50, seat: false },
  'rot', 'tri delt serr rect', 'fore psoas',
  '強化手臂和手腕|蓮花加上雙手撐起，訓練核心收束|增強專注和平衡',
  '手腕受傷時避免');
P('baddha-konasana', 'Baddha Konasana', '束角式', 'Bound Angle', 'hip',
  { t1: 120, t2: 110, hd: 100, a1: 80, a2: 20, ah: 90, l1: 84, l2: -92, lf: -60 },
  'add rot gmax erec', 'psoas', 'rect',
  '伸展內收肌和腹股溝|促進骨盆區域的血液循環|有助月經和泌尿系統健康',
  '膝蓋不要用手往下壓；腹股溝受傷時不要做');
P('upavistha-konasana', 'Upavistha Konasana', '坐角式', 'Wide-Angle Seated Forward Bend', 'fold',
  { t1: 95, t2: 92, hd: 90, a1: 92, a2: 92, ah: 120, l1: 85, l2: 85, lf: 180 },
  'add ham erec', 'psoas quad', 'rect',
  '伸展內收肌和大腿後側|B 式在坐骨上平衡，強化核心|促進骨盆循環',
  '膝蓋骨朝上，避免腿往內轉造成膝蓋壓力');
P('supta-konasana', 'Supta Konasana', '臥角式', 'Reclining Angle', 'inv',
  { t1: -14, t2: -8, hd: -92, a1: 88, a2: 88, ah: 90, l1: -58, l2: -58, lf: -30 },
  'ham erec trap neck add', 'rect psoas quad', 'tri delt',
  '倒轉體式，伸展整條背部和頸後|伸展內收肌|滾起時鍛鍊核心控制',
  '頸部受傷時避免；不要在體式中轉頭');
P('supta-padangusthasana', 'Supta Padangusthasana', '臥手抓腳趾', 'Reclining Hand-to-Big-Toe', 'fold',
  { t1: 270, t2: 270, hd: 270, a1: 166, a2: 166, b1: 95, b2: 95, l1: 200, l2: 200, m1: 85, m2: 85, mf: 170 },
  'ham calf add', 'psoas quad bic', 'rect obl',
  '在背部有支撐的情況下安全地伸展大腿後側|側開的變化伸展內收肌|改善骨盆對稱',
  '下背貼地；抬腿的膝蓋可以微彎');
P('ubhaya-padangusthasana', 'Ubhaya Padangusthasana', '雙手抓腳趾平衡', 'Both Big Toes', 'core',
  { t1: 205, t2: 200, hd: 185, a1: 150, a2: 150, l1: 158, l2: 158, lf: 165 },
  'ham calf erec', 'psoas rect quad', 'obl',
  '在坐骨上平衡，強化核心|伸展大腿後側|練習從滾動回到靜止的控制',
  '滾動時下巴收向胸口保護頸部');
P('urdhva-mukha-paschimottanasana', 'Urdhva Mukha Paschimottanasana', '上舉坐姿前彎', 'Upward-Facing Forward Bend', 'fold',
  { t1: 190, t2: 182, hd: 172, a1: 168, a2: 168, l1: 165, l2: 165, lf: 190 },
  'ham calf erec', 'psoas rect', 'obl',
  '結合平衡和前彎|強化腹部，伸展身體後側|培養穩定和專注',
  '下背不適時屈膝');
P('setu-bandhasana', 'Setu Bandhasana', '橋式（頭頂支撐）', 'Bridge (Crown Supported)', 'back',
  { t1: -55, t2: -55, hd: 0, a1: 120, a2: -120, l1: 50, l2: 20, lf: 100 },
  'rect psoas pec', 'gmax ham erec neck', 'quad',
  '強化頸部、背部和臀部|伸展身體前側|為後彎做準備',
  '頸部有傷時絕對不要做；改做一般橋式');

/* ---------- 中級序列 ---------- */
P('pasasana', 'Pasasana', '套索式', 'Noose', 'twist',
  { t1: 165, t2: 172, hd: 160, a1: 60, a2: -120, b1: -60, b2: 110, l1: 92, l2: -58, lf: 92, seat: false },
  'calf erec lat pec', 'obl quad', 'add tib',
  '深蹲加扭轉，伸展小腿和腳踝|按摩腹部器官，促進消化|開啟中級序列的脊椎活動',
  '腳跟無法著地時在下方墊毯子');
P('krounchasana', 'Krounchasana', '蒼鷺式', 'Heron', 'fold',
  { t1: 174, t2: 170, hd: 160, a1: 162, a2: 166, l1: 92, l2: -92, lf: -92, m1: 166, m2: 166, mf: 175 },
  'ham calf quad tib', 'psoas rect bic', 'erec',
  '伸展上舉腿的大腿後側和彎曲腿的股四頭肌|保持背部挺直，強化背部伸展肌|為後彎做準備',
  '大腿後側很緊時屈膝或用繩子');
P('shalabhasana', 'Shalabhasana', '蝗蟲式', 'Locust', 'back',
  { t1: 96, t2: 104, hd: 112, a1: -96, a2: -96, ah: -96, l1: -100, l2: -100, lf: -102 },
  'rect psoas pec', 'erec gmax ham trap', 'add',
  '強化整條背部、臀部和大腿後側|改善體態，對抗久坐駝背|中級後彎的入門',
  '下背疼痛時只抬胸或只抬腿');
P('bhekasana', 'Bhekasana', '青蛙式', 'Frog', 'back',
  { t1: 96, t2: 108, hd: 115, a1: -100, a2: -130, l1: -95, l2: 170, lf: 120 },
  'quad psoas rect tib pec delt', 'erec gmax tri', 'ham',
  '深度伸展股四頭肌和腳踝|打開胸口和肩膀前側|強化背部',
  '膝蓋不適時一次只做一隻腳');
P('dhanurasana', 'Dhanurasana', '弓式', 'Bow', 'back',
  { t1: 100, t2: 118, hd: 125, a1: -127, a2: -127, ah: -127, l1: -125, l2: 140, lf: 150 },
  'quad psoas rect pec delt', 'erec gmax ham trap', 'add',
  '同時伸展身體前側和強化背側|按摩腹部器官|打開胸腔，提升呼吸容量',
  '懷孕、腹部手術後避免');
P('parsva-dhanurasana', 'Parsva Dhanurasana', '側弓式', 'Side Bow', 'back',
  { t1: 100, t2: 118, hd: 125, a1: -127, a2: -127, ah: -127, l1: -125, l2: 140, lf: 150 },
  'quad psoas rect pec obl', 'erec gmax ham', 'obl add',
  '側滾維持弓形，強化核心整體控制|按摩腹部側面|左右各一次，平衡身體',
  '肩膀不穩時先熟練弓式');
P('ustrasana', 'Ustrasana', '駱駝式', 'Camel', 'back',
  { t1: 205, t2: 252, hd: 305, a1: -15, a2: -15, ah: -15, l1: -15, l2: -90, lf: -90 },
  'rect psoas quad pec neck tib', 'erec gmax ham tri', 'add',
  '深度伸展身體前側，從大腿到喉嚨|強化背部和臀部|打開胸腔，激勵精神',
  '頸部不適時下巴微收；髖部保持在膝蓋正上方');
P('laghu-vajrasana', 'Laghu Vajrasana', '小雷電式', 'Little Thunderbolt', 'back',
  { t1: 215, t2: 285, hd: 340, a1: -5, a2: -5, ah: -80, l1: 35, l2: -90, lf: -90 },
  'quad psoas rect pec', 'quad erec gmax', 'add tri',
  '極度強化股四頭肌（離心控制）|深度後彎，打開胸椎|培養勇氣和信任',
  '只在駱駝式穩定後練習');
P('kapotasana', 'Kapotasana', '鴿王式（跪姿）', 'Pigeon (Kneeling)', 'back',
  { t1: 218, t2: 300, hd: 355, a1: 10, a2: -80, ah: -90, l1: 15, l2: -90, lf: -90 },
  'rect psoas quad pec lat delt', 'erec gmax tri', 'add serr',
  '中級序列的後彎高峰，打開整條身體前側|大幅增加胸椎和肩膀的活動度|刺激神經系統和內分泌',
  '需要老師指導；下背有壓迫感時退回');
P('supta-vajrasana', 'Supta Vajrasana', '臥雷電式', 'Reclining Thunderbolt', 'back',
  { t1: 240, t2: 300, hd: 330, a1: -80, a2: 30, l1: 50, l2: -100, lf: -90, seat: false },
  'rect psoas quad rot pec', 'erec', 'add',
  '蓮花坐姿中的後彎，打開喉嚨和胸口|強化背部|傳統上由老師扶住膝蓋',
  '沒有穩定的蓮花坐時不要做');
P('bakasana', 'Bakasana', '鶴式', 'Crane', 'arm',
  { t1: 72, t2: 76, hd: 90, a1: 2, a2: 2, ah: 90, l1: 52, l2: -128, lf: -140, seat: false },
  'erec', 'tri serr rect delt fore add psoas', 'pec',
  '強化手臂、手腕和核心|A 式從下犬跳入，B 式訓練跳躍控制|提升專注和勇氣',
  '在前方放枕頭防止往前摔');
P('bharadvajasana', 'Bharadvajasana', '巴拉瓦伽扭轉', "Bharadvaja's Twist", 'twist',
  { a1: -60, a2: 30, b1: 70, b2: 20, l1: 82, l2: -100, lf: -90, m1: 88, m2: -92, mf: -92 },
  'obl erec quad rot', 'obl', 'rect',
  '溫和扭轉，緩解背部緊繃|伸展股四頭肌和髖部|後彎之後的中和',
  '膝蓋不適時把半蓮花改成簡單盤腿');
P('ardha-matsyendrasana', 'Ardha Matsyendrasana', '半魚王式', 'Half Lord of the Fishes', 'twist',
  { a1: -35, a2: 0, ah: 90, b1: 110, b2: 20, l1: 140, l2: 5, lf: 92, m1: 90, m2: -90, mf: -90 },
  'obl erec gmax rot', 'obl', 'add',
  '扭轉脊椎，增加旋轉活動度|伸展臀部外側|刺激消化和排毒',
  '保持坐骨著地，不要為了扭轉犧牲脊椎延長');
P('eka-pada-sirsasana', 'Eka Pada Sirsasana', '單腿繞頭式', 'Foot-Behind-Head', 'hip',
  { t1: 168, t2: 165, hd: 170, a1: 60, a2: 150, ah: 170, l1: 185, l2: -95, lf: -80, m1: 90, m2: 90, mf: 175 },
  'ham gmax rot add erec', 'neck erec', 'rect psoas',
  '極度開展髖關節和大腿後側|強化頸部和上背|中級序列的柔軟度挑戰',
  '只在老師指導下練；頸部或膝蓋有傷時避免');
P('dwi-pada-sirsasana', 'Dwi Pada Sirsasana', '雙腿繞頭式', 'Both Feet Behind Head', 'hip',
  { t1: 168, t2: 165, hd: 170, a1: 60, a2: 150, ah: 170, l1: 185, l2: -95, lf: -80 },
  'ham gmax rot add erec', 'neck erec rect', 'psoas',
  '雙側髖部極致開展|強化頸部、背部和核心|為瑜伽睡眠式做準備',
  '頸部、下背或膝蓋有傷時避免');
P('yoganidrasana', 'Yoganidrasana', '瑜伽睡眠式', 'Yogic Sleep', 'hip',
  { t1: 270, t2: 270, hd: 265, a1: 120, a2: 200, l1: 246, l2: -60, lf: -15, seat: false },
  'ham gmax rot erec add', 'rect', 'neck',
  '仰躺時深度開展髖部，背部有地面支撐|按摩腹部器官|安定心神',
  '頸部受傷時避免把雙腿壓在頭後');
P('tittibhasana', 'Tittibhasana', '螢火蟲式', 'Firefly', 'arm',
  { t1: 110, t2: 105, hd: 100, a1: 2, a2: 2, ah: 90, l1: 100, l2: 100, lf: 160, seat: false },
  'ham add', 'tri serr rect psoas quad', 'delt fore',
  '強化手臂和核心|伸展大腿後側和內收肌|A–D 四個變化包含前彎和走步',
  '手腕受傷時避免');
P('pincha-mayurasana', 'Pincha Mayurasana', '前臂倒立', 'Forearm Balance', 'inv',
  { t1: -4, t2: 8, hd: -30, a1: 0, a2: -90, ah: -90, l1: 176, l2: 176, lf: 185, seat: false },
  'lat pec rect', 'delt trap tri serr erec', 'obl add',
  '強化肩膀和上背|倒轉體式，增加大腦血流|培養平衡和信心',
  '靠牆練習；肩膀不穩或高血壓時避免');
P('karandavasana', 'Karandavasana', '野鴨式', 'Duck', 'arm',
  { t1: -30, t2: -20, hd: -50, a1: 0, a2: -90, ah: -90, l1: -70, l2: 60, lf: 60, seat: false },
  'erec gmax rot', 'rect psoas delt tri serr trap', 'add',
  '從前臂倒立放下蓮花到手臂上再回去|極度強化核心和肩膀|中級序列中最考驗控制力的體式',
  '先熟練前臂倒立和蓮花坐');
P('mayurasana', 'Mayurasana', '孔雀式', 'Peacock', 'arm',
  { t1: 92, t2: 94, hd: 96, a1: -38, a2: 0, ah: -90, l1: -88, l2: -88, lf: -88, seat: false },
  'fore', 'rect erec gmax tri pec ham', 'delt serr',
  '手肘壓在腹部，傳統上認為能強化消化（消化之火）|強化手臂、手腕和整條背側|鍛鍊全身水平平衡',
  '懷孕、高血壓或腹部問題時避免');
P('nakrasana', 'Nakrasana', '鱷魚式', 'Crocodile', 'arm',
  { t1: 88, t2: 90, hd: 95, a1: -88, a2: 2, ah: 90, l1: -88, l2: -89, lf: -5 },
  'rect', 'tri pec serr rect delt', 'quad obl erec',
  '在四柱支撐中前後跳躍|爆發性強化手臂和胸|鍛鍊全身整合',
  '手腕或肩膀疲勞時改為停留四柱');
P('vatayanasana', 'Vatayanasana', '馬面式', 'Horse Face', 'hip',
  { a1: 60, a2: 170, ah: 180, b1: 60, b2: 170, bh: 180, l1: 2, l2: 160, lf: 160, m1: 90, m2: 0, mf: 90 },
  'rot quad delt trap', 'quad gmed', 'add erec',
  '半蓮花跪姿，強化平衡|鷹式手臂伸展上背和肩胛之間|開展髖部',
  '膝蓋著地那側要墊毯子');
P('parighasana', 'Parighasana', '門閂式', 'Gate Bolt', 'twist',
  { v: 'f', t1: 115, t2: 110, hd: 105, a1: 105, a2: 105, b1: 150, b2: 110, l1: 0, l2: -92, lf: -92, m1: 55, m2: 55, mf: 120 },
  'obl lat add ham', 'obl', 'quad',
  '伸展體側和背闊肌|扭轉打開胸口|伸展伸直腿的大腿後側和內收肌',
  '膝蓋不適時在下方墊毯子');
P('gomukhasana', 'Gomukhasana', '牛面式', 'Cow Face', 'hip',
  { a1: 178, a2: 5, ah: 0, b1: -20, b2: 170, bh: 180, l1: 85, l2: -95, lf: -90 },
  'rot gmed tri pec delt', 'trap delt', 'erec',
  '伸展臀部外側和梨狀肌|雙手背後相扣，打開肩膀|改善姿勢，打開胸口',
  '雙手碰不到時用繩子連接');
P('supta-urdhva-pada-vajrasana', 'Supta Urdhva Pada Vajrasana', '臥雷電上舉腿', 'Reclining Thunderbolt Twist', 'twist',
  { a1: -40, a2: 60, b1: 80, b2: 20, l1: 82, l2: -100, lf: -90 },
  'obl rot erec', 'obl rect', 'rect',
  '從肩立滾起進入蓮花扭轉|鍛鍊滾動的核心控制|扭轉脊椎，平衡前面的後彎',
  '頸部受傷時避免滾動');
P('mukta-hasta-sirsasana', 'Mukta Hasta Sirsasana', '自由手頭倒立', 'Free-Hands Headstand', 'inv',
  { t1: 0, t2: 0, hd: 0, a1: -50, a2: -50, ah: -90, l1: 180, l2: 180, lf: 190, seat: false },
  '', 'delt trap rect serr', 'neck erec add',
  '在不同手位中訓練倒立平衡（A、B、C）|強化肩膀和核心|提升身體覺察',
  '頸部受傷或高血壓時避免；先熟練一般頭倒立');
P('baddha-hasta-sirsasana', 'Baddha Hasta Sirsasana', '束手頭倒立', 'Bound-Hands Headstand', 'inv',
  { t1: 0, t2: 0, hd: 0, a1: -25, a2: -90, ah: -90, l1: 180, l2: 180, lf: 190, seat: false },
  '', 'delt trap rect serr tri', 'neck erec add',
  '四種前臂位置的頭倒立（A–D）|強化肩膀，減少頸部負擔|完成中級序列',
  '頸部受傷或高血壓時避免');

/* ---------- 創意流動體式 ---------- */
P('table', 'Bharmanasana', '四足跪姿（繞圈）', 'Tabletop', 'core',
  { t1: 98, t2: 98, hd: 104, a1: 2, a2: 2, ah: 90, l1: 0, l2: -90, lf: -90 },
  '', 'rect serr', 'erec delt fore gmax',
  '雙手雙膝穩定支撐，讓脊椎回到中立位|髖部和肩膀畫圈，溫和潤滑關節|喚醒核心，為後面的流動做準備',
  '膝蓋不適時墊毯子；手腕不適可握拳或改前臂著地');
P('marjaryasana', 'Marjaryasana', '貓式', 'Cat', 'core',
  { t1: 114, t2: 90, hd: 30, a1: 2, a2: 2, ah: 90, l1: 0, l2: -90, lf: -90 },
  'erec trap lat', 'rect serr', 'delt fore',
  '吐氣拱背，伸展整條背部|收縮腹部，喚醒深層核心|和牛式交替，讓脊椎一節一節活動',
  '頸部放鬆，不要用力把頭往下壓', 1);
P('bitilasana', 'Bitilasana', '牛式', 'Cow', 'core',
  { t1: 86, t2: 108, hd: 140, a1: 2, a2: 2, ah: 90, l1: 0, l2: -90, lf: -90 },
  'rect pec neck', 'erec', 'delt fore',
  '吸氣打開胸口，伸展身體前側|活動胸椎，改善駝背|和貓式交替，配合呼吸暖身',
  '下背不要過度塌陷，肚臍微微內收', 1);
P('bird-dog', 'Dandayamana Bharmanasana', '指針式', 'Bird Dog', 'core',
  { t1: 96, t2: 96, hd: 100, a1: 2, a2: 2, ah: 90, b1: 92, b2: 92, bh: 92, l1: -92, l2: -92, lf: -95, m1: 0, m2: -90, mf: -90 },
  '', 'gmax erec delt', 'rect obl gmed serr',
  '訓練對側手腳的協調和平衡|強化臀部和背部，保護下背|穩定骨盆，建立核心控制',
  '骨盆保持水平，不要往抬腿那側翻');
P('uttana-shishosana', 'Uttana Shishosana', '延展小狗式（大貓）', 'Extended Puppy', 'rest',
  { t1: 50, t2: 66, hd: 60, a1: 98, a2: 98, ah: 98, l1: 0, l2: -90, lf: -90 },
  'lat pec delt erec', '', 'quad',
  '深度伸展肩膀和背闊肌|打開胸椎，為後彎和倒立做準備|讓心跳緩和，可作為收尾放鬆',
  '肩膀不適時雙手分開一點；可在胸口下墊枕頭');
P('ashta-chandrasana', 'Ashta Chandrasana', '高弓步', 'High Lunge', 'stand',
  { t1: 176, t2: 180, hd: 186, a1: 176, a2: 178, l1: 86, l2: 2, lf: 92, m1: -65, m2: -65, mf: 20 },
  'psoas quad calf', 'quad gmax delt', 'add obl gmed',
  '伸展後腿的髂腰肌，平衡久坐|強化前腿和臀部|訓練平衡，延伸整個身體前側',
  '前膝在腳踝正上方；後腳跟往後推，不要往內倒');
P('parivrtta-ashta-chandrasana', 'Parivrtta Ashta Chandrasana', '高弓步扭轉', 'Revolved High Lunge', 'twist',
  { t1: 138, t2: 142, hd: 150, a1: 60, a2: 150, ah: 160, b1: 70, b2: 150, bh: 160, l1: 86, l2: 2, lf: 92, m1: -65, m2: -65, mf: 20 },
  'obl erec psoas', 'quad gmax obl', 'add gmed',
  '扭轉脊椎，按摩腹部器官|強化腿部，同時考驗平衡|伸展後腿髂腰肌和背部',
  '從胸椎開始轉，不要只轉脖子；下背不適時後膝著地');
P('anjaneyasana', 'Anjaneyasana', '低弓步後彎', 'Low Lunge Backbend', 'back',
  { t1: 192, t2: 214, hd: 236, a1: 200, a2: 206, l1: 92, l2: 0, lf: 90, m1: -20, m2: -94, mf: -94 },
  'psoas quad rect pec', 'erec gmax', 'add obl',
  '深度伸展髂腰肌和大腿前側|溫和的後彎，打開胸口和肩膀|為輪式、舞王等後彎做準備',
  '後膝墊毯子；不要把重量壓在下背，延長再後彎');
P('viparita-virabhadrasana', 'Viparita Virabhadrasana', '反轉戰士', 'Reverse Warrior', 'stand',
  { v: 'f', t1: 196, t2: 212, hd: 210, a1: 205, a2: 212, b1: -24, b2: -14, l1: 88, l2: 0, lf: 90, m1: -63, m2: -63, mf: 65 },
  'obl lat psoas', 'quad gmax delt', 'add gmed',
  '伸展身體側邊和背闊肌|保持前腿彎曲，持續強化大腿|和戰士二式交替，形成流動',
  '後手輕放在後腿，不要壓；前膝保持彎曲');
P('baddha-virabhadrasana', 'Baddha Virabhadrasana', '謙卑勇士', 'Humble Warrior', 'stand',
  { t1: 82, t2: 60, hd: 44, a1: 176, a2: 176, ah: 176, l1: 88, l2: 2, lf: 92, m1: -65, m2: -65, mf: 45 },
  'pec delt ham psoas', 'quad', 'gmax add obl',
  '打開肩膀和胸口|伸展後腿和髖部|低頭前彎，讓心安靜下來',
  '肩膀緊時可以抓毛巾；高血壓者不要停留太久');
P('utkata-konasana', 'Utkata Konasana', '女神式', 'Goddess', 'stand',
  { v: 'f', hd: 180, a1: 90, a2: 180, ah: 180, b1: -90, b2: 180, bh: 180, l1: 70, l2: 6, lf: 90, m1: -70, m2: -6, mf: -90 },
  'add', 'quad gmax gmed', 'erec delt trap',
  '強化大腿和臀部|打開髖部和大腿內側|手臂仙人掌，同時鍛鍊肩膀',
  '膝蓋朝向腳尖方向；尾骨往下，不要翹臀');
P('malasana', 'Malasana', '花環式', 'Garland', 'hip',
  { t1: 164, t2: 170, hd: 176, a1: 66, a2: 150, ah: 160, l1: 100, l2: -16, lf: 90, seat: false },
  'add calf erec gmax', 'tib', 'rect',
  '打開髖部和骨盆底|伸展小腿和下背|幫助消化，平衡久坐',
  '腳跟碰不到地時墊毯子；膝蓋不適時坐在磚上');
P('virabhadrasana-c', 'Virabhadrasana C', '英雄三', 'Warrior III', 'bal',
  { t1: 90, t2: 90, hd: 96, a1: 92, a2: 92, ah: 92, l1: 0, l2: 0, lf: 90, m1: -90, m2: -90, mf: -4, seat: false },
  'ham', 'gmax erec ham quad delt', 'gmed calf rect',
  '強化站立腿、臀部和整條背|訓練平衡和專注|讓身體成為一直線，建立核心控制',
  '骨盆保持水平；平衡不穩時手扶牆或磚');
P('ardha-chandrasana', 'Ardha Chandrasana', '半月式', 'Half Moon', 'bal',
  { v: 'f', t1: 78, t2: 82, hd: 96, a1: 2, a2: 2, ah: 0, b1: 180, b2: 180, bh: 180, l1: -4, l2: -4, lf: 120, m1: -92, m2: -92, mf: -90, seat: false },
  'add ham', 'gmed gmax quad obl', 'delt erec calf',
  '強化站立腿的臀中肌和大腿|打開髖部和胸口|訓練平衡和身體的空間感',
  '手碰不到地時用磚；膝蓋不要鎖死');
P('garudasana', 'Garudasana', '老鷹式', 'Eagle', 'bal',
  { t1: 160, t2: 168, hd: 176, a1: 80, a2: 164, ah: 170, b1: 76, b2: 160, bh: 166, l1: 50, l2: -16, lf: 90, m1: 58, m2: -34, mf: 30, seat: false },
  'trap delt rot gmed', 'quad add', 'calf tib rect',
  '伸展上背和肩胛之間|強化腳踝和大腿|收攏四肢，訓練專注',
  '腳纏不住時，上方的腳尖點地即可；膝蓋不適時避免');
P('natarajasana', 'Natarajasana', '舞王式', "Dancer's Pose", 'bal',
  { t1: 122, t2: 128, hd: 140, a1: 138, a2: 142, b1: -138, b2: -150, bh: -150, l1: 0, l2: 0, lf: 90, m1: -122, m2: 168, mf: 200, seat: false },
  'psoas quad pec rect delt', 'gmax erec ham', 'gmed calf obl',
  '深度伸展大腿前側、髂腰肌和胸口|強化站立腿和背部|訓練平衡中的後彎',
  '腳往後踢手，而不是用手拉腳；下背不適時減少幅度');
P('vrksasana', 'Vrksasana', '樹式（可側彎）', 'Tree', 'bal',
  { v: 'f', hd: 180, a1: 172, a2: 188, ah: 180, b1: 188, b2: 172, bh: 180, l1: 0, l2: 0, lf: 90, m1: -60, m2: 62, mf: 12, seat: false },
  'add rot', 'gmed calf', 'tib quad rect',
  '強化腳踝和站立腿|打開彎曲腿的髖部|雙手上舉後可左右側彎，伸展身體側邊',
  '腳掌放在小腿或大腿內側，避開膝蓋');
P('vasisthasana', 'Vasisthasana', '側板式', 'Side Plank', 'arm',
  { v: 'f', t1: 106, t2: 106, hd: 104, a1: 2, a2: 2, ah: 90, b1: 180, b2: 180, bh: 180, l1: -74, l2: -74, lf: 16, seat: false },
  '', 'obl gmed delt tri serr', 'rect fore add',
  '強化側腹和臀中肌|鍛鍊手臂、肩膀和手腕|訓練身體成一直線的整體力量',
  '手腕不適時改前臂著地；下方膝蓋可著地減輕重量');
P('vasisthasana-b', 'Vasisthasana B', '抓腳側板', 'Side Plank with Big-Toe Hold', 'arm',
  { v: 'f', t1: 106, t2: 106, hd: 104, a1: 2, a2: 2, ah: 90, b1: 172, b2: 172, bh: 172, l1: -74, l2: -74, lf: 16, m1: 172, m2: 172, mf: 200, seat: false },
  'ham add', 'obl gmed delt tri', 'rect fore',
  '在側板中伸展大腿後側和內側|強化側腹和肩膀|考驗平衡和柔軟度的結合',
  '抓不到腳趾時屈膝或用毛巾；肩膀疼痛時避免');
P('dolphin', 'Ardha Pincha Mayurasana', '海豚式', 'Dolphin', 'arm',
  { t1: 53, t2: 40, hd: 30, a1: 12, a2: 92, ah: 92, l1: -47, l2: -47, lf: 65 },
  'ham calf lat delt', 'serr delt trap', 'rect fore',
  '強化肩膀和上背|伸展大腿後側和小腿|前臂倒立和頭倒立的基礎準備',
  '手肘與肩同寬，不要往外開；大腿後側緊時屈膝');
P('parsva-bakasana', 'Parsva Bakasana', '側烏鴉', 'Side Crow', 'arm',
  { t1: 74, t2: 78, hd: 92, a1: 4, a2: 4, ah: 90, l1: 58, l2: -124, lf: -136, seat: false },
  'erec', 'obl tri serr fore rect delt', 'add pec',
  '強化手臂、手腕和側腹|結合扭轉和手臂平衡|培養勇氣和身體控制',
  '先練扭轉椅子式；在臉前放枕頭');
P('eka-pada-rajakapotasana', 'Eka Pada Rajakapotasana (Prep)', '鴿式', 'Pigeon', 'hip',
  { t1: 174, t2: 184, hd: 190, a1: 10, a2: 10, ah: 90, l1: 90, l2: -100, lf: -100, m1: -83, m2: -83, mf: -83 },
  'rot gmax psoas quad', 'erec', 'obl',
  '深度伸展前腿臀部和梨狀肌|伸展後腿的髂腰肌|可前彎停留較久，釋放髖部的緊繃',
  '前膝不適時在臀下墊毯子；骨盆保持水平');
P('utthan-pristhasana', 'Utthan Pristhasana', '臥龍', 'Lizard', 'hip',
  { t1: 70, t2: 86, hd: 96, a1: 2, a2: 92, ah: 92, l1: 92, l2: 0, lf: 90, m1: -68, m2: -68, mf: -10 },
  'psoas rot add ham', 'quad', 'delt serr',
  '深度打開髖部和大腿內側|伸展後腿的髂腰肌|為鴿式、側烏鴉等體式做準備',
  '前臂碰不到地時用磚；後膝可以著地');
P('parivrtta-janu-sirsasana', 'Parivrtta Janu Sirsasana', '坐姿側彎', 'Revolved Head-to-Knee', 'fold',
  { v: 'f', t1: 136, t2: 116, hd: 116, a1: 86, a2: 88, b1: 116, b2: 100, bh: 96, l1: 90, l2: 90, lf: 180, m1: -90, m2: 90, mf: 90 },
  'lat obl ham add', 'obl', 'erec',
  '伸展身體側邊、背闊肌和肋間|伸展大腿後側和內側|打開胸腔，幫助呼吸更深',
  '保持胸口朝上，不要往前塌；坐骨不平時墊毯子');
P('ananda-balasana', 'Ananda Balasana', '快樂嬰兒', 'Happy Baby', 'hip',
  { t1: 270, t2: 270, hd: 270, a1: 140, a2: 160, ah: 160, l1: -148, l2: 180, lf: 90 },
  'add gmax ham erec', '', '',
  '溫和打開髖部和大腿內側|放鬆下背和骶骨|讓神經系統平靜，適合收尾',
  '頭和肩膀留在地上；懷孕後期避免');
P('setu-bandha-sarvangasana', 'Setu Bandha Sarvangasana', '仰臥橋式', 'Bridge', 'back',
  { t1: -50, t2: -76, hd: -90, a1: 92, a2: 92, ah: 92, l1: 96, l2: 0, lf: 90 },
  'psoas quad rect pec', 'gmax ham erec', 'add',
  '強化臀部、大腿後側和背部|打開胸口和髖屈肌|輪式的準備，也可作為溫和收尾',
  '膝蓋與腳同寬不外開；頸部不適時不要轉頭');
P('sukhasana', 'Sukhasana', '簡易坐（呼吸・冥想）', 'Easy Seat', 'seat',
  { a1: 14, a2: 60, ah: 80, l1: 82, l2: -100, lf: -90 },
  'rot add', '', 'erec',
  '舒適坐姿，適合呼吸法和冥想|讓脊椎延伸、心神安定|在大休息前整合練習',
  '膝蓋高於髖部時坐在毯子或磚上', 10);

P('vajrasana', 'Vajrasana', '金剛跪', 'Thunderbolt', 'seat',
  { a1: 10, a2: 70, ah: 80, l1: 70, l2: -88, lf: -88, seat: false },
  'quad tib', '', 'erec',
  '跪坐在腳跟上，脊椎自然延伸|伸展大腿前側和腳背|適合做肩頸、脊椎暖身和呼吸練習',
  '膝蓋不適時在大腿和小腿之間墊毯子');
P('phalakasana', 'Phalakasana', '棒式', 'Plank', 'arm',
  { t1: 113, t2: 113, hd: 118, a1: 2, a2: 2, ah: 90, l1: -67, l2: -67, lf: 2, seat: false },
  '', 'rect tri serr delt', 'gmax quad fore erec',
  '強化核心、手臂和肩膀|讓身體成一直線，建立整體張力|四柱支撐和手臂平衡的基礎',
  '肩膀在手腕正上方；臀部不要過高或塌腰');
P('ardha-hanumanasana', 'Ardha Hanumanasana', '半神猴', 'Half Splits', 'fold',
  { t1: 108, t2: 96, hd: 92, a1: 4, a2: 4, ah: 90, l1: 60, l2: 60, lf: 172, m1: 0, m2: -90, mf: -90 },
  'ham calf erec', 'quad', 'psoas',
  '伸展前腿的大腿後側和小腿|為神猴式和前彎做準備|可以和低弓步交替做動態流動',
  '後膝墊毯子；大腿後側緊時手放磚上、前膝微彎');
P('apanasana', 'Apanasana', '雙膝抱胸', 'Knees to Chest', 'rest',
  { t1: 270, t2: 270, hd: 264, a1: 150, a2: 120, ah: 110, l1: -140, l2: 70, lf: 160 },
  'erec gmax', '', '',
  '放鬆下背和骶骨|溫和按摩腹部|收操時讓身體回到中立、安靜下來',
  '頸部放鬆；頭找膝蓋時用腹部捲起，不要拉扯脖子');
/* ---------- 結束體式 ---------- */
P('urdhva-dhanurasana', 'Urdhva Dhanurasana', '上弓式（輪式）', 'Wheel', 'back',
  { t1: 250, t2: 320, hd: 0, a1: 0, a2: 0, ah: 90, l1: 45, l2: -15, lf: 90 },
  'rect psoas pec quad lat delt', 'erec gmax ham tri trap', 'add serr',
  '全面打開身體前側和肩膀|強化手臂、背部、臀部和腿|激勵精神，提升能量',
  '腕、肩或下背有傷時避免；雙腳不要外八', 10);
P('salamba-sarvangasana', 'Salamba Sarvangasana', '肩立式', 'Supported Shoulderstand', 'inv',
  { t1: 2, t2: 0, hd: -92, a1: 92, a2: 178, ah: 180, l1: 180, l2: 180, lf: 200 },
  'neck trap erec', 'rect gmax quad tri', 'delt add',
  '倒轉體式之母，幫助靜脈回流|鎮定神經系統|傳統認為能調節甲狀腺',
  '頸部受傷、高血壓、生理期避免；肩下可墊毯子', 10);
P('halasana', 'Halasana', '犁式', 'Plow', 'inv',
  { t1: -14, t2: -8, hd: -92, a1: 88, a2: 88, ah: 90, l1: -58, l2: -58, lf: -30 },
  'ham erec neck trap calf', 'rect psoas quad', 'tri delt',
  '伸展整條脊椎和頸後|伸展大腿後側|安定心神',
  '頸部受傷時避免；腳碰不到地時用磚支撐', 10);
P('karnapidasana', 'Karnapidasana', '膝碰耳犁式', 'Ear-Pressure', 'inv',
  { t1: -40, t2: -30, hd: -95, a1: 88, a2: 88, ah: 90, l1: -20, l2: -90, lf: -90 },
  'erec neck trap gmax', 'rect', 'delt',
  '最大程度彎曲脊椎|膝蓋蓋住耳朵，向內收攝感官|放鬆背部',
  '頸部受傷時避免', 10);
P('urdhva-padmasana', 'Urdhva Padmasana', '肩立蓮花式', 'Upward Lotus', 'inv',
  { t1: 5, t2: 0, hd: -92, a1: 195, a2: 195, l1: 210, l2: 80, lf: 80 },
  'rot add neck trap', 'rect tri delt', 'erec',
  '在倒轉中開展髖部|強化手臂和核心平衡|按摩腹部',
  '沒有穩定的蓮花坐時不要做', 10);
P('pindasana', 'Pindasana', '肩立胎兒式', 'Embryo in Shoulderstand', 'inv',
  { t1: -20, t2: -10, hd: -92, a1: -70, a2: 20, l1: -40, l2: 60, lf: 60 },
  'erec neck trap rot', 'rect', 'add',
  '把蓮花帶向胸口，深度彎曲脊椎|按摩腹部器官|收攝感官',
  '頸部受傷時避免', 10);
P('matsyasana', 'Matsyasana', '魚式', 'Fish', 'back',
  { t1: 255, t2: 245, hd: -15, a1: 70, a2: 80, ah: 90, l1: 90, l2: -90, lf: -80 },
  'rect psoas pec neck quad', 'erec trap tri', 'rot',
  '中和肩立式對頸部的彎曲|打開胸口和喉嚨|擴張肺部',
  '頭頂只放少量重量；頸部受傷時避免', 10);
P('uttana-padasana', 'Uttana Padasana', '伸展腿式', 'Extended Leg', 'core',
  { t1: 255, t2: 245, hd: -15, a1: 135, a2: 135, l1: 135, l2: 135, lf: 150 },
  'rect pec neck', 'psoas rect quad erec delt', 'add',
  '強化腹部和髖屈肌|維持胸口上提，強化背部|結束倒轉序列',
  '頸部不適時改為魚式', 10);
P('sirsasana', 'Sirsasana', '頭倒立', 'Headstand', 'inv',
  { t1: 0, t2: 0, hd: 0, a1: -28, a2: 88, ah: 88, l1: 180, l2: 180, lf: 190, seat: false },
  '', 'delt trap tri serr rect', 'erec quad add neck',
  '體式之王：增加大腦血流，提升專注|強化肩膀、手臂和核心|培養平衡和冷靜',
  '頸部受傷、高血壓、青光眼避免；重量主要放在前臂', 10);
P('sirsasana-b', 'Ardha Sirsasana', '半頭倒立（腿平舉）', 'Half Headstand', 'inv',
  { t1: 0, t2: 0, hd: 0, a1: -28, a2: 88, ah: 88, l1: -90, l2: -90, lf: -100, seat: false },
  'ham erec', 'psoas rect delt trap', 'neck',
  '強化核心和髖屈肌|伸展大腿後側|訓練控制和耐力',
  '同頭倒立', 10);
P('balasana', 'Balasana', '嬰兒式', "Child's Pose", 'rest',
  { t1: 78, t2: 98, hd: 60, a1: -80, a2: -85, ah: -90, l1: 70, l2: -92, lf: -92, seat: false },
  'erec gmax quad tib lat', '', '',
  '倒立之後讓血液回流平衡|溫和伸展背部和腳踝|休息和恢復',
  '膝蓋不適時在膝後墊毯子', 10);
P('baddha-padmasana', 'Baddha Padmasana', '束縛蓮花式', 'Bound Lotus', 'hip',
  { a1: -30, a2: 40, l1: 82, l2: -100, lf: -90 },
  'rot add pec delt quad', 'erec trap', 'rect',
  '背後抓腳趾，深度打開肩膀|蓮花坐開展髖部|收束能量',
  '沒有穩定的蓮花坐時不要做', 10);
P('yoga-mudra', 'Yoga Mudra', '瑜伽身印', 'Sealed Yoga Pose', 'fold',
  { t1: 86, t2: 94, hd: 84, a1: 284, a2: 261, l1: 82, l2: -100, lf: -90, ah: 261 },
  'erec rot pec delt', 'rect', 'add',
  '在束縛蓮花中前彎，額頭碰地|刺激腹部和消化|向內收攝，準備靜坐',
  '同束縛蓮花式', 10);
P('padmasana', 'Padmasana', '蓮花坐', 'Lotus', 'hip',
  { a1: 14, a2: 60, ah: 80, l1: 82, l2: -100, lf: -90 },
  'rot add quad tib', 'erec', 'rect',
  '穩定的冥想坐姿|開展髖部，強化脊椎延長|安定心神，練習呼吸',
  '膝蓋有任何刺痛就改成半蓮花或簡單盤腿', 10);
P('utpluthih', 'Utpluthih', '提升式', 'Scale', 'arm',
  { a1: 0, a2: 0, ah: 90, l1: 100, l2: -100, lf: -90, seat: false },
  'rot', 'tri rect psoas serr delt', 'fore',
  '強化手臂和核心|呼吸強而有力，產生最後的熱能|結束序列前的收束',
  '手腕受傷時避免；撐不起時可在手下墊磚', 10);
P('savasana', 'Savasana', '大休息', 'Corpse', 'rest',
  { t1: 270, t2: 270, hd: 270, a1: 95, a2: 95, ah: 95, l1: 85, l2: 85, lf: 160 },
  '', '', '',
  '讓身體吸收練習的效果|深度放鬆神經系統|降低心率和血壓',
  '下背不適時在膝蓋下墊捲起的毯子', 10);

/* ===== Ashtanga fixed sequences =====
   Item: {id, br?, v? (variant), side? (true = right & left), reps?, cnt? (vinyasa count name), bt? ('吸'|'吐'), vc? (total vinyasa count)}
   Group: {group:'title', reps, items:[...]} */

const SUN_A_STEPS = [
  { id: 'samasthiti', cnt: 'Samasthitih', bt: '吐', br: 1 },
  { id: 'urdhva-hastasana', cnt: 'Ekam', bt: '吸', br: 1 },
  { id: 'uttanasana', cnt: 'Dve', bt: '吐', br: 1 },
  { id: 'ardha-uttanasana', cnt: 'Trīṇi', bt: '吸', br: 1 },
  { id: 'chaturanga', cnt: 'Catvāri', bt: '吐', br: 1 },
  { id: 'urdhva-mukha', cnt: 'Pañca', bt: '吸', br: 1 },
  { id: 'adho-mukha', cnt: 'Ṣaṭ', bt: '吐', br: 5 },
  { id: 'ardha-uttanasana', cnt: 'Sapta', bt: '吸', br: 1 },
  { id: 'uttanasana', cnt: 'Aṣṭau', bt: '吐', br: 1 },
  { id: 'urdhva-hastasana', cnt: 'Nava', bt: '吸', br: 1 },
  { id: 'samasthiti', cnt: 'Samasthitih', bt: '吐', br: 1 },
];
const SUN_B_STEPS = [
  { id: 'utkatasana', cnt: 'Ekam', bt: '吸', br: 1 },
  { id: 'uttanasana', cnt: 'Dve', bt: '吐', br: 1 },
  { id: 'ardha-uttanasana', cnt: 'Trīṇi', bt: '吸', br: 1 },
  { id: 'chaturanga', cnt: 'Catvāri', bt: '吐', br: 1 },
  { id: 'urdhva-mukha', cnt: 'Pañca', bt: '吸', br: 1 },
  { id: 'adho-mukha', cnt: 'Ṣaṭ', bt: '吐', br: 1 },
  { id: 'virabhadrasana-a', cnt: 'Sapta', bt: '吸', br: 1, sd: '右' },
  { id: 'chaturanga', cnt: 'Aṣṭau', bt: '吐', br: 1 },
  { id: 'urdhva-mukha', cnt: 'Nava', bt: '吸', br: 1 },
  { id: 'adho-mukha', cnt: 'Daśa', bt: '吐', br: 1 },
  { id: 'virabhadrasana-a', cnt: 'Ekādaśa', bt: '吸', br: 1, sd: '左' },
  { id: 'chaturanga', cnt: 'Dvādaśa', bt: '吐', br: 1 },
  { id: 'urdhva-mukha', cnt: 'Trayodaśa', bt: '吸', br: 1 },
  { id: 'adho-mukha', cnt: 'Caturdaśa', bt: '吐', br: 5 },
  { id: 'ardha-uttanasana', cnt: 'Pañcadaśa', bt: '吸', br: 1 },
  { id: 'uttanasana', cnt: 'Ṣoḍaśa', bt: '吐', br: 1 },
  { id: 'utkatasana', cnt: 'Saptadaśa', bt: '吸', br: 1 },
  { id: 'samasthiti', cnt: 'Samasthitih', bt: '吐', br: 1 },
];

/* fundamental standing (shared by every series) */
const STANDING_FUND = [
  { id: 'padangusthasana', vc: 3 },
  { id: 'padahastasana', vc: 3 },
  { id: 'utthita-trikonasana', side: true, vc: 5 },
  { id: 'parivrtta-trikonasana', side: true, vc: 5 },
  { id: 'utthita-parsvakonasana', side: true, vc: 5 },
  { id: 'parivrtta-parsvakonasana', side: true, vc: 5 },
  { id: 'prasarita-padottanasana', v: 'A', vc: 5 },
  { id: 'prasarita-padottanasana', v: 'B', vc: 5 },
  { id: 'prasarita-padottanasana', v: 'C', vc: 5 },
  { id: 'prasarita-padottanasana', v: 'D', vc: 5 },
  { id: 'parsvottanasana', side: true, vc: 5 },
];
const STANDING_PRIMARY = [
  { id: 'utthita-hasta-padangusthasana', side: true, vc: 14 },
  { id: 'ardha-baddha-padmottanasana', side: true, vc: 9 },
  { id: 'utkatasana', vc: 13 },
  { id: 'virabhadrasana-a', side: true, vc: 16 },
  { id: 'virabhadrasana-b', side: true, vc: 16 },
];
const SEATED_PRIMARY = [
  { id: 'dandasana' },
  { id: 'paschimottanasana', v: 'A–C', vc: 16 },
  { id: 'purvottanasana', vc: 15 },
  { id: 'ardha-baddha-padma-paschimottanasana', side: true, vc: 22 },
  { id: 'triang-mukhaikapada-paschimottanasana', side: true, vc: 22 },
  { id: 'janu-sirsasana-a', side: true, vc: 22 },
  { id: 'janu-sirsasana-b', side: true, vc: 22 },
  { id: 'janu-sirsasana-c', side: true, vc: 22 },
  { id: 'marichyasana-a', side: true, vc: 22 },
  { id: 'marichyasana-b', side: true, vc: 22 },
  { id: 'marichyasana-c', side: true, vc: 18 },
  { id: 'marichyasana-d', side: true, vc: 18 },
  { id: 'navasana', reps: 5, vc: 13 },
  { id: 'bhujapidasana', vc: 15 },
  { id: 'kurmasana', vc: 16 },
  { id: 'supta-kurmasana', vc: 16 },
  { id: 'garbha-pindasana', vc: 15 },
  { id: 'kukkutasana', vc: 15 },
  { id: 'baddha-konasana', v: 'A–B', vc: 15 },
  { id: 'upavistha-konasana', v: 'A–B', vc: 15 },
  { id: 'supta-konasana', vc: 16 },
  { id: 'supta-padangusthasana', side: true, vc: 28 },
  { id: 'ubhaya-padangusthasana', vc: 15 },
  { id: 'urdhva-mukha-paschimottanasana', vc: 16 },
  { id: 'setu-bandhasana', vc: 15 },
];
const INTERMEDIATE = [
  { id: 'pasasana', side: true },
  { id: 'krounchasana', side: true },
  { id: 'shalabhasana', v: 'A' },
  { id: 'shalabhasana', v: 'B' },
  { id: 'bhekasana' },
  { id: 'dhanurasana' },
  { id: 'parsva-dhanurasana', side: true },
  { id: 'ustrasana' },
  { id: 'laghu-vajrasana' },
  { id: 'kapotasana', v: 'A' },
  { id: 'kapotasana', v: 'B' },
  { id: 'supta-vajrasana' },
  { id: 'bakasana', v: 'A' },
  { id: 'bakasana', v: 'B' },
  { id: 'bharadvajasana', side: true },
  { id: 'ardha-matsyendrasana', side: true },
  { id: 'eka-pada-sirsasana', side: true },
  { id: 'dwi-pada-sirsasana' },
  { id: 'yoganidrasana' },
  { id: 'tittibhasana', v: 'A' },
  { id: 'tittibhasana', v: 'B' },
  { id: 'tittibhasana', v: 'C' },
  { id: 'tittibhasana', v: 'D' },
  { id: 'pincha-mayurasana' },
  { id: 'karandavasana' },
  { id: 'mayurasana' },
  { id: 'nakrasana' },
  { id: 'vatayanasana', side: true },
  { id: 'parighasana', side: true },
  { id: 'gomukhasana', side: true, v: 'A' },
  { id: 'gomukhasana', side: true, v: 'B' },
  { id: 'supta-urdhva-pada-vajrasana', side: true },
  { id: 'mukta-hasta-sirsasana', v: 'A' },
  { id: 'mukta-hasta-sirsasana', v: 'B' },
  { id: 'mukta-hasta-sirsasana', v: 'C' },
  { id: 'baddha-hasta-sirsasana', v: 'A' },
  { id: 'baddha-hasta-sirsasana', v: 'B' },
  { id: 'baddha-hasta-sirsasana', v: 'C' },
  { id: 'baddha-hasta-sirsasana', v: 'D' },
];
const FINISHING = [
  { id: 'urdhva-dhanurasana', reps: 3 },
  { id: 'paschimottanasana', br: 10, v: '收尾' },
  { id: 'salamba-sarvangasana' },
  { id: 'halasana' },
  { id: 'karnapidasana' },
  { id: 'urdhva-padmasana' },
  { id: 'pindasana' },
  { id: 'matsyasana' },
  { id: 'uttana-padasana' },
  { id: 'sirsasana' },
  { id: 'sirsasana-b' },
  { id: 'balasana' },
  { id: 'baddha-padmasana' },
  { id: 'yoga-mudra' },
  { id: 'padmasana' },
  { id: 'utpluthih' },
  { id: 'savasana' },
];
FINISHING.forEach(it => { it.br = 10; });

/* Level 1 full: seated postures get a half vinyasa after each side */
function withVinyasa(list) {
  const out = [];
  for (const it of list) {
    if (it.side) {
      out.push(Object.assign({}, it, { side: false, sd: '右' }));
      out.push({ id: 'vinyasa', br: 3 });
      out.push(Object.assign({}, it, { side: false, sd: '左' }));
      out.push({ id: 'vinyasa', br: 3 });
    } else {
      out.push(it);
      if (it.id !== 'dandasana') out.push({ id: 'vinyasa', br: 3 });
    }
  }
  return out;
}
function splitSides(list) {
  const out = [];
  for (const it of list) {
    if (it.side) { out.push(Object.assign({}, it, { side: false, sd: '右' })); out.push(Object.assign({}, it, { side: false, sd: '左' })); }
    else out.push(it);
  }
  return out;
}

/* 1 級簡單版：省略較難的坐姿與倒立，收尾直接接三個蓮花式與大休息 */
const MPS_SKIP = ['janu-sirsasana-c', 'marichyasana-b', 'marichyasana-d', 'bhujapidasana', 'kurmasana', 'supta-kurmasana', 'garbha-pindasana', 'kukkutasana', 'upavistha-konasana', 'supta-konasana', 'ubhaya-padangusthasana', 'urdhva-mukha-paschimottanasana'];
const SEATED_MPS = SEATED_PRIMARY.filter(it => !MPS_SKIP.includes(it.id)).map(it => it.id === 'setu-bandhasana' ? { id: 'setu-bandha-sarvangasana', v: '簡單版' } : it);
const FINISHING_MPS = [
  { id: 'urdhva-dhanurasana', reps: 3 },
  { id: 'paschimottanasana', v: '收尾' },
  { id: 'baddha-padmasana' },
  { id: 'yoga-mudra' },
  { id: 'padmasana' },
  { id: 'savasana' },
].map(it => Object.assign(it, { br: 10 }));

const SEQUENCES = {
  mps: {
    code: 'MPS', name: '阿斯坦加 1 級簡單版', sk: 'Yoga Chikitsa・Primary Series',
    blurb: '阿斯坦加 1 級（初級序列，「瑜伽療法」）的簡單版。拜日式 A、B 各做 3 次暖身，經過站立和坐姿前彎系列，打開大腿後側和髖部。坐姿省略頭碰膝 C、馬里奇 B／D、壓臂式到公雞式、坐角式之後幾個較難的體式，橋式用仰臥的簡單版；輪式和坐姿前彎收尾後，直接接三個蓮花式和大休息。每個體式 5 次呼吸，結束體式 10 次呼吸。',
    sections: [
      { title: '拜日式', items: [{ id: 'surya-a', reps: 3 }, { id: 'surya-b', reps: 3 }] },
      { title: '站立體式', items: STANDING_FUND.concat(STANDING_PRIMARY) },
      { title: '坐姿（初級簡單版）', items: SEATED_MPS },
      { title: '結束體式', items: FINISHING_MPS },
    ],
  },
  mis: {
    code: 'MIS', name: '阿斯坦加 2 級簡單版', sk: 'Nadi Shodhana・Intermediate Series',
    blurb: '阿斯坦加 2 級（中級序列，「淨化經絡」）的簡單版。拜日式 A、B 各做 3 次，站立基礎之後接深度後彎（從蝗蟲式到鴿王式）、繞頭體式、手臂平衡，最後以七種頭倒立結束。通常要先穩定完成 1 級，再逐一加入 2 級體式。',
    sections: [
      { title: '拜日式', items: [{ id: 'surya-a', reps: 3 }, { id: 'surya-b', reps: 3 }] },
      { title: '站立基礎', items: STANDING_FUND },
      { title: '中級體式', items: INTERMEDIATE },
      { title: '結束體式', items: FINISHING },
    ],
  },
  l1: {
    code: 'Level 1', name: '阿斯坦加 1 級完整序列', sk: 'Primary Series・Full Vinyasa',
    blurb: '阿斯坦加 1 級的完整版：拜日式 A、B 各做 5 次，並把每個動作完整展開——拜日式拆成每一個 vinyasa 的梵文計數和吸吐，左右兩側分開，坐姿體式之間加入半拜日串連，並標出傳統的 vinyasa 總數。適合想對照計數練習或帶課的人。',
    note: 'Vinyasa 總數參考 Pattabhi Jois《Yoga Mala》的傳統計數，不同傳承略有差異。',
    sections: [
      { title: '拜日式 A', reps: 5, items: SUN_A_STEPS, group: true },
      { title: '拜日式 B', reps: 5, items: SUN_B_STEPS, group: true },
      { title: '站立體式', items: splitSides(STANDING_FUND.concat(STANDING_PRIMARY)) },
      { title: '坐姿（初級）', items: withVinyasa(SEATED_PRIMARY) },
      { title: '結束體式', items: FINISHING },
    ],
  },
};

/* Flatten a sequence into playable steps */
function flattenSeq(seq) {
  const steps = [];
  for (const sec of seq.sections) {
    const reps = sec.group ? (sec.reps || 1) : 1;
    for (let r = 0; r < reps; r++) {
      for (const it of sec.items) {
        const n = it.reps || 1;
        for (let k = 0; k < n; k++) {
          const base = { id: it.id, br: it.br != null ? it.br : POSE[it.id].br, v: it.v, cnt: it.cnt, bt: it.bt, vc: it.vc, sec: sec.title };
          if (sec.group) base.round = (r + 1) + ' / ' + reps;
          else if (n > 1) base.round = (k + 1) + ' / ' + n;
          if (it.side) { steps.push(Object.assign({}, base, { sd: '右' })); steps.push(Object.assign({}, base, { sd: '左' })); }
          else steps.push(Object.assign({}, base, { sd: it.sd }));
        }
      }
    }
  }
  return steps;
}

/* ===== Chants & pranayama ===== */
/* Traditional Sanskrit texts (public domain); Chinese renderings are free translations. */
const CHANTS = [
  {
    id: 'ashtanga-open', zh: '阿斯坦加開課頌', sk: 'Vande Gurūṇāṁ', when: 'open',
    use: '阿斯坦加練習開始前唸誦，向歷代老師與帕坦伽利致敬，讓心安定下來。',
    how: '站在墊子前端山式（Samasthitiḥ），雙手胸前合十，閉眼。先吸氣唸一聲長的 Om，再一句一呼吸地唸下去，最後以 Om 結束。',
    lines: [
      ['oṁ', ''],
      ['vande gurūṇāṁ caraṇāravinde', '我向上師們如蓮花般的雙足致敬，'],
      ['sandarśita svātma sukhāvabodhe', '祂們讓我們看見、覺醒於內在本性的喜悅；'],
      ['niḥśreyase jāṅgalikāyamāne', '祂們如同叢林中的良醫，帶來究竟的善，'],
      ['saṁsāra hālāhala mohaśāntyai', '平息輪迴之毒所引起的迷惑。'],
      ['ābāhu puruṣākāraṁ', '我禮敬帕坦伽利：手臂以上為人形，'],
      ['śaṅkhacakrāsi dhāriṇam', '手持海螺、法輪與寶劍，'],
      ['sahasra śirasaṁ śvetaṁ', '頭頂千首、身色潔白，'],
      ['praṇamāmi patañjalim', '我向帕坦伽利頂禮。'],
      ['oṁ', ''],
    ],
  },
  {
    id: 'ashtanga-close', zh: '阿斯坦加閉課頌', sk: 'Maṅgala Mantra', when: 'close',
    use: '阿斯坦加練習結束、大休息之前或之後唸誦，把練習的成果回向給眾生。',
    how: '舒服盤坐或蓮花坐，雙手胸前合十。吸氣唸 Om，一句一呼吸唸完，最後三次 Śāntiḥ 漸漸放輕。',
    lines: [
      ['oṁ', ''],
      ['svasti prajābhyaḥ paripālayantāṁ', '願一切眾生安好，'],
      ['nyāyena mārgeṇa mahīṁ mahīśāḥ', '願治理大地的人以正道守護世界；'],
      ['go brāhmaṇebhyaḥ śubham astu nityaṁ', '願生靈與求知者常得吉祥，'],
      ['lokāḥ samastāḥ sukhino bhavantu', '願所有世界都幸福安樂。'],
      ['oṁ śāntiḥ śāntiḥ śāntiḥ', '和平、和平、和平。'],
    ],
  },
  {
    id: 'sahana-vavatu', zh: 'Sahana Vavatu 和平頌', sk: 'Saha Nāvavatu', when: 'any',
    use: '出自《泰帝利耶奧義書》的和平頌（Śānti Mantra），祈願師生一同受護佑、和諧學習。傳統上在學習開始前唸誦，但沒有固定規定，瑜伽課課前、課後都有人使用。',
    how: '舒服坐姿，雙手合十或放在膝上。可以由老師先唸一句、學生跟唸一句。',
    lines: [
      ['oṁ saha nāvavatu', '願我們（老師與學生）一同受到護佑，'],
      ['saha nau bhunaktu', '一同得到滋養，'],
      ['saha vīryaṁ karavāvahai', '一同精進努力；'],
      ['tejasvi nāvadhītam astu', '願我們所學的光明而有力量，'],
      ['mā vidviṣāvahai', '願我們彼此沒有嫌隙。'],
      ['oṁ śāntiḥ śāntiḥ śāntiḥ', '和平、和平、和平。'],
    ],
  },
  {
    id: 'purnamadah', zh: 'Pūrṇamadaḥ 圓滿頌', sk: 'Pūrṇa Mantra', when: 'any',
    use: '出自《伊莎奧義書》開頭的和平頌（Śānti Mantra），講「圓滿」的道理。傳統上放在誦讀奧義書之前，沒有固定規定，瑜伽課課前、課後都常見。',
    how: '舒服坐姿，閉眼。唸完後安靜坐幾個呼吸；用在課後時，可以接 Namaste 結束。',
    lines: [
      ['oṁ pūrṇamadaḥ pūrṇamidaṁ', '那是圓滿，這也是圓滿；'],
      ['pūrṇāt pūrṇam udacyate', '圓滿從圓滿中生出。'],
      ['pūrṇasya pūrṇam ādāya', '從圓滿中取走圓滿，'],
      ['pūrṇam evāvaśiṣyate', '留下的仍然是圓滿。'],
      ['oṁ śāntiḥ śāntiḥ śāntiḥ', '和平、和平、和平。'],
    ],
  },
];

const BREATH_TAGS = { calm: '平靜', energy: '提神', focus: '專注', cool: '降溫', warm: '暖身', sleep: '助眠' };
const BREATH_WHEN = { open: '開課', close: '收尾', any: '隨時' };
/* min = suggested practice time (minutes); br = breaths at ~8 s per breath */
const PRANAYAMA = [
  { id: 'ujjayi', zh: '烏加依呼吸', sk: 'Ujjāyī', tags: ['focus', 'warm', 'calm'], when: 'open', min: 2,
    rhythm: '吸 4–5 秒・吐 4–5 秒，整堂課持續',
    how: ['舒服坐姿，脊椎延伸，嘴巴閉上用鼻子呼吸。', '喉嚨後方微微收窄，像對鏡子哈氣但嘴巴閉著，呼吸會發出輕柔的海浪聲。', '吸氣和吐氣一樣長、一樣平穩。', '可以把手放在肋骨兩側，感覺吸氣時肋骨往外打開。'],
    ben: ['讓呼吸變慢、變長，穩定心神|產生內在熱能，是阿斯坦加和流動瑜伽的基礎呼吸|聲音可以當成專注的錨點，幫助動作與呼吸同步'],
    cau: '不要用力擠壓喉嚨；覺得頭暈或喉嚨緊時先回到自然呼吸。' },
  { id: 'dirga', zh: '三段式呼吸', sk: 'Dīrgha Prāṇāyāma', tags: ['calm', 'sleep'], when: 'any', min: 3,
    rhythm: '吸氣依序腹部→肋骨→胸口，吐氣反過來，約 10 輪',
    how: ['仰躺或舒服坐，一手放肚子、一手放胸口。', '吸氣先讓腹部鼓起，接著肋骨往兩側打開，最後胸口微微上提。', '吐氣從胸口、肋骨到腹部依序放鬆。', '每個段落都不要勉強，讓呼吸自然變深。'],
    ben: ['完整使用橫膈膜和胸腔，增加換氣量|啟動副交感神經，緩和焦慮和緊張|適合初學者學習覺察呼吸'],
    cau: '吸氣不要吸到滿到不舒服；有氣喘的人放慢節奏。' },
  { id: 'sama-vritti', zh: '等長呼吸／方塊呼吸', sk: 'Sama Vṛtti', tags: ['calm', 'focus'], when: 'any', min: 3,
    rhythm: '吸 4・停 4・吐 4・停 4，5–8 輪（初學可省略停息）',
    how: ['舒服坐姿，用鼻子呼吸。', '吸氣數 4 拍，停 4 拍，吐氣 4 拍，再停 4 拍。', '熟練後可以把每一段拉長到 5 或 6 拍。', '保持輕鬆，停息時肩膀和臉放鬆。'],
    ben: ['規律的節奏讓思緒安定，提升專注|平衡交感與副交感神經，降低壓力反應|簡單易學，課前、考試前、睡前都適用'],
    cau: '懷孕、高血壓或心血管疾病者不要做停息，只做等長的吸與吐。' },
  { id: 'nadi-shodhana', zh: '左右鼻孔交替呼吸', sk: 'Nāḍī Śodhana', tags: ['calm', 'focus', 'sleep'], when: 'close', min: 4,
    rhythm: '左吸 4・右吐 4・右吸 4・左吐 4 為一輪，9–12 輪',
    how: ['舒服坐姿，右手食指和中指彎曲（毗濕奴手印），用拇指和無名指控制鼻孔。', '關右鼻孔，從左鼻孔吸氣。', '關左鼻孔、打開右鼻孔吐氣，再從右鼻孔吸氣。', '關右鼻孔、從左鼻孔吐氣，完成一輪。', '結束在左鼻孔吐氣，放下手自然呼吸幾次。'],
    ben: ['平衡左右腦與神經系統，讓情緒穩定|清理鼻腔通道，呼吸更順暢|很適合放在大休息前後或冥想之前'],
    cau: '鼻塞或感冒時不適合；手臂痠可以用另一手托住手肘。' },
  { id: 'kapalabhati', zh: '光明頭顱呼吸', sk: 'Kapālabhāti', tags: ['energy', 'warm'], when: 'open', min: 2,
    rhythm: '每輪 15–30 下快速吐氣，1–3 輪，輪間自然呼吸',
    how: ['坐直，雙手放膝上。先深吸一口氣，吐掉一半。', '用下腹部快速往內收，把氣從鼻子短促有力地吐出。', '吸氣是腹部放鬆後自然流入的，不需要刻意吸。', '每秒約 1 下，做完一輪後自然呼吸、感受身體。'],
    ben: ['強化腹部核心，按摩腹腔器官|提振精神、清醒頭腦，適合早晨或課程開頭|清理呼吸道，讓身體快速暖起來'],
    cau: '孕期、生理期、高血壓、心臟病、癲癇、疝氣、剛吃飽時不要做；頭暈就停下來。' },
  { id: 'bhastrika', zh: '風箱式呼吸', sk: 'Bhastrikā', tags: ['energy', 'warm'], when: 'open', min: 2,
    rhythm: '每輪 10–20 下有力吸吐，1–3 輪',
    how: ['坐直，肩膀放鬆。', '用鼻子有力地吸氣，再同樣有力地吐氣，吸吐一樣長。', '動作來自橫膈膜，胸口和肩膀不要聳動。', '一輪結束後深吸一口氣，慢慢吐掉，休息幾個呼吸。'],
    ben: ['大幅提升能量與體溫|增加肺活量，強化橫膈膜|讓頭腦清醒，適合精神不濟時'],
    cau: '孕期、高血壓、心臟病、癲癇、眼壓高、最近動過手術時不要做；初學從慢速開始。' },
  { id: 'svana', zh: '狗呼吸法', sk: 'Śvāna Prāṇāyāma', tags: ['energy', 'warm'], when: 'open', min: 1,
    rhythm: '用嘴快速短促地喘氣 20–30 下為一輪，1–3 輪，輪間用鼻子深呼吸',
    how: ['金剛跪坐或四足跪，雙手放在膝上或地上，脊椎延伸。', '嘴巴張開、舌頭自然伸出，像小狗散熱一樣。', '用腹部帶動，快速短促地從嘴巴吸、吐，吸吐一樣短。', '一輪結束後閉上嘴，用鼻子慢慢深吸、長吐幾次，感受身體的變化。'],
    ben: ['快速提振精神、讓身體暖起來|強化橫膈膜和腹部肌群|放鬆下顎、舌頭和喉嚨的緊繃，釋放壓力'],
    cau: '孕期、高血壓、心臟病、癲癇、疝氣、剛吃飽時不要做；口乾或頭暈就停下來，回到鼻子呼吸。' },
  { id: 'bhramari', zh: '蜂鳴呼吸', sk: 'Bhrāmarī', tags: ['calm', 'sleep'], when: 'close', min: 2,
    rhythm: '吸氣 4 拍，吐氣時發出「嗯——」6–8 拍，5–7 輪',
    how: ['舒服坐姿，閉眼。可以用拇指輕輕按住耳屏，其他手指輕放在眼睛上（六頭手印）。', '用鼻子吸氣。', '嘴巴閉著，吐氣時從喉嚨發出像蜜蜂一樣的「嗯——」聲。', '感受聲音在頭部和臉部的振動。'],
    ben: ['快速平息焦躁和憤怒，降低心率|振動能放鬆臉部、喉嚨和頭部的緊繃|很適合睡前或大休息前'],
    cau: '耳朵發炎時不要按耳朵；聲音不需要大，舒服就好。' },
  { id: 'sitali', zh: '清涼呼吸／齒縫呼吸', sk: 'Śītalī / Sītkārī', tags: ['cool', 'calm'], when: 'close', min: 2,
    rhythm: '從捲舌或齒縫吸氣 4 拍，鼻子吐氣 6 拍，8–10 輪',
    how: ['舒服坐姿。', '清涼呼吸：舌頭兩側捲成管狀伸出嘴外，從舌管吸氣；捲不起來就用齒縫呼吸：上下牙齒輕咬，嘴唇打開，從齒縫吸氣。', '閉上嘴巴，從鼻子慢慢吐氣。', '感受吸進來的空氣是涼的。'],
    ben: ['降低體溫，適合熱瑜伽或高強度練習之後|讓情緒冷靜，緩和煩躁|帶來清爽、放鬆的感覺'],
    cau: '天氣寒冷、感冒、氣喘或低血壓時不要做；牙齒敏感者選清涼呼吸。' },
  { id: 'viloma', zh: '分段呼吸', sk: 'Viloma', tags: ['calm', 'focus'], when: 'any', min: 3,
    rhythm: '吸氣分 3 段、每段停 2 拍，再一口氣慢慢吐完，6–8 輪',
    how: ['仰躺或坐姿。', '吸三分之一的氣，停 2 拍；再吸三分之一，停 2 拍；吸滿後停 2 拍。', '然後一口氣慢慢、平穩地吐完。', '熟練後可以反過來練：一口氣吸滿，分 3 段吐氣。'],
    ben: ['訓練對呼吸的控制與覺察|增加肺部的伸展與容量|讓心安定，是學習停息前的好練習'],
    cau: '停的時候喉嚨和肩膀放鬆，不要憋氣；心血管疾病者不要停太久。' },
  { id: 'surya-bhedana', zh: '右鼻孔呼吸（太陽脈）', sk: 'Sūrya Bhedana', tags: ['energy', 'warm'], when: 'open', min: 2,
    rhythm: '右吸 4・左吐 6，10 輪',
    how: ['舒服坐姿，用右手關住左鼻孔。', '從右鼻孔慢慢吸氣。', '關右鼻孔、從左鼻孔慢慢吐氣。', '每一輪都從右邊吸、左邊吐。'],
    ben: ['活化交感神經，提振精神|讓身體溫暖，適合寒冷或低能量的早晨|提升專注和行動力'],
    cau: '高血壓、焦慮或失眠時不建議；晚上睡前不要做。' },
  { id: 'chandra-bhedana', zh: '左鼻孔呼吸（月亮脈）', sk: 'Chandra Bhedana', tags: ['calm', 'cool', 'sleep'], when: 'close', min: 2,
    rhythm: '左吸 4・右吐 6，10 輪',
    how: ['舒服坐姿，用右手關住右鼻孔。', '從左鼻孔慢慢吸氣。', '關左鼻孔、從右鼻孔慢慢吐氣。', '每一輪都從左邊吸、右邊吐。'],
    ben: ['活化副交感神經，讓身心放鬆|降溫、緩和情緒|適合睡前或課程最後的收尾'],
    cau: '低血壓、情緒低落或感冒時不建議。' },
];
PRANAYAMA.forEach(p => { p.ben = p.ben.join('|').split('|'); p.br = Math.max(4, Math.round(p.min * 60 / 8)); });

/* ===== Creative sequencing modules & peak-pose planning ===== */
const MODULES = [
  { k: 'open', zh: '開課・呼吸法', tips: ['舒服坐姿，做呼吸法', '開課梵唱，讓心安定下來'],
    sugg: ['sukhasana', 'vajrasana', 'padmasana'] },
  { k: 'warm', zh: '暖身', tips: ['坐姿開始、簡單伸展', 'Vinyasa 重複 3–5 次，幫助肌肉收縮、身體升溫'],
    sugg: ['sukhasana', 'table', 'marjaryasana', 'bitilasana', 'bird-dog', 'balasana', 'uttana-shishosana', 'adho-mukha', 'vinyasa'] },
  { k: 'sun', zh: '拜日式', tips: ['古典拜日式潤滑關節、暖身', '下犬式加上小練習、平衡，做簡單的「重複流動」'],
    sugg: ['surya-a', 'surya-b', 'adho-mukha', 'ashta-chandrasana', 'vinyasa'] },
  { k: 'stand', zh: '站姿', tips: ['前彎、英雄一二、正反三角、正反側角', '謙卑勇士、高弓步變化、半月'],
    sugg: ['uttanasana', 'padangusthasana', 'virabhadrasana-a', 'virabhadrasana-b', 'viparita-virabhadrasana', 'utthita-trikonasana', 'parivrtta-trikonasana', 'utthita-parsvakonasana', 'parivrtta-parsvakonasana', 'baddha-virabhadrasana', 'ashta-chandrasana', 'parivrtta-ashta-chandrasana', 'anjaneyasana', 'parsvottanasana'] },
  { k: 'wide', zh: '分腿', tips: ['站姿寬腿前彎 A–D、女神系列（腳打開）', '臥龍、坐姿前彎與側彎'],
    sugg: ['prasarita-padottanasana', 'utkata-konasana', 'malasana', 'utthan-pristhasana', 'upavistha-konasana', 'parivrtta-janu-sirsasana'] },
  { k: 'bal', zh: '平衡', tips: ['老鷹手腳、英雄三、半月', '舞王、樹式側彎'],
    sugg: ['garudasana', 'virabhadrasana-c', 'ardha-chandrasana', 'natarajasana', 'vrksasana', 'utthita-hasta-padangusthasana', 'ardha-baddha-padmottanasana'] },
  { k: 'seat', zh: '坐姿・手臂平衡', tips: ['頭碰膝 A–C、馬里奇 A–B，之間做「坐姿 vinyasa」', '鴿式、套索、側烏鴉、鶴式；加入核心和手臂平衡練習'],
    sugg: ['dandasana', 'paschimottanasana', 'janu-sirsasana-a', 'janu-sirsasana-b', 'janu-sirsasana-c', 'marichyasana-a', 'marichyasana-b', 'vinyasa', 'eka-pada-rajakapotasana', 'pasasana', 'parsva-bakasana', 'bakasana', 'navasana', 'vasisthasana', 'vasisthasana-b', 'dolphin'] },
  { k: 'back', zh: '後彎', tips: ['橋式、輪式、低弓步後彎、駱駝、鴿王（可參考 MIS）', '後彎之後記得前彎復原'],
    sugg: ['shalabhasana', 'dhanurasana', 'bhekasana', 'setu-bandha-sarvangasana', 'urdhva-dhanurasana', 'anjaneyasana', 'ustrasana', 'laghu-vajrasana', 'kapotasana', 'natarajasana'] },
  { k: 'core', zh: '核心・扭轉', tips: ['馬里奇 C、D', '扭轉可以中和後彎，讓脊椎回到中立'],
    sugg: ['marichyasana-c', 'marichyasana-d', 'ardha-matsyendrasana', 'bharadvajasana', 'navasana', 'parivrtta-ashta-chandrasana', 'bird-dog'] },
  { k: 'hip', zh: '開髖放鬆', tips: ['可以停留久一點（陰瑜伽的方式）', '蝴蝶式（束角式）、快樂嬰兒'], br: 10,
    sugg: ['baddha-konasana', 'ananda-balasana', 'eka-pada-rajakapotasana', 'utthan-pristhasana', 'malasana', 'gomukhasana', 'supta-padangusthasana', 'upavistha-konasana'] },
  { k: 'finish', zh: '完成式', tips: ['倒立、肩立、蝸牛（犁式）、大貓（延展小狗）', '每個停留 10 次呼吸'], br: 10,
    sugg: ['sirsasana', 'salamba-sarvangasana', 'halasana', 'karnapidasana', 'matsyasana', 'uttana-shishosana', 'balasana', 'pincha-mayurasana'] },
  { k: 'rest', zh: '呼吸・冥想・大休息', tips: ['最後做呼吸法和冥想', '大休息至少 3 分鐘'],
    sugg: ['sukhasana', 'padmasana', 'baddha-padmasana', 'savasana'] },
];
const MOD = Object.create(null); MODULES.forEach((m, i) => { m.i = i; MOD[m.k] = m; });
const CAT_MOD = { sun: 'sun', stand: 'stand', fold: 'seat', back: 'back', twist: 'core', inv: 'finish', arm: 'seat', hip: 'hip', seat: 'seat', core: 'warm', rest: 'rest', bal: 'bal' };
function modOf(id) {
  const p = POSE[id];
  if (id === 'vinyasa') return 'sun';
  if (CAT_MOD[p.cat] && MOD[CAT_MOD[p.cat]].sugg.includes(id)) return CAT_MOD[p.cat];
  const m = MODULES.find(x => x.sugg.includes(id));
  return m ? m.k : CAT_MOD[p.cat] || 'stand';
}
/* infer modules for legacy items without changing their order; vinyasa / sun steps stick to the running section */
function inferMods(items) {
  let last = null;
  for (const it of items) {
    if (it.mod && MOD[it.mod]) { last = it.mod; continue; }
    const cat = POSE[it.id].cat;
    it.mod = (cat === 'sun' && last && last !== 'sun') ? last : modOf(it.id);
    last = it.mod;
  }
  return items;
}
/* Ashtanga section title -> module */
function modForSection(title) {
  if (/拜日/.test(title)) return 'sun';
  if (/站立/.test(title)) return 'stand';
  if (/結束/.test(title)) return 'finish';
  return 'seat';
}

/* ---------- peak poses ---------- */
const EASY_INT = ['shalabhasana', 'bharadvajasana', 'ardha-matsyendrasana', 'gomukhasana', 'parighasana', 'bakasana', 'ustrasana', 'dhanurasana', 'bhekasana', 'parsva-dhanurasana'];
const LEVEL3 = new Set(INTERMEDIATE.map(x => x.id).filter(id => !EASY_INT.includes(id)).concat(['supta-kurmasana', 'garbha-pindasana', 'kukkutasana', 'karnapidasana', 'urdhva-padmasana', 'pindasana']));
const LEVEL2 = new Set(['bakasana', 'ustrasana', 'dhanurasana', 'bhekasana', 'parsva-dhanurasana', 'bhujapidasana', 'kurmasana', 'marichyasana-d', 'urdhva-dhanurasana', 'sirsasana', 'sirsasana-b', 'salamba-sarvangasana', 'natarajasana', 'parsva-bakasana', 'vasisthasana-b', 'ardha-chandrasana', 'utthita-hasta-padangusthasana', 'ardha-baddha-padmottanasana', 'ubhaya-padangusthasana', 'urdhva-mukha-paschimottanasana', 'setu-bandhasana', 'supta-konasana', 'padmasana', 'baddha-padmasana', 'yoga-mudra', 'utpluthih', 'dolphin']);
const level = id => LEVEL3.has(id) ? 3 : LEVEL2.has(id) ? 2 : 1;
const PREP_SKIP = new Set(['vinyasa', 'surya-a', 'surya-b', 'savasana', 'samasthiti', 'sukhasana', 'chaturanga', 'urdhva-hastasana']);

/* muscles the peaks need, by role */
function peakNeeds(peaks) {
  const need = {};
  for (const id of peaks) for (const k in POSE[id].roles) {
    const r = POSE[id].roles[k];
    if (!need[k] || r === 's' || (r === 'c' && need[k] === 't')) need[k] = r;
  }
  return need;
}
/* score every pose as preparation for the peaks */
function prepCandidates(peaks) {
  if (!peaks.length) return [];
  const need = peakNeeds(peaks);
  const maxLv = Math.max(...peaks.map(level));
  const peakCats = new Set(peaks.map(id => POSE[id].cat));
  const out = [];
  for (const p of POSES) {
    if (peaks.includes(p.id) || PREP_SKIP.has(p.id) || p.cat === 'rest') continue;
    if (level(p.id) > 1 && level(p.id) >= maxLv) continue; /* preparation must be easier than the hardest peak */
    if (['rest', 'sun', 'open'].includes(modOf(p.id))) continue;
    let score = 0; const hits = [];
    for (const k in p.roles) {
      const want = need[k]; if (!want) continue;
      const got = p.roles[k];
      if (want === 's' && got === 's') { score += 1.5; hits.unshift(k); }
      else if (want !== 's' && got !== 's') { score += 1; hits.push(k); }
    }
    if (peakCats.has(p.cat)) score += 0.75;
    if (level(p.id) < maxLv) score += 0.25;
    if (score >= 2) out.push({ id: p.id, score, hits, mod: modOf(p.id) });
  }
  return out.sort((a, b) => b.score - a.score);
}
/* draft a full class around the peaks */
function draftForPeaks(peaks) {
  const cands = prepCandidates(peaks);
  const used = new Set(peaks);
  const items = [];
  const push = (id, mod, extra) => { items.push(Object.assign({ id, br: MOD[mod].br && POSE[id].br < MOD[mod].br ? MOD[mod].br : POSE[id].br, mod }, extra || {})); used.add(id); };
  ['table', 'marjaryasana', 'bitilasana', 'adho-mukha'].forEach(id => push(id, 'warm', id === 'marjaryasana' || id === 'bitilasana' ? { reps: 5, br: 1, note: '配合呼吸交替' } : null));
  push('surya-a', 'sun', { reps: 3 });
  const peakMod = {}; peaks.forEach(id => { const m = modOf(id); peakMod[id] = ['finish', 'open', 'warm', 'sun', 'rest'].includes(m) ? (POSE[id].cat === 'inv' || POSE[id].cat === 'arm' ? 'seat' : 'bal') : m; });
  /* best-scoring preparation overall, at most 3 per module and 12 in total */
  const perMod = {}; const picked = [];
  for (const c of cands) {
    if (picked.length >= 12) break;
    if (['open', 'warm', 'sun', 'finish', 'rest'].includes(c.mod) || used.has(c.id) || (perMod[c.mod] || 0) >= 3) continue;
    perMod[c.mod] = (perMod[c.mod] || 0) + 1; picked.push(c);
  }
  for (const m of MODULES) {
    if (['open', 'warm', 'sun', 'finish', 'rest'].includes(m.k)) continue;
    picked.filter(c => c.mod === m.k).forEach(c => push(c.id, m.k, { note: '準備：' + c.hits.slice(0, 3).map(k => MUSCLES[k].zh.replace(/（.*）/, '')).join('、') }));
    peaks.filter(id => peakMod[id] === m.k).forEach(id => push(id, m.k, { note: '巔峰體式' }));
    /* counter poses */
    if (m.k === 'back' && items.some(it => it.mod === 'back')) {
      if (!used.has('ardha-matsyendrasana')) push('ardha-matsyendrasana', 'core', { note: '反向：扭轉中和後彎' });
      if (!used.has('paschimottanasana')) push('paschimottanasana', 'core', { note: '反向：前彎復原' });
    }
  }
  peaks.filter(id => !items.some(it => it.id === id)).forEach(id => push(id, peakMod[id], { note: '巔峰體式' }));
  if (peaks.some(id => ['inv', 'arm'].includes(POSE[id].cat)) && !used.has('balasana')) push('balasana', 'hip', { note: '反向：放鬆手腕和肩膀' });
  ['salamba-sarvangasana', 'halasana', 'uttana-shishosana'].forEach(id => { if (!used.has(id)) push(id, 'finish'); });
  push('sukhasana', 'rest', { note: '呼吸法・冥想' });
  push('savasana', 'rest', { br: 22, note: '約 3 分鐘' });
  /* keep module order stable */
  return items.map((it, i) => ({ it, i })).sort((a, b) => MOD[a.it.mod].i - MOD[b.it.mod].i || a.i - b.i).map(x => x.it);
}

/* 公開範例：中等流動瑜伽（使用者可自行載入，不會自動加入） */
const FLOW_TEMPLATE = {
  id: 'ex2', name: '範例：中等流動瑜伽', example: true,
  peaks: ['natarajasana', 'pincha-mayurasana', 'urdhva-dhanurasana'],
  items: [
    { id: 'table', br: 5, mod: 'warm', note: '四足繞圈・手掌暖身' },
    { id: 'marjaryasana', br: 1, reps: 5, mod: 'warm', note: '犬貓交替' },
    { id: 'bitilasana', br: 1, reps: 5, mod: 'warm' },
    { id: 'bird-dog', br: 5, mod: 'warm', note: '左右各一次' },
    { id: 'vasisthasana', br: 5, mod: 'warm', note: '左右各一次' },
    { id: 'malasana', br: 5, mod: 'warm' },
    { id: 'ustrasana', br: 5, mod: 'warm', note: '溫和後彎' },
    { id: 'virabhadrasana-a', br: 5, mod: 'stand' },
    { id: 'virabhadrasana-b', br: 5, mod: 'stand' },
    { id: 'virabhadrasana-c', br: 5, mod: 'stand' },
    { id: 'viparita-virabhadrasana', br: 5, mod: 'stand' },
    { id: 'parivrtta-ashta-chandrasana', br: 5, mod: 'stand' },
    { id: 'utthita-trikonasana', br: 5, mod: 'stand' },
    { id: 'parivrtta-trikonasana', br: 5, mod: 'stand' },
    { id: 'utthita-parsvakonasana', br: 5, mod: 'stand' },
    { id: 'parivrtta-parsvakonasana', br: 5, mod: 'stand' },
    { id: 'natarajasana', br: 5, mod: 'bal', note: '巔峰體式' },
    { id: 'shalabhasana', br: 5, mod: 'back' },
    { id: 'dolphin', br: 5, mod: 'seat', note: '前臂倒立準備' },
    { id: 'pincha-mayurasana', br: 5, mod: 'seat', note: '巔峰體式' },
    { id: 'sirsasana', br: 5, mod: 'seat' },
    { id: 'setu-bandha-sarvangasana', br: 5, mod: 'back' },
    { id: 'urdhva-dhanurasana', br: 5, mod: 'back', note: '巔峰體式' },
    { id: 'surya-a', br: 13, reps: 5, mod: 'sun', note: '後彎拜日式' },
    { id: 'adho-mukha', br: 5, mod: 'sun' },
    { id: 'vasisthasana-b', br: 5, mod: 'core' },
    { id: 'uttana-shishosana', br: 10, mod: 'finish', note: '肩膀拉筋' },
    { id: 'savasana', br: 22, mod: 'rest', note: '約 3 分鐘' },
  ],
};

/* built-in sequences that can be restored to their original version */
const TEMPLATES = Object.assign(Object.create(null), { ex2: FLOW_TEMPLATE });

/* ===== Supabase 公開設定 =====
   只放 Project URL 和 anon public（publishable）key：這兩個本來就會出現在瀏覽器裡，
   資料安全由資料庫的 Row Level Security 保護。
   絕對不要把 service_role / secret key 放進這裡或任何前端檔案。
   兩個都留空時，網站只用瀏覽器本機儲存（不顯示登入）。 */
const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';
/* 正式網址：Google 登入完成後一律導回這裡（Supabase 的 Redirect URLs 也只允許這個網址） */
const SITE_URL = 'https://binduyoga.github.io/yoga-anatomy/';

/* ===== GitHub Pages 雲端同步（Supabase）=====
   本機優先：每次修改都先存在這台裝置，雲端同步只是盡力而為。
   雲端暫停、斷線、登入過期都不會擋住編排，也不會讓資料遺失。
   Claude Artifact 版完全不會執行這裡的程式（它用自己的 Claude 帳號同步）。 */

function stableStr(v) {
  if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stableStr(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function shortHash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function seqToRow(q) {
  const data = { items: q.items || [], peaks: q.peaks || [] };
  if (q.memo) data.memo = q.memo;
  if (q.example) data.example = true;
  return { seq_id: q.id, name: q.name || '', data };
}
function rowToSeq(r) {
  const d = r.data || {};
  const q = { id: r.seq_id, name: r.name || '', items: Array.isArray(d.items) ? d.items : [], peaks: Array.isArray(d.peaks) ? d.peaks : [] };
  if (d.memo) q.memo = String(d.memo);
  if (d.example) q.example = true;
  return q;
}
const seqHash = q => { const r = seqToRow(q); return stableStr({ n: r.name, d: r.data }); };
const syncable = q => q && !q._tmp && /^[A-Za-z0-9_-]{1,64}$/.test(q.id);

/* 錯誤分類：offline 網路離線／service 雲端服務異常（含免費專案暫停）／auth 登入過期 */
function classifySyncError(e) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  const st = e && (e.status || e.statusCode);
  const code = e && e.code;
  const msg = String((e && (e.message || e.error_description || e.msg)) || e || '');
  if (code === 'P0429' || /rate limit|too many/i.test(msg)) return 'rate';
  if (code === 'P0413' || /quota|額度|storage limit/i.test(msg)) return 'quota';
  if (st === 401 || st === 403 && /jwt|token/i.test(msg) || code === 'PGRST301' || code === 'PGRST303' || /jwt|expired|invalid refresh|refresh token|not authenticated|session/i.test(msg)) return 'auth';
  return 'service';
}

/* o: { url, key, getList(), setList(list, reason), getSettings(), setSettings(s), status(kind, text),
        toast(msg), onUser(user|null, prevUser), askMigrate(n) -> Promise<boolean>, guestList(), templates() } */
function createCloudSync(o) {
  /* gen：每次登入、登出、切換帳號都 +1。網路請求回來時若 gen 已改變（帳號換了），結果一律丟棄，
     避免上一個帳號的資料寫進下一個帳號的本機快取或雲端。 */
  const STALE = new Error('stale-account');
  const S = { gen: 0, client: null, user: null, meta: null, timer: 0, busy: false, again: false, chan: null, retry: 0, poll: 0, starting: null, conflicts: 0, lastErr: '' };
  const TEXT = {
    guest: '未登入：序列存在這台裝置。登入 Google 後，手機、平板、電腦會自動同步。',
    ok: '☁ 已同步到你的帳號',
    busy: '☁ 同步中…',
    offline: '目前離線：修改已存在這台裝置，連線後會自動同步。',
    service: '雲端服務暫時無法連線（可能暫停或維護中）：修改已存在這台裝置，稍後自動重試。',
    auth: '登入已過期：修改已存在這台裝置，重新登入後會自動上傳。',
    loadfail: '無法載入雲端同步元件：序列先存在這台裝置。',
    rate: '同步太頻繁，稍後自動重試：修改已存在這台裝置。',
    quota: '雲端儲存已達上限（最多 300 份序列、5 MB）：新的修改先存在這台裝置，請刪除不需要的序列。',
    conflict: '同步衝突：有序列在其他裝置也被修改，雲端版本放在原位，這台的版本另存為「衝突副本」，請比對後刪除不需要的那份。',
  };
  const metaKey = uid => 'yoga-anatomy-sync-' + uid;
  async function live(promise) { const g = S.gen; const r = await promise; if (S.gen !== g || !S.user) throw STALE; return r; }
  function loadMeta(uid) {
    try { const m = JSON.parse(localStorage.getItem(metaKey(uid))); if (m && m.base) return Object.assign({ cursor: null, asked: false, set: null }, m); } catch (e) { /* */ }
    return { base: {}, cursor: null, asked: false, set: null };
  }
  function saveMeta() { if (!S.user) return; try { localStorage.setItem(metaKey(S.user.id), JSON.stringify(S.meta)); } catch (e) { /* */ } }
  const online = () => navigator.onLine !== false;

  function isDirty(id) {
    const q = o.getList().find(x => x.id === id), b = S.meta.base[id];
    if (q && !syncable(q)) return false;
    if (q) return !b || !!b.del || b.h !== seqHash(q);
    return !!b && !b.del;                          // 本機刪了、雲端還沒刪
  }
  function dirtyIds() {
    const ids = new Set();
    for (const q of o.getList()) if (syncable(q) && isDirty(q.id)) ids.add(q.id);
    for (const id in S.meta.base) if (isDirty(id)) ids.add(id);
    return [...ids];
  }
  const settingsDirty = () => !S.meta.set || S.meta.set.h !== stableStr(o.getSettings());
  function pendingCount() { return S.user && S.meta ? dirtyIds().length + (settingsDirty() ? 1 : 0) : 0; }

  function showState(kind) {
    if (!S.user) { o.status('guest', TEXT.guest); return; }
    const n = pendingCount();
    if (kind === 'ok' && n) kind = 'busy';
    let t = TEXT[kind] || TEXT.ok;
    if (kind === 'conflict') t = TEXT.conflict.replace('有序列', '有 ' + S.conflicts + ' 份序列');
    if (kind !== 'ok' && kind !== 'busy' && n) t += '（' + n + ' 項待同步）';
    o.status(kind, t);
  }
  function fail(e) {
    if (e === STALE) return;
    const k = classifySyncError(e);
    S.lastErr = k;
    showState(k);
    if (k !== 'auth') { S.fails = (S.fails || 0) + 1; clearTimeout(S.retry); S.retry = setTimeout(() => sync(), Math.min(15 * 60000, (k === 'offline' ? 60000 : 30000) * Math.pow(2, S.fails - 1))); }
  }

  /* ---------- 上傳 ---------- */
  const tbl = () => S.client.from('sequences');
  function stamp() { const d = new Date(); const p = n => String(n).padStart(2, '0'); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  async function fetchRow(id) {
    const { data, error } = await live(tbl().select('*').eq('user_id', S.user.id).eq('seq_id', id).maybeSingle());
    if (error) throw error;
    return data;
  }
  /* 更新零筆或新增重複時才進來：重新取得雲端版本，判斷是不是真的衝突。
     衝突副本的 id 由「原 id＋本機內容雜湊」決定，重試幾次都只會有一份副本。 */
  async function resolve(id, localQ) {
    const row = await live(fetchRow(id));
    let list = o.getList().slice();
    if (!row) { delete S.meta.base[id]; return 'retry'; }
    if (row.deleted) {
      if (!localQ) { S.meta.base[id] = { v: row.version, del: true }; return 'done'; }
      const { data, error } = await live(tbl().update({ name: localQ.name, data: seqToRow(localQ).data, deleted: false })
        .eq('user_id', S.user.id).eq('seq_id', id).eq('version', row.version).select('version'));
      if (error) throw error;
      if (data && data.length === 1) { S.meta.base[id] = { v: data[0].version, h: seqHash(localQ) }; return 'done'; }
      return 'retry';
    }
    const server = rowToSeq(row), sh = seqHash(server);
    if (localQ && seqHash(localQ) === sh) { S.meta.base[id] = { v: row.version, h: sh }; return 'done'; }   // 先前的重試其實已成功
    if (!localQ) {                                                                                     // 這台刪了、別台改了：留下別台的版本
      list.push(server); S.meta.base[id] = { v: row.version, h: sh };
      o.setList(list, 'conflict'); S.conflicts++;
      o.toast('「' + server.name + '」在其他裝置有新的修改，已保留下來，沒有刪除');
      return 'done';
    }
    const copyId = (id.slice(0, 48) + '-c' + shortHash(seqHash(localQ))).slice(0, 64);
    const i = list.findIndex(x => x.id === id);
    if (!list.some(x => x.id === copyId)) {
      const copy = JSON.parse(JSON.stringify(localQ)); copy.id = copyId; copy.name = localQ.name + '（衝突副本・' + stamp() + '）';
      list.splice(i < 0 ? list.length : i + 1, 0, copy);
    }
    if (i >= 0) list[i] = server; else list.push(server);
    S.meta.base[id] = { v: row.version, h: sh };
    o.setList(list, 'conflict'); S.conflicts++;
    o.toast('「' + server.name + '」在其他裝置也被修改了：雲端版本放在原位，這台的版本另存為衝突副本');
    return 'done';
  }
  async function pushOne(id) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const q = o.getList().find(x => x.id === id), b = S.meta.base[id];
      if (q && !syncable(q)) return;
      if (!q) {
        if (!b || b.del) return;
        const { data, error } = await live(tbl().update({ deleted: true }).eq('user_id', S.user.id).eq('seq_id', id).eq('version', b.v).select('version'));
        if (error) throw error;
        if (data && data.length === 1) { S.meta.base[id] = { v: data[0].version, del: true }; return; }
        if ((await resolve(id, null)) === 'done') return; continue;
      }
      const row = seqToRow(q), h = seqHash(q);
      if (b) {
        const { data, error } = await live(tbl().update({ name: row.name, data: row.data, deleted: false }).eq('user_id', S.user.id).eq('seq_id', id).eq('version', b.v).select('version'));
        if (error) throw error;
        if (data && data.length === 1) { S.meta.base[id] = { v: data[0].version, h }; return; }   // 確認實際更新了 1 筆
        if ((await resolve(id, q)) === 'done') return; continue;
      }
      const { data, error } = await live(tbl().insert(row).select('version'));
      if (error) { if (error.code === '23505') { if ((await resolve(id, q)) === 'done') return; continue; } throw error; }
      if (data && data.length === 1) S.meta.base[id] = { v: data[0].version, h };
      return;
    }
  }
  async function pushSettings() {
    if (!settingsDirty()) return;
    const local = o.getSettings(), st = S.client.from('user_settings');
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!S.meta.set) {
        const { data, error } = await live(st.insert({ data: local }).select('version,data'));
        if (!error && data && data.length) { S.meta.set = { v: data[0].version, h: stableStr(local) }; return; }
        if (error && error.code !== '23505') throw error;
        await pullSettings(); continue;
      }
      const { data, error } = await live(st.update({ data: local }).eq('user_id', S.user.id).eq('version', S.meta.set.v).select('version'));
      if (error) throw error;
      if (data && data.length === 1) { S.meta.set = { v: data[0].version, h: stableStr(local) }; return; }
      await pullSettings();                       // 別台改過：合併後再試
    }
  }
  async function pullSettings() {
    const { data, error } = await live(S.client.from('user_settings').select('data,version').eq('user_id', S.user.id).maybeSingle());
    if (error) throw error;
    if (!data) { S.meta.set = null; return; }
    if (S.meta.set && S.meta.set.v >= data.version) return;
    const local = o.getSettings(), wasDirty = settingsDirty();
    const merged = Object.assign({}, data.data || {});
    merged.seeded = [...new Set([].concat(merged.seeded || [], local.seeded || []))];   // 已加入過的範本：聯集，永不倒退
    if (wasDirty && local.breath && local.breath !== merged.breath) merged.breath = local.breath;
    S.meta.set = { v: data.version, h: stableStr(data.data || {}) };
    o.setSettings(merged);
  }

  /* ---------- 下載：Realtime 只是加速，重新連線、切回分頁、定時都會再比對一次 ---------- */
  function applyRows(rows) {
    if (!rows || !rows.length) return;
    let list = o.getList().slice(), changed = false;
    for (const r of rows) {
      if (!r || !r.seq_id) continue;
      if (!S.meta.cursor || r.updated_at > S.meta.cursor) S.meta.cursor = r.updated_at;
      const b = S.meta.base[r.seq_id];
      if (b && b.v >= r.version) continue;                 // 已經有了（包含自己剛上傳的回音）
      if (isDirty(r.seq_id)) continue;                     // 本機有待同步的修改：不覆蓋，交給上傳時判斷衝突
      const i = list.findIndex(x => x.id === r.seq_id);
      if (r.deleted) {
        if (i >= 0) { list.splice(i, 1); changed = true; }
        S.meta.base[r.seq_id] = { v: r.version, del: true };
        continue;
      }
      const server = rowToSeq(r);
      if (i >= 0) list[i] = server; else list.push(server);
      S.meta.base[r.seq_id] = { v: r.version, h: seqHash(server) };
      changed = true;
    }
    saveMeta();
    if (changed) o.setList(list, 'remote');
  }
  async function pull(full) {
    let q = tbl().select('*').eq('user_id', S.user.id).order('updated_at', { ascending: true });
    if (!full && S.meta.cursor) q = q.gt('updated_at', S.meta.cursor);
    const { data, error } = await live(q);
    if (error) throw error;
    if (full) {
      /* 完整比對 version：雲端有、但本機記錄的版本較舊的都要重新套用 */
      const onServer = new Set((data || []).map(r => r.seq_id));
      for (const id of Object.keys(S.meta.base)) if (!onServer.has(id) && !isDirty(id)) delete S.meta.base[id];
    }
    applyRows(data || []);
  }

  /* ---------- 同步主流程（一次只跑一個） ---------- */
  async function sync(full) {
    if (!S.user || !S.client) return;
    if (!online()) { showState('offline'); return; }
    if (S.busy) { S.again = true; return; }
    S.busy = true; clearTimeout(S.retry);
    const c0 = S.conflicts;
    showState('busy');
    try {
      await pull(!!full || !S.meta.cursor);
      await pullSettings();
      for (const id of dirtyIds()) await pushOne(id);
      await pushSettings();
      saveMeta();
      S.lastErr = ''; S.fails = 0;
      if (S.conflicts > c0) S.conflictUntil = Date.now() + 120000;
      showState(S.conflictUntil > Date.now() ? 'conflict' : 'ok');
    } catch (e) { if (e !== STALE) saveMeta(); fail(e); }
    S.busy = false;
    if (S.again) { S.again = false; sync(); }
  }
  function changed() {
    if (!S.user) return;
    clearTimeout(S.timer);
    if (!online()) { showState('offline'); return; }
    if (S.lastErr === 'auth') { showState('auth'); return; }
    S.timer = setTimeout(() => sync(), 900);
  }

  /* ---------- 帳號 ---------- */
  function migrate(guest) {
    let list = o.getList().slice(), n = 0;
    for (const g of guest) {
      const ex = list.find(x => x.id === g.id);
      if (ex && seqHash(ex) === seqHash(g)) continue;
      const c = JSON.parse(JSON.stringify(g)); delete c._tmp;
      if (ex || !syncable(c)) { c.id = ('m' + shortHash(g.id + seqHash(g)) + Date.now().toString(36)).slice(0, 64); c.name = g.name + '（本機副本）'; }
      if (list.some(x => x.id === c.id)) continue;
      list.push(c); n++;
    }
    if (n) { o.setList(list, 'migrate'); o.toast('已把 ' + n + ' 份序列搬到你的帳號'); }
    return n;
  }
  function seedTemplates() {
    const set = o.getSettings(), seeded = new Set(set.seeded || []);
    let list = o.getList().slice(), add = 0;
    for (const t of o.templates()) {
      if (seeded.has(t.id)) continue;                                   // 已加入過：就算被刪也不再自動復原
      seeded.add(t.id);
      if (S.meta.base[t.id] || list.some(x => x.id === t.id)) continue; // 雲端已有（含已刪除的墓碑）
      list.push(JSON.parse(JSON.stringify(t))); add++;
    }
    o.setSettings(Object.assign({}, set, { seeded: [...seeded] }));
    if (add) o.setList(list, 'seed');
  }
  async function startUser(user) {
    if (S.user && S.user.id === user.id) return;
    if (S.starting === user.id) return;
    S.starting = user.id;
    const prev = S.user;
    const stopping = prev ? stopUser(true) : null;      // 同步清掉上一個帳號的狀態（不等網路）
    S.gen++;
    S.user = user; S.meta = loadMeta(user.id); S.conflicts = 0; S.lastErr = '';
    o.onUser(user, prev);                                // 立刻換成這個帳號自己的本機快取，不會短暫顯示上一個帳號的序列
    const gen = S.gen;
    if (stopping) await stopping;
    showState('busy');
    try {
      if (online()) { await pull(true); await pullSettings(); }
      const guest = o.guestList();
      if (!S.meta.asked && guest.length) {
        S.meta.asked = true; saveMeta();
        if (await o.askMigrate(guest.length) && S.gen === gen) migrate(guest);
      }
      if (online()) seedTemplates();
    } catch (e) { fail(e); }
    S.starting = null;
    subscribe();
    await sync();
  }
  async function stopUser(keepSession) {
    S.gen++;                                             // 進行中的請求回來後一律丟棄
    clearTimeout(S.timer); clearTimeout(S.retry);
    saveMeta();
    const prev = S.user, chan = S.chan;
    S.user = null; S.meta = null; S.chan = null;
    if (!keepSession) { o.onUser(null, prev); showState('guest'); }
    if (chan) { try { await S.client.removeChannel(chan); } catch (e) { /* */ } }
  }
  function subscribe() {
    if (!S.user || !S.client.channel) return;
    const uid = S.user.id;
    S.chan = S.client.channel('yoga-' + uid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sequences', filter: 'user_id=eq.' + uid }, p => { if (S.user && S.user.id === uid && p.new) applyRows([p.new]); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_settings', filter: 'user_id=eq.' + uid }, () => { if (S.user && S.user.id === uid) sync(); })
      .subscribe(status => { if (status === 'SUBSCRIBED' && S.user && S.user.id === uid) sync(true); });   // (重新)連上就完整比對一次
  }

  async function init() {
    showState('guest');
    let createClient;
    createClient = window.__supabaseCreateClient || (window.supabase && window.supabase.createClient);   /* 本地 vendor/supabase-*.js（有 SRI），不從 CDN 動態載入 */
    if (typeof createClient !== 'function') { o.status('service', TEXT.loadfail); return false; }
    try {
      S.client = createClient(o.url, o.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'yoga-anatomy-auth' } });
    } catch (e) { o.status('service', TEXT.loadfail); return false; }
    S.client.auth.onAuthStateChange((event, session) => {
      const u = session && session.user;
      setTimeout(() => {                                             // 避免在 auth 回呼裡直接呼叫 supabase
        if (u && S.user && S.user.id === u.id && S.lastErr === 'auth') { S.lastErr = ''; sync(true); }   // 重新登入同一個帳號：補傳期間的修改
        else if (u && (!S.user || S.user.id !== u.id)) startUser(u);
        else if (!u && S.user && event === 'SIGNED_OUT') { if (S.lastErr === 'auth' || S.manualOut) { S.manualOut = false; stopUser(false); } else { S.lastErr = 'auth'; showState('auth'); } }
      }, 0);
    });
    try {
      const { data } = await S.client.auth.getSession();
      if (data && data.session && data.session.user) await startUser(data.session.user);
      else o.onUser(null, null);
    } catch (e) { o.onUser(null, null); fail(e); }
    if (/[?&](code|error)=/.test(location.search)) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* */ } }
    window.addEventListener('online', () => sync(true));
    window.addEventListener('offline', () => { if (S.user) showState('offline'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(true); });
    clearInterval(S.poll); S.poll = setInterval(() => { if (!document.hidden) sync(); }, 60000);
    return true;
  }
  async function signIn() {
    if (!S.client) return;
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const redirectTo = local || typeof SITE_URL !== 'string' || !SITE_URL ? location.origin + location.pathname : SITE_URL;
    const { error } = await S.client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, scopes: 'openid email profile' } });
    if (error) o.toast('無法開啟 Google 登入：' + (error.message || '請稍後再試'));
  }
  /* 登出前先盡量把待同步的資料送上去；送不上去的留在這台裝置這個帳號的快取，下次登入自動補傳 */
  async function signOut(everywhere) {
    if (!S.client || !S.user) return 0;
    if (online() && S.lastErr !== 'auth') { try { await Promise.race([sync(), new Promise(r => setTimeout(r, 6000))]); } catch (e) { /* */ } }
    const left = pendingCount();
    S.manualOut = true;
    try { await S.client.auth.signOut({ scope: everywhere ? 'global' : 'local' }); } catch (e) { /* */ }
    if (S.user) await stopUser(false);
    return left;
  }
  async function deleteAccount() {
    if (!S.client || !S.user) throw new Error('not signed in');
    const uid = S.user.id;
    const { error } = await S.client.rpc('delete_my_account');
    if (error) throw error;
    try { localStorage.removeItem(metaKey(uid)); } catch (e) { /* */ }
    S.manualOut = true;
    try { await S.client.auth.signOut({ scope: 'local' }); } catch (e) { /* */ }
    if (S.user) await stopUser(false);
    return uid;
  }
  return {
    init, changed, signIn, signOut, deleteAccount, pendingCount,
    syncNow: () => sync(true),
    migrateGuest: () => { const g = o.guestList(); return g.length ? migrate(g) : 0; },
    get user() { return S.user; },
    get lastError() { return S.lastErr; },
  };
}

(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const regionsOf = p => [...new Set(Object.keys(p.roles).map(k => MUSCLES[k].reg))];

  /* ---------- figure cache ---------- */
  const figCache = {};
  function fig(id, size) {
    const key = id + '|' + size;
    if (!figCache[key]) {
      const p = POSE[id];
      figCache[key] = figureSVG(p.ang, { fib: size === 'big', roles: p.roles, label: p.zh + '解剖圖', aspect: size === 'big' ? 1.3 : size === 'mini' ? 1.15 : 260 / 228 });
    }
    return figCache[key];
  }

  /* ---------- Sun Salutation step strip ---------- */
  const SUN_STEPS = Object.assign(Object.create(null), { 'surya-a': SUN_A_STEPS, 'surya-b': SUN_B_STEPS });
  function sunStrip(id) {
    return '<div class="sun-strip">' + SUN_STEPS[id].map((s, i) => {
      const p = POSE[s.id];
      return '<button class="sun-step" type="button" data-open="' + s.id + '"><span class="sun-fig' + (s.sd === '左' ? ' mir' : '') + '">' + fig(s.id, 'mini') + '</span>' +
        '<span class="sun-n">' + (i + 1) + '・' + esc(s.cnt) + '</span><strong>' + esc(p.zh) + (s.sd ? '（' + s.sd + '）' : '') + '</strong>' +
        '<span class="pill ' + (s.bt === '吸' ? 'in' : 'ex') + '">' + s.bt + (s.br > 1 ? '・停 ' + s.br + ' 息' : '') + '</span></button>';
    }).join('') + '</div>';
  }

  /* ---------- toast ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  /* ---------- storage ---------- */
  const KEY = 'yoga-anatomy-v1';
  const EXAMPLE = {
    id: 'ex1', name: '範例：晨間 20 分鐘', example: true,
    items: [
      { id: 'samasthiti', br: 3 }, { id: 'surya-a', br: 13 }, { id: 'surya-a', br: 13 }, { id: 'surya-b', br: 21 },
      { id: 'utthita-trikonasana', br: 5, note: '右側' }, { id: 'utthita-trikonasana', br: 5, note: '左側' },
      { id: 'virabhadrasana-b', br: 5 }, { id: 'parsvottanasana', br: 5 }, { id: 'dandasana', br: 5 },
      { id: 'paschimottanasana', br: 5 }, { id: 'purvottanasana', br: 5 }, { id: 'marichyasana-c', br: 5 },
      { id: 'urdhva-dhanurasana', br: 10 }, { id: 'paschimottanasana', br: 10 }, { id: 'salamba-sarvangasana', br: 10 },
      { id: 'matsyasana', br: 10 }, { id: 'padmasana', br: 10 }, { id: 'savasana', br: 10 },
    ],
  };
  /* ---------- 輸入驗證：所有外部或儲存的資料都經過白名單重建（不信任任何來源） ---------- */
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const SEQ_ID_RE = /^[A-Za-z0-9_-]{1,64}$/, POSE_ID_RE = /^[a-z0-9-]{1,64}$/;
  const LIMITS = { name: 120, note: 60, memo: 4000, items: 300, seqs: 300, importBytes: 2 * 1024 * 1024 };
  let idSeq = 0;
  const newSeqId = () => 's' + Date.now().toString(36) + (idSeq++).toString(36);
  const clampInt = (v, lo, hi, dflt) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };
  function sanitizeItem(it, keepUnknown) {
    if (!it || typeof it !== 'object' || typeof it.id !== 'string') return null;
    const known = own(POSE, it.id);
    if (!known && !(keepUnknown && POSE_ID_RE.test(it.id))) return null;
    const o = { id: it.id, br: clampInt(it.br, 1, 60, known ? POSE[it.id].br : 5) };
    if (own(MOD, it.mod)) o.mod = it.mod;
    if (typeof it.note === 'string' && it.note) o.note = it.note.slice(0, LIMITS.note);
    if (it.bt === '吸' || it.bt === '吐') o.bt = it.bt;
    const r = clampInt(it.reps, 1, 10, 1); if (r > 1) o.reps = r;
    return o;
  }
  function sanitizeSeq(q, keepUnknown) {
    if (!q || typeof q !== 'object') return null;
    const s = {
      id: typeof q.id === 'string' && SEQ_ID_RE.test(q.id) ? q.id : newSeqId(),
      name: (typeof q.name === 'string' ? q.name : '').slice(0, LIMITS.name) || '未命名序列',
      items: (Array.isArray(q.items) ? q.items : []).slice(0, LIMITS.items).map(it => sanitizeItem(it, keepUnknown)).filter(Boolean),
      peaks: [...new Set((Array.isArray(q.peaks) ? q.peaks : []).filter(id => own(POSE, id)))].slice(0, 3),
    };
    inferMods(s.items);
    if (typeof q.memo === 'string' && q.memo) s.memo = q.memo.slice(0, LIMITS.memo);
    if (q.example === true) s.example = true;
    if (q._tmp === true) s._tmp = true;
    return s;
  }
  function sanitizeList(list, keepUnknown) {
    const seen = new Set(), out = [];
    for (const raw of (Array.isArray(list) ? list : []).slice(0, LIMITS.seqs)) {
      const s = sanitizeSeq(raw, keepUnknown); if (!s) continue;
      if (seen.has(s.id)) s.id = newSeqId();
      seen.add(s.id); out.push(s);
    }
    return out;
  }
  function sanitizeStore(s, keepUnknown) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.list)) return null;
    const o = { list: sanitizeList(s.list, keepUnknown), breath: clampInt(s.breath, 3, 20, 8) };
    if (typeof s.cur === 'string' && SEQ_ID_RE.test(s.cur)) o.cur = s.cur;
    if (s.target === 'auto' || own(MOD, s.target)) o.target = s.target;
    if (s.flowAdded === true) o.flowAdded = true;
    if (s.mixedAdded === true) o.mixedAdded = true;
    if (Array.isArray(s.seeded)) o.seeded = s.seeded.filter(id => typeof id === 'string' && SEQ_ID_RE.test(id)).slice(0, 50);
    return o;
  }

  /* 訪客資料存在 KEY；登入後每個帳號各自存在 'yoga-anatomy-u-<id>'，互不相通 */
  var storeKey = KEY, supa = null;
  function loadKey(k, filterUnknown) {
    try { return sanitizeStore(JSON.parse(localStorage.getItem(k)), !filterUnknown); } catch (e) { /* storage unavailable */ }
    return null;
  }
  function load() { const s = loadKey(KEY, true); return s && s.list.length ? s : null; }
  /* 公開範例序列：網站內建、任何人都看得到；和使用者自己的序列分開顯示 */
  const PUBLIC_EXAMPLES = [EXAMPLE, FLOW_TEMPLATE];
  const tmpSeq = () => ({ id: 's' + Date.now().toString(36), name: '我的序列 1', items: [], peaks: [], _tmp: true });
  /* 新使用者：「我的序列」只有一份空白序列。公開範例只在使用者按「載入」時才加入，網站更新也不會自動補回。 */
  const store = load() || (() => { const t = tmpSeq(); return { cur: t.id, breath: 8, list: [t] }; })();
  if (!store.breath) store.breath = 8;
  store.list.forEach(q => { inferMods(q.items); if (!q.peaks) q.peaks = []; });
  if (!store.target || (store.target !== 'auto' && !MOD[store.target])) store.target = 'auto';
  function save() { try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch (e) { /* ignore */ } recordHist(); cloudSave(); if (supa) supa.changed(); }

  /* ---------- undo / redo (whole sequence list, per device) ---------- */
  var HIST_KEY = 'yoga-anatomy-history', HIST_MAX = 30;
  const histKey = () => storeKey === KEY ? HIST_KEY : HIST_KEY + '-' + storeKey.slice(15);
  var hist = null, histBase = null, histMute = false;
  function initHist() {
    hist = { undo: [], redo: [], t: 0 };
    try { const h = JSON.parse(localStorage.getItem(histKey())); if (h && Array.isArray(h.undo) && Array.isArray(h.redo)) { hist.undo = h.undo.slice(-HIST_MAX); hist.redo = h.redo.slice(-HIST_MAX); } } catch (e) { /* */ }
    histBase = JSON.stringify(store.list);
    updHistBtns();
  }
  function persistHist() { try { localStorage.setItem(histKey(), JSON.stringify({ undo: hist.undo, redo: hist.redo })); } catch (e) { /* storage full: keep in memory */ } }
  function recordHist() {
    if (!hist || histMute) return;
    const now = JSON.stringify(store.list);
    if (now === histBase) return;
    const t = Date.now();
    if (t - hist.t > 800 || !hist.undo.length) { hist.undo.push(histBase); if (hist.undo.length > HIST_MAX) hist.undo.shift(); }
    hist.redo = []; hist.t = t; histBase = now;
    persistHist(); updHistBtns();
  }
  function updHistBtns() {
    const u = $('#undoBtn'), r = $('#redoBtn'); if (!u || !hist) return;
    u.disabled = !hist.undo.length; r.disabled = !hist.redo.length;
  }
  function setList(json, msg) {
    const before = new Set(store.list.map(q => q.id));
    store.list = JSON.parse(json);
    const back = store.list.find(q => !before.has(q.id));
    if (back) store.cur = back.id;
    else if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    histMute = true; histBase = json; save(); histMute = false;
    hist.t = 0; persistHist(); updHistBtns();
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') renderBuilder();
    toast(msg);
  }
  function undo() { if (!hist || !hist.undo.length) return; hist.redo.push(JSON.stringify(store.list)); setList(hist.undo.pop(), '已回到上一步'); }
  function redo() { if (!hist || !hist.redo.length) return; hist.undo.push(JSON.stringify(store.list)); setList(hist.redo.pop(), '已重做下一步'); }
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return; /* keep the browser's own text undo */
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
  });

  /* ---------- cloud sync (claude.ai db, private per signed-in person) ---------- */
  var SYNC_KEYS = ['list', 'breath', 'flowAdded', 'mixedAdded']; /* cur / target stay per device */
  var cloud = { ref: null, ready: false, timer: 0, writing: false, again: false, lastJson: '' };
  const cloudBody = () => { const o = {}; SYNC_KEYS.forEach(k => { if (store[k] !== undefined) o[k] = store[k]; }); return o; };
  function setSync(state, text) {
    const el = $('#syncStatus'); if (!el) return;
    el.hidden = false; el.dataset.state = state; el.textContent = text;
  }
  function cloudSave() {
    if (!cloud || !cloud.ready) return;
    clearTimeout(cloud.timer);
    cloud.timer = setTimeout(cloudWrite, 700);
  }
  async function cloudWrite() {
    if (cloud.writing) { cloud.again = true; return; }
    const body = cloudBody(); const json = JSON.stringify(body);
    if (json === cloud.lastJson) return;
    cloud.writing = true; setSync('busy', '☁ 同步中…');
    try {
      await cloud.ref.set(Object.assign({ v: 1, updatedAt: Date.now() }, body));
      cloud.lastJson = json; setSync('ok', '☁ 已同步到你的 Claude 帳號');
    } catch (e) {
      if (e && e.code === 'quota_exceeded') setSync('err', '雲端空間已滿，這次的變更只存在這台裝置');
      else if (e && (e.code === 'invalid_argument' || e.code === 'not_granted' || e.code === 'revoked')) { cloud.ready = false; setSync('off', '這個帳號無法使用雲端同步，序列只存在這台裝置'); }
      else setSync('err', '暫時無法同步，稍後修改時會再試一次');
    }
    cloud.writing = false;
    if (cloud.again) { cloud.again = false; cloudWrite(); }
  }
  function applyRemote(d) {
    const list = Array.isArray(d.list) ? d.list : null;
    if (!list || !list.length) return;
    const clean = sanitizeList(list, false); if (!clean.length) return;
    store.list = clean;
    if (d.breath !== undefined) store.breath = clampInt(d.breath, 3, 20, 8);
    ['flowAdded', 'mixedAdded'].forEach(k => { if (d[k] === true) store[k] = true; });
    if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ }
    if (hist) histBase = JSON.stringify(store.list);
    cloud.lastJson = JSON.stringify(cloudBody());
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') {
      const typing = document.activeElement && document.activeElement.id === 'seqName';
      if (typing) renderMine(); else renderBuilder();
    }
  }
  /* merge sequences that exist only on this device into the remote copy, once per device */
  function firstMerge(d, mergedKey) {
    let mergedOnce = false; try { mergedOnce = localStorage.getItem(mergedKey) === '1'; } catch (e) { /* */ }
    const localOnly = mergedOnce ? [] : store.list.filter(q => !(d.list || []).some(r => r.id === q.id) && !(q.example && !q.items.length));
    applyRemote(d);
    try { localStorage.setItem(mergedKey, '1'); } catch (e) { /* */ }
    if (localOnly.length) {
      store.list = store.list.concat(localOnly); applyRemote(Object.assign({}, d, { list: store.list }));
      cloud.lastJson = ''; cloudWrite(); toast('已把這台裝置上的 ' + localOnly.length + ' 份序列合併到雲端');
      return true;
    }
    return false;
  }

  const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* */ } };
  async function downloadJSON(name, obj) {
    const text = JSON.stringify(obj, null, 2);
    if (window.claude && typeof window.claude.use === 'function') {           /* Claude 版：透過檢視器的下載功能 */
      try { const dl = await window.claude.use('downloads'); if (dl) { await dl.save({ filename: name, data: text }); return; } } catch (e) { /* 使用者取消或不支援 */ }
      const ta = $('#ioText'); ta.value = text; ta.closest('details').open = true; ta.focus(); ta.select();
      toast('無法直接下載，已把備份內容放進「匯出／匯入」文字框，請複製保存'); return;
    }
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob), el = document.createElement('a');
    el.href = url; el.download = name; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const today = () => new Date().toISOString().slice(0, 10);
  function backupAll() {
    const list = store.list.filter(q => !(q._tmp && !q.items.length)).map(q => { const c = JSON.parse(JSON.stringify(q)); delete c._tmp; return c; });
    downloadJSON('瑜伽序列備份-' + today() + '.json', { app: 'yoga-anatomy', format: 1, exportedAt: new Date().toISOString(), sequences: list });
    toast('已下載 ' + list.length + ' 份序列的備份檔');
  }
  /* 把外來的序列併入目前的序列（同 id 同內容略過；同 id 不同內容另存一份），回傳加入幾份 */
  function mergeSeqs(incoming, suffix) {
    let n = 0;
    for (const raw of incoming || []) {
      if (!raw || !Array.isArray(raw.items)) continue;
      if (store.list.length >= LIMITS.seqs) { toast('序列數量已達上限 ' + LIMITS.seqs + ' 份，其餘未匯入'); break; }
      const g = sanitizeSeq(raw, false); if (!g) continue;
      delete g.example; delete g._tmp;
      const ex = store.list.find(x => x.id === g.id);
      if (ex && seqHash(ex) === seqHash(g)) continue;
      if (ex) { g.id = newSeqId(); g.name = (g.name + suffix).slice(0, LIMITS.name); }
      if (ex && store.list.some(x => seqHash(x) === seqHash(g))) continue;   /* 同樣內容的副本已經存在：重複匯入不再多存一份 */
      store.list.push(g); n++;
    }
    if (n) { store.list = store.list.filter(q => !(q._tmp && !q.items.length)); if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id; save(); if (lastTab === 'builder') renderBuilder(); $('#tabCount').textContent = cur().items.length; }
    return n;
  }

  /* ---------- 舊版 GitHub Gist 同步：已移除 ----------
     品牌網址從來沒有提供輸入 GitHub token 的地方，這段功能已無用途。
     若這個網址下殘留舊的 token 或 Gist 編號，開啟網站時直接從這台裝置刪除，不再連線 GitHub。 */
  function cleanupLegacyGh() { ['yoga-anatomy-gh-token', 'yoga-anatomy-gh-gist'].forEach(k => lsSet(k, '')); }

  /* ---------- Supabase：Google 登入，跨裝置同步（只在 GitHub Pages 版執行） ---------- */
  function switchStore(key) {
    const target = store.target;
    storeKey = key;
    const s = loadKey(key, key === KEY);
    for (const k of Object.keys(store)) delete store[k];
    Object.assign(store, s || { list: [], breath: 8 });
    store.target = store.target || target || 'auto';
    if (!store.breath) store.breath = 8;
    if (!store.list.length) store.list.push(tmpSeq());
    if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    try { localStorage.setItem(key, JSON.stringify(store)); } catch (e) { /* */ }
    initHist();
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') renderBuilder();
  }
  let staleWarned = false;
  function applySync(list, reason) {
    /* 雲端資料用到這個版本沒有的體式＝網站有新版：先重新整理，絕不把舊程式看不懂的資料寫回去 */
    if (list.some(q => q && Array.isArray(q.items) && q.items.some(it => it && typeof it.id === 'string' && POSE_ID_RE.test(it.id) && !own(POSE, it.id)))) {
      if (!sessionStorage.getItem('yoga-reloaded')) { try { sessionStorage.setItem('yoga-reloaded', '1'); } catch (e) { /* */ } location.reload(); return; }
      if (!staleWarned) { staleWarned = true; toast('網站有新版本，請重新整理頁面後再同步'); }
      return;
    }
    let out = sanitizeList(list, false);
    if (out.some(q => !q._tmp)) out = out.filter(q => !(q._tmp && !q.items.length));
    if (!out.length) out = [tmpSeq()];
    store.list = out;
    if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch (e) { /* */ }
    if (hist) histBase = JSON.stringify(store.list);           // 雲端來的變更不進入上一步
    if (reason !== 'remote' && supa) supa.changed();           // 衝突副本、搬移、範本都要上傳
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') {
      const typing = document.activeElement && document.activeElement.id === 'seqName';
      if (typing) renderMine(); else renderBuilder();
    }
  }
  function guestList() {
    const s = loadKey(KEY, true);
    const same = (q, t) => { const n = sanitizeSeq(t, false); return seqHash(q) === seqHash(n); };   /* 兩邊都經過同樣的清理與排序再比較 */
    return s ? s.list.filter(q => !q.example && !(q._tmp && !q.items.length) && !(TEMPLATES[q.id] && same(q, TEMPLATES[q.id]))) : [];
  }
  let migrateResolve = null;
  function askMigrate(n) {
    return new Promise(res => {
      migrateResolve = res;
      const box = $('#migrateBox'); box.hidden = false;
      box.innerHTML = '<p><b>這台裝置有 ' + n + ' 份未登入時建立的序列。</b>要搬到你的帳號，讓其他裝置也看得到嗎？（本機的原始資料不會被刪除）</p>' +
        '<div class="acct-row"><button class="btn primary sm" type="button" data-mig="1">搬到我的帳號</button><button class="btn ghost sm" type="button" data-mig="0">先不要</button></div>';
      if (lastTab !== 'builder') toast('登入成功。到「我的序列」可以把這台裝置的序列搬到帳號');
    });
  }
  $('#migrateBox').addEventListener('click', e => {
    const b = e.target.closest('[data-mig]'); if (!b) return;
    $('#migrateBox').hidden = true;
    if (migrateResolve) { migrateResolve(b.dataset.mig === '1'); migrateResolve = null; }
  });
  let acctUser = null, acctState = { kind: 'guest', text: '' };
  function renderAcct() {
    const box = $('#acctBox'); if (!box || !supa) return;
    box.hidden = false;
    const u = acctUser, k = acctState.kind;
    const meta = (u && u.user_metadata) || {};
    const name = meta.full_name || meta.name || u && u.email || '';
    const hasGuest = u && guestList().length;
    box.innerHTML = (u
      ? '<div class="acct-me"><span class="acct-pic acct-ph" aria-hidden="true">' + esc((name || '?').slice(0, 1)) + '</span>' +
        '<div class="acct-id"><b>' + esc(name) + '</b><span>' + esc(u.email || '') + '</span></div>' +
        (k === 'auth' ? '<button class="btn primary sm" type="button" id="acctIn">重新登入</button>' : '<button class="btn ghost sm" type="button" id="acctSync">立即同步</button>') +
        '<button class="btn ghost sm" type="button" id="acctOut">登出</button></div>' +
        '<div id="acctOutWrap"><div class="acct-row"><button class="btn ghost sm" type="button" id="acctOutAll">登出所有裝置</button></div></div>'
      : '<div class="acct-me"><span class="acct-guest">未登入</span><button class="btn primary sm acct-g" type="button" id="acctIn"><svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z"/><path fill="#34A853" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.9 10.7a5.4 5.4 0 0 1 0-3.4V5H.9a9 9 0 0 0 0 8z"/><path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.5 1.4l2.6-2.6A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z"/></svg>以 Google 登入</button></div>') +
      '<div class="acct-row">' + (hasGuest ? '<button class="btn ghost sm" type="button" id="acctMigrate">把未登入時的序列搬到帳號</button>' : '') +
      '<button class="btn ghost sm" type="button" id="acctBackup">下載全部序列備份</button></div>' +
      '<details class="acct-priv"><summary>隱私權說明與資料管理</summary>' +
      '<p>未登入時，序列只存在你這台裝置的瀏覽器。用 Google 登入後，本網站透過 Supabase 保存：你的 Google 帳號 email 與顯示名稱（只用來辨識登入身分），以及你建立的序列內容和少量設定。網站不載入你的 Google 頭像。</p>' +
      '<p>資料庫設定成每個人只能讀寫自己的序列，其他使用者看不到。網站管理者可以從資料庫後台看到儲存的內容，但不會用於其他用途、不會提供給第三方。網站不使用廣告或追蹤程式。</p>' +
      '<p>你可以隨時下載全部序列備份；登入後也可以永久刪除自己的雲端資料與帳號。<a href="privacy.html" target="_blank" rel="noopener">完整隱私權政策</a></p>' +
      (u ? '<div id="acctDelWrap"><button class="btn ghost danger sm" type="button" id="acctDel">刪除我的雲端資料與帳號</button></div>' : '') + '</details>';
  }
  $('#acctBox').addEventListener('click', async e => {
    const id = (e.target.closest('button') || {}).id;
    if (id === 'acctIn') supa.signIn();
    else if (id === 'acctSync') supa.syncNow();
    else if (id === 'acctBackup') backupAll();
    else if (id === 'acctMigrate') { const n = supa.migrateGuest(); if (!n) toast('未登入時的序列都已經在帳號裡了'); }
    else if (id === 'acctOut' || id === 'acctOutAll') {
      /* 先問：要不要同時清除這台裝置上這個帳號的資料（共用裝置建議清除） */
      const all = id === 'acctOutAll';
      $('#acctOutWrap').innerHTML = '<p class="acct-warn">' + (all ? '登出所有裝置' : '登出這台裝置') + '。</p>' +
        '<label class="acct-chk"><input type="checkbox" id="acctOutClear"> 同時清除這台裝置上的帳號資料（共用電腦、借用手機時建議勾選；雲端資料不受影響）</label>' +
        '<div class="acct-row"><button class="btn primary sm" type="button" id="acctOutYes" data-all="' + (all ? 1 : 0) + '">登出</button><button class="btn ghost sm" type="button" id="acctOutNo">取消</button></div>';
    } else if (id === 'acctOutNo') renderAcct();
    else if (id === 'acctOutYes') {
      const all = e.target.closest('button').dataset.all === '1', clear = $('#acctOutClear').checked;
      const uid = acctUser && acctUser.id;
      if (clear) {
        /* 還有沒同步的修改就不能清除：先嘗試同步，仍有剩下就停下來請使用者處理 */
        try { await supa.syncNow(); } catch (er) { /* 下面用 pendingCount 判斷 */ }
        const pending = supa.pendingCount();
        if (pending) {
          $('#acctOutWrap').innerHTML = '<p class="acct-warn">還有 <b>' + pending + '</b> 項修改還沒同步到雲端，現在清除會遺失。請連上網路後按「立即同步」再登出，或先下載備份。</p>' +
            '<div class="acct-row"><button class="btn sm" type="button" id="acctSync">立即同步</button><button class="btn sm" type="button" id="acctBackup">下載全部序列備份</button><button class="btn ghost sm" type="button" id="acctOutNo">取消</button></div>';
          return;
        }
      }
      const left = await supa.signOut(all);
      if (clear && uid && !left) {
        clearAccountCache(uid);
        toast((all ? '已登出所有裝置，' : '已登出，') + '並清除這台裝置上的帳號資料');
      } else {
        if (all) toast('已登出所有裝置；其他裝置下次同步時會要求重新登入');
        toast(left ? '已登出。還有 ' + left + ' 項修改沒同步，已保留在這台裝置，下次用同一個帳號登入會自動上傳' : '已登出，序列都已同步到帳號');
      }
    } else if (id === 'acctDel') {
      $('#acctDelWrap').innerHTML = '<p class="acct-warn">這會<b>永久刪除</b>雲端上你所有的序列、設定和帳號，其他裝置也會登出，無法復原。建議先下載備份。</p>' +
        '<label class="acct-chk"><input type="checkbox" id="acctDelLocal"> 同時刪除這台裝置上這個帳號的副本（不勾選：副本會留下來，變成未登入的序列）</label>' +
        '<div class="acct-row"><button class="btn sm" type="button" id="acctBackup2">先下載備份</button><button class="btn danger sm" type="button" id="acctDelYes">永久刪除</button><button class="btn ghost sm" type="button" id="acctDelNo">取消</button></div>';
    } else if (id === 'acctBackup2') backupAll();
    else if (id === 'acctDelNo') renderAcct();
    else if (id === 'acctDelYes') {
      const keepLocal = !$('#acctDelLocal').checked;
      const keep = keepLocal ? store.list.filter(q => !(q._tmp && !q.items.length)).map(q => JSON.parse(JSON.stringify(q))) : [];
      const key = storeKey;
      try {
        await supa.deleteAccount();
        try { localStorage.removeItem(key); localStorage.removeItem(HIST_KEY + '-' + key.slice(15)); } catch (er) { /* */ }
        if (keep.length) mergeSeqs(keep, '（原帳號副本）');
        toast('已永久刪除你的雲端資料與帳號');
      } catch (er) { toast('刪除失敗：' + (classifySyncError(er) === 'offline' ? '目前離線' : '請稍後再試') + '，資料沒有被刪除'); }
    }
  });
  /* 登出後清除這台裝置上某個帳號的本機資料（序列快取、上一步紀錄、同步紀錄）。訪客資料與其他帳號不受影響。 */
  function clearAccountCache(uid) {
    if (!/^[0-9a-f-]{36}$/i.test(uid)) return;
    ['yoga-anatomy-u-' + uid, HIST_KEY + '-' + uid, 'yoga-anatomy-sync-' + uid].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* */ } });
  }
  function initSupabase() {
    supa = createCloudSync({
      url: SUPABASE_URL, key: SUPABASE_ANON_KEY,
      getList: () => store.list,
      setList: applySync,
      getSettings: () => ({ breath: store.breath || 8, seeded: store.seeded || [] }),
      setSettings: s => { if (s.breath) store.breath = s.breath; store.seeded = s.seeded || []; try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch (e) { /* */ } },
      status: (kind, text) => { acctState = { kind, text }; setSync(kind === 'busy' ? 'busy' : kind === 'ok' ? 'ok' : kind === 'guest' ? 'off' : 'err', text); if (acctUser !== undefined && !$('#acctBox').querySelector('#acctOutWrap .acct-warn, #acctDelYes')) renderAcct();   /* 確認對話進行中不重畫，避免使用者的選擇被清掉 */ },
      toast,
      onUser: (user, prev) => { acctUser = user; switchStore(user ? 'yoga-anatomy-u-' + user.id : KEY); renderAcct(); },
      askMigrate, guestList,
      templates: () => [],   /* 不再自動把範例加進帳號；範例由使用者自行載入 */
    });
    renderAcct();
    supa.init();
  }
  /* ---------- 舊網址搬家：只接受舊網址（OLD_ORIGIN）送來的資料 ----------
     目前停用（空字串）：公開網站不放任何舊網址。要開放搬家時，填入舊網站的 Origin 再建置。 */
  const OLD_ORIGIN_PROD = '';
  const LOCAL_TEST = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const OLD_ORIGIN = LOCAL_TEST && /^http:\/\/localhost:\d+$/.test(new URLSearchParams(location.search).get('moveFrom') || '')
    ? new URLSearchParams(location.search).get('moveFrom')      /* 只有本機測試可以指定來源 */
    : OLD_ORIGIN_PROD;
  function initMoveReceiver() {
    if (!OLD_ORIGIN || !window.opener || !/[#&]bindu-move\b/.test(location.hash)) return;
    let done = false;
    window.addEventListener('message', e => {
      if (e.origin !== OLD_ORIGIN || e.source !== window.opener || done) return;   /* 來源和視窗都必須正確 */
      const d = e.data;
      if (!d || typeof d !== 'object' || d.type !== 'bindu-move' || d.app !== 'yoga-anatomy') return;
      done = true;
      let n = 0, ok = true;
      try {
        const size = JSON.stringify(d.sequences || []).length;
        if (!Array.isArray(d.sequences) || size > LIMITS.importBytes) throw new Error('bad payload');
        n = mergeSeqs(d.sequences, '（舊網址）');
      } catch (er) { ok = false; }
      try { e.source.postMessage({ type: 'bindu-move-done', app: 'yoga-anatomy', ok, count: n }, OLD_ORIGIN); } catch (er) { /* */ }
      toast(ok ? (n ? '已從舊網址搬來 ' + n + ' 份序列' : '舊網址的序列這裡都已經有了') : '搬家資料格式不正確，沒有匯入');
      try { history.replaceState(null, '', location.pathname + location.search + '#builder'); } catch (er) { /* */ }
      route();
    });
    try { window.opener.postMessage({ type: 'bindu-move-ready', app: 'yoga-anatomy' }, OLD_ORIGIN); } catch (e) { /* */ }
  }

  function registerSW() {
    if (!('serviceWorker' in navigator) || window.claude) return;
    if (!/github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) return;
    let had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('網站已更新到最新版本，你的序列不受影響'); had = true; });
    navigator.serviceWorker.register('sw.js').catch(() => { /* 不影響使用 */ });
  }

  /* ---------- 分享網址（與梵文測驗相同的操作方式） ----------
     一律分享固定的正式網址 SITE_URL，不使用 location.href，
     所以不會帶到登入資訊、網址參數或任何使用者資料。
     QR code 在建置時由 tools/stamp.py 在本機產生（不連任何外部服務）。 */
  function initShare() {
    const sheet = $('#shareSheet'); if (!sheet) return;
    const url = SITE_URL;
    const SHARE = { title: '瑜伽體式解剖圖譜｜Bindu Yoga 一點瑜伽', text: 'Bindu Yoga 一點瑜伽・瑜伽體式解剖圖譜\nA little practice, a lifetime of change.', url };
    /* 單一檔案版（Claude Artifact、本機預覽）旁邊沒有 qr.png，就不顯示下載 */
    if (!document.querySelector('script[src="app.js"]')) { $('#shareDl').hidden = true; $('#shareRow').classList.add('no-dl'); }
    let opener = null;
    const open = btn => { opener = btn; sheet.hidden = false; $('#shareNative').focus(); };
    const close = () => { sheet.hidden = true; if (opener) opener.focus(); };
    const copy = () => {
      const fallback = () => {
        const r = document.createRange(); r.selectNodeContents($('#shareUrl'));
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        toast('已選取網址，請長按或按 Ctrl+C 複製');
      };
      try { navigator.clipboard.writeText(url).then(() => toast('已複製網址，貼到 LINE 就能分享'), fallback); } catch (e) { fallback(); }
    };
    document.addEventListener('click', e => { const b = e.target.closest('[data-share-open]'); if (b) open(b); });
    sheet.addEventListener('click', e => { if (e.target === sheet) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) close(); });
    $('#shareClose').onclick = close;
    $('#shareCopy').onclick = copy;
    $('#shareNative').onclick = () => {
      if (navigator.share) navigator.share(SHARE).catch(er => { if (!er || er.name !== 'AbortError') copy(); });
      else copy();
    };
    $('#shareDl').addEventListener('click', () => toast('已下載 QR code 圖片'));
  }

  async function initCloud() {
    if (!window.claude || typeof window.claude.use !== 'function') {
      /* GitHub Pages 版：Supabase（與 Claude 版完全獨立） */
      registerSW();
      cleanupLegacyGh();
      initMoveReceiver();
      const pl = $('#privacyLink'); if (pl) pl.hidden = false;
      if (typeof SUPABASE_URL === 'string' && SUPABASE_URL && SUPABASE_ANON_KEY && typeof createCloudSync === 'function') initSupabase();
      else setSync('off', '序列存在這台裝置的瀏覽器');
      return;
    }
    let db = null, user = null, uid = null;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) { /* unavailable */ }
    try { uid = user ? await user.id() : null; } catch (e) { uid = null; }
    if (!db || !uid) { setSync('off', '登入 Claude 帳號後可以跨裝置同步；目前存在這台裝置'); return; }
    cloud.mode = 'claude';
    try { cloud.ref = db.doc('data/users/' + uid + '/yoga'); } catch (e) { setSync('off', '序列存在這台裝置的瀏覽器'); return; }
    setSync('busy', '☁ 連線中…');
    let first = true;
    const slow = setTimeout(() => { if (first) setSync('err', '雲端暫時連不上，先存在這台裝置'); }, 10000);
    const mergedKey = 'yoga-anatomy-merged-' + uid;
    cloud.ref.onSnapshot(snap => {
      if (snap.metadata.hasPendingWrites) return;
      if (snap.metadata.fromCache && first) { if (snap.exists) applyRemote(snap.data()); return; }
      const wasFirst = first; first = false; clearTimeout(slow);
      cloud.ready = true;
      if (!snap.exists) { cloudWrite(); return; } /* first device: upload what is here */
      const d = snap.data();
      const json = JSON.stringify((() => { const o = {}; SYNC_KEYS.forEach(k => { if (d[k] !== undefined) o[k] = d[k]; }); return o; })());
      if (json === cloud.lastJson) { setSync('ok', '☁ 已同步到你的 Claude 帳號'); return; }
      if (wasFirst) { if (firstMerge(d, mergedKey)) return; }
      else applyRemote(d);
      setSync('ok', '☁ 已同步到你的 Claude 帳號');
    }, () => { clearTimeout(slow); cloud.ready = false; setSync('off', '雲端同步中斷，序列先存在這台裝置'); });
  }
  function cur() { return store.list.find(q => q.id === store.cur) || store.list[0]; }
  const breathSec = () => store.breath || 8;
  const stepDur = s => (s.bt && s.br === 1) ? breathSec() / 2 : s.br * breathSec();
  const itemDur = it => (stepDur(it) + (it.bt ? 0 : 3)) * (it.reps || 1);
  function fmtMin(sec) { const m = Math.round(sec / 60); return m < 1 ? '不到 1 分鐘' : '約 ' + m + ' 分鐘'; }

  /* ---------- tabs & routing ---------- */
  let lastTab = 'poses';
  const rendered = {};
  function showTab(t) {
    lastTab = t;
    for (const name of ['poses', 'ashtanga', 'builder', 'breath']) $('#v-' + name).hidden = name !== t;
    document.querySelectorAll('.tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.tab === t ? 'page' : 'false'));
    if (t === 'poses' && !rendered.poses) { renderPoses(); rendered.poses = 1; }
    if (t === 'ashtanga') renderAsh();
    if (t === 'builder') renderBuilder();
    if (t === 'breath' && !rendered.breath) { renderBreath(); rendered.breath = 1; }
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'poses';
    if (h.indexOf('pose-') === 0) {
      const id = h.slice(5);
      if (!POSE[id]) { location.hash = '#poses'; return; }
      showTab(lastTab); openDetail(id); return;
    }
    hideDetail();
    showTab(['poses', 'ashtanga', 'builder', 'breath'].includes(h) ? h : 'poses');
  }
  window.addEventListener('hashchange', route);

  /* ---------- pose grid ---------- */
  const filt = { cat: '', reg: '', q: '' };
  function renderPoses() {
    $('#catChips').innerHTML = '<button class="chip" type="button" data-cat="" aria-pressed="true">全部</button>' +
      Object.keys(CATS).map(k => '<button class="chip" type="button" data-cat="' + k + '" aria-pressed="false">' + CATS[k] + '</button>').join('');
    $('#reg').innerHTML = '<option value="">全部身體部位</option>' + Object.keys(REGIONS).map(k => '<option value="' + k + '">' + REGIONS[k] + '</option>').join('');
    $('#poseGrid').innerHTML = POSES.map(p =>
      '<article class="card" data-id="' + p.id + '" data-cat="' + p.cat + '" data-reg="' + regionsOf(p).join(' ') + '" data-q="' + esc((p.zh + ' ' + p.sk + ' ' + p.en).toLowerCase()) + '">' +
      '<button class="card-open" type="button" data-open="' + p.id + '"><span class="thumb">' + fig(p.id, 'card') + '</span>' +
      '<span class="meta"><span class="cat-tag">' + CATS[p.cat] + '</span><strong>' + esc(p.zh) + '</strong><span class="sk">' + esc(p.sk) + '</span></span></button>' +
      '<button class="add" type="button" data-add="' + p.id + '" aria-label="把' + esc(p.zh) + '加入我的序列" title="加入我的序列">＋</button></article>').join('');
  }
  function applyFilter() {
    let n = 0;
    document.querySelectorAll('#poseGrid .card').forEach(c => {
      const ok = (!filt.cat || c.dataset.cat === filt.cat) && (!filt.reg || c.dataset.reg.split(' ').includes(filt.reg)) && (!filt.q || c.dataset.q.includes(filt.q));
      c.hidden = !ok; if (ok) n++;
    });
    $('#poseEmpty').hidden = n > 0;
  }
  $('#catChips').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    filt.cat = b.dataset.cat;
    document.querySelectorAll('#catChips .chip').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    applyFilter();
  });
  $('#reg').addEventListener('change', e => { filt.reg = e.target.value; applyFilter(); });
  $('#q').addEventListener('input', e => { filt.q = e.target.value.trim().toLowerCase(); applyFilter(); });

  /* ---------- detail ---------- */
  const detail = $('#detail');
  let detailReturnFocus = null;
  function openDetail(id) {
    const p = POSE[id];
    const i = POSES.indexOf(p);
    const prev = POSES[(i - 1 + POSES.length) % POSES.length].id, next = POSES[(i + 1) % POSES.length].id;
    const groups = { s: [], c: [], t: [] };
    for (const k in p.roles) groups[p.roles[k]].push(k);
    const mus = ['s', 'c', 't'].filter(r => groups[r].length).map(r =>
      '<div class="mrow"><span><i class="sw ' + r + '"></i>' + ROLE_TXT[r] + '</span><div class="mchips">' +
      groups[r].map(k => '<button class="mchip ' + r + '" type="button" data-m="' + k + '">' + MUSCLES[k].zh + '</button>').join('') + '</div></div>').join('');
    if (!detail.hidden) { /* navigating between poses */ } else detailReturnFocus = document.activeElement;
    detail.innerHTML =
      '<div class="ov-bar"><button class="btn ghost" type="button" data-close>← 返回</button>' +
      '<div style="display:flex;gap:6px"><button class="btn ghost" type="button" data-open="' + prev + '">‹ 上一個</button><button class="btn ghost" type="button" data-open="' + next + '">下一個 ›</button></div></div>' +
      '<div class="detail"><div><div class="plate-big" id="bigPlate">' + fig(id, 'big') +
      '<div class="plate-cap"><span>' + (p.ang.v === 'f' ? '正面視角' : '側面視角') + '・顏色較深的肢體在遠側・虛線為深層肌</span><span>指向肌肉可看名稱</span></div></div>' +
      '<div class="legend" style="margin-top:10px"><span><i class="sw s"></i>伸展</span><span><i class="sw c"></i>收縮・強化</span><span><i class="sw t"></i>穩定</span></div>' +
      (SUN_STEPS[id] ? '<h3>動作分解（' + SUN_STEPS[id].length + ' 個動作・一個動作配合一次呼吸）</h3>' + sunStrip(id) : '') + '</div>' +
      '<div class="d-info"><div class="eyebrow">' + CATS[p.cat] + '</div><h2 id="dTitle">' + esc(p.zh) + '</h2><div class="sk">' + esc(p.sk) + '</div><div class="en">' + esc(p.en) + '</div>' +
      '<div class="tags"><span class="tag">建議停留 ' + p.br + ' 次呼吸</span>' + regionsOf(p).map(r => '<span class="tag">' + REGIONS[r] + '</span>').join('') + '</div>' +
      '<h3>對身體的益處</h3><ul class="ben">' + p.ben.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>' +
      '<h3>主要作用肌群</h3>' + (mus ? '<div class="mgroup">' + mus + '</div>' : '<p style="color:var(--muted);margin:0">這個體式以全身放鬆為主，沒有特定的作用肌群。</p>') +
      '<h3>注意事項</h3><div class="caution">' + esc(p.cau) + '</div>' +
      '<div class="d-actions"><button class="btn primary" type="button" data-add="' + id + '">＋ 加入我的序列</button></div></div></div>';
    detail.hidden = false; detail.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
    const c = detail.querySelector('[data-close]'); if (c) c.focus({ preventScroll: true });
  }
  function hideDetail() {
    if (detail.hidden) return;
    detail.hidden = true; detail.innerHTML = ''; hideTip();
    document.documentElement.style.overflow = '';
    if (detailReturnFocus && detailReturnFocus.focus) detailReturnFocus.focus({ preventScroll: true });
  }
  function hl(k, on) { detail.querySelectorAll('#bigPlate .mu[data-m="' + k + '"]').forEach(el => el.classList.toggle('hl', on)); }
  detail.addEventListener('pointerover', e => { const c = e.target.closest('.mchip'); if (c) hl(c.dataset.m, true); });
  detail.addEventListener('pointerout', e => { const c = e.target.closest('.mchip'); if (c) hl(c.dataset.m, false); });
  detail.addEventListener('focusin', e => { const c = e.target.closest('.mchip'); if (c) hl(c.dataset.m, true); });
  detail.addEventListener('focusout', e => { const c = e.target.closest('.mchip'); if (c) hl(c.dataset.m, false); });

  /* tooltip on muscles */
  const tip = $('#tip');
  let tipTimer = 0;
  function showTip(path, x, y) {
    const k = path.dataset.m, m = MUSCLES[k];
    const id = decodeURIComponent(location.hash.slice(6));
    const p = POSE[id];
    const r = p && p.roles[k];
    tip.innerHTML = '<strong>' + m.zh + '</strong><small>' + m.en + '</small><small>' + (r ? '這個體式中：' + ROLE_TXT[r] : '這個體式中不是主要作用肌') + '</small>';
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(Math.max(8, x + 14), innerWidth - w - 8) + 'px';
    tip.style.top = Math.min(Math.max(8, y + 14), innerHeight - h - 8) + 'px';
  }
  function hideTip() { tip.hidden = true; }
  document.addEventListener('pointermove', e => {
    const path = e.target.closest && e.target.closest('.plate-big .mu');
    if (path && e.pointerType === 'mouse') showTip(path, e.clientX, e.clientY);
    else if (e.pointerType === 'mouse') hideTip();
  });
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    const path = e.target.closest && e.target.closest('.plate-big .mu');
    if (path) { showTip(path, e.clientX, e.clientY); clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 2600); }
  });

  /* ---------- global clicks ---------- */
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) { e.preventDefault(); location.hash = '#pose-' + open.dataset.open; return; }
    const add = e.target.closest('[data-add]');
    if (add) { addToSeq(add.dataset.add); return; }
    if (e.target.closest('#detail [data-close]')) { location.hash = '#' + lastTab; return; }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !detail.hidden) location.hash = '#' + lastTab;
  });

  /* ---------- chants ---------- */
  const CHANT = Object.create(null); CHANTS.forEach(c => { CHANT[c.id] = c; });
  function chantHTML(c, opts) {
    opts = opts || {};
    return '<details class="chant"' + (opts.open ? ' open' : '') + '><summary><span class="ch-t">' + esc(c.zh) + '</span><span class="ch-sk">' + esc(c.sk) + '</span>' +
      '<span class="pill">' + (c.when === 'open' ? '開課' : c.when === 'close' ? '閉課' : '課前・課後皆可') + '</span></summary>' +
      '<p class="ch-use">' + esc(c.use) + '</p><p class="ch-how">' + esc(c.how) + '</p>' +
      '<div class="ch-lines">' + c.lines.map(l => '<div class="ch-l"><span class="ch-sa">' + esc(l[0]) + '</span><span class="ch-zh">' + esc(l[1]) + '</span></div>').join('') + '</div>' +
      (opts.add === false ? '' : '<div class="ch-act">' + (c.when === 'any'
        ? '<button class="btn" type="button" data-chant="' + c.id + '" data-mod="open">＋ 加到開課</button><button class="btn" type="button" data-chant="' + c.id + '" data-mod="rest">＋ 加到收尾</button>'
        : '<button class="btn" type="button" data-chant="' + c.id + '">＋ 加入我的序列</button>') + '</div>') + '</details>';
  }
  const chantText = c => c.zh + '｜' + c.sk + '\n' + c.lines.map(l => l[0]).join('\n');

  /* ---------- Ashtanga sequences ---------- */
  let ashSel = 'mps';
  function seqStats(steps) {
    const sec = steps.reduce((a, s) => a + stepDur(s) + (s.bt ? 0 : 3), 0);
    return { n: steps.length, uniq: new Set(steps.map(s => s.id)).size, sec };
  }
  function renderAsh() {
    $('#seqSwitch').innerHTML = Object.keys(SEQUENCES).map(k => {
      const q = SEQUENCES[k];
      return '<button class="seq-btn" type="button" data-seq="' + k + '" aria-pressed="' + (k === ashSel) + '"><span class="code">' + q.code + '</span><strong>' + q.name + '</strong><span class="sk">' + q.sk + '</span></button>';
    }).join('');
    const seq = SEQUENCES[ashSel];
    const st = seqStats(flattenSeq(seq));
    let n = 0;
    const secs = seq.sections.map(sec => {
      const rows = sec.items.map(it => {
        n++;
        const p = POSE[it.id];
        const label = esc(p.zh) + (it.v ? ' ' + esc(it.v) : '') + (it.sd ? '（' + it.sd + '）' : '');
        const right = [];
        if (it.cnt) right.push('<span class="mono">' + esc(it.cnt) + '</span>');
        if (it.bt) right.push('<span class="pill ' + (it.bt === '吸' ? 'in' : 'ex') + '">' + it.bt + '</span>' + (it.br > 1 ? ' <span>' + it.br + ' 息</span>' : ''));
        else right.push('<span>' + (it.br != null ? it.br : p.br) + ' 次呼吸' + (it.side ? '・左右' : '') + (it.reps ? ' ×' + it.reps : '') + '</span>');
        if (it.vc) right.push('<span class="pill">Vinyasa ' + it.vc + '</span>');
        const row = '<button class="step" type="button" data-open="' + it.id + '"><span class="n">' + n + '</span><span class="mini' + (it.sd === '左' ? ' mir' : '') + '">' + fig(it.id, 'mini') + '</span>' +
          '<span class="nm"><strong>' + label + '</strong><span class="sk">' + esc(p.sk) + '</span></span><span class="rt">' + right.join('') + '</span></button>';
        return SUN_STEPS[it.id] ? '<div class="sun-block">' + row + sunStrip(it.id) + '</div>' : row;
      }).join('');
      return '<div class="sec-title"><h3>' + sec.title + '</h3>' + (sec.group ? '<span>重複 ' + sec.reps + ' 輪</span>' : '<span>' + sec.items.length + ' 項</span>') + '</div><div class="steps">' + rows + '</div>';
    }).join('');
    $('#seqView').innerHTML =
      '<div class="seq-head"><div><h2 style="font-size:24px">' + seq.name + '</h2><p>' + seq.blurb + '</p>' +
      '<div class="seq-stats"><span>步驟 <b>' + st.n + '</b></span><span>不同體式 <b>' + st.uniq + '</b></span><span>預估時間 <b>' + fmtMin(st.sec) + '</b>（每息 ' + breathSec() + ' 秒）</span></div></div>' +
      '<div class="seq-actions"><button class="btn" type="button" id="ashCopy">複製到我的序列</button></div></div>' +
      '<div class="ash-chant">' + chantHTML(CHANT['ashtanga-open'], { add: false }) + '</div>' +
      secs + '<div class="ash-chant">' + chantHTML(CHANT['ashtanga-close'], { add: false }) + '</div>' +
      (seq.note ? '<p class="note">' + seq.note + '</p>' : '') +
      '<p class="note">每個體式停留 5 次呼吸，結束體式停留 10 次呼吸。點任一列可查看解剖圖。</p>';
  }
  $('#seqSwitch').addEventListener('click', e => { const b = e.target.closest('[data-seq]'); if (b) { ashSel = b.dataset.seq; renderAsh(); } });
  $('#seqView').addEventListener('click', e => {
    const seq = SEQUENCES[ashSel];
    if (e.target.closest('#ashCopy')) {
      const items = flattenSeq(seq).map(s => {
        const note = [s.v, s.sd && s.sd + '側', s.cnt, s.bt && s.bt + '氣'].filter(Boolean).join(' ');
        const o = { id: s.id, br: s.br, mod: modForSection(s.sec || '') }; if (note) o.note = note; if (s.bt) o.bt = s.bt; return o;
      });
      items.unshift({ id: 'sukhasana', br: 4, mod: 'open', note: '阿斯坦加開課頌 Vande Gurūṇāṁ' });
      items.push({ id: 'sukhasana', br: 4, mod: 'rest', note: '阿斯坦加閉課頌 Maṅgala Mantra' });
      createSeq(seq.code + ' ' + seq.name + '（副本）', items);
      cur().memo = chantText(CHANT['ashtanga-open']) + '\n\n' + chantText(CHANT['ashtanga-close']); save();
      location.hash = '#builder';
      toast('已複製成「' + cur().name + '」，可以自由修改');
    }
  });

  /* ---------- breath & chant tab ---------- */
  const brFilt = { tag: '' };
  function renderBreath() {
    $('#chantList').innerHTML = CHANTS.map(c => chantHTML(c)).join('');
    $('#brTags').innerHTML = '<button class="chip" type="button" data-btag="" aria-pressed="true">全部</button>' +
      Object.keys(BREATH_TAGS).map(k => '<button class="chip" type="button" data-btag="' + k + '" aria-pressed="false">' + BREATH_TAGS[k] + '</button>').join('') +
      '<span class="br-div" aria-hidden="true"></span>' +
      ['open', 'close'].map(k => '<button class="chip" type="button" data-btag="w:' + k + '" aria-pressed="false">適合' + BREATH_WHEN[k] + '</button>').join('');
    $('#brList').innerHTML = PRANAYAMA.map(p =>
      '<article class="brc" data-tags="' + p.tags.join(' ') + '" data-when="' + p.when + '">' +
      '<header><div><h3>' + esc(p.zh) + '</h3><div class="sk">' + esc(p.sk) + '</div></div>' +
      '<div class="brc-tags">' + p.tags.map(t => '<span class="pill">' + BREATH_TAGS[t] + '</span>').join('') + '</div></header>' +
      '<div class="brc-rh"><b>節奏</b>' + esc(p.rhythm) + '<span class="brc-when">建議時機：' + BREATH_WHEN[p.when] + '・約 ' + p.min + ' 分鐘</span></div>' +
      '<h4>做法</h4><ol>' + p.how.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
      '<h4>益處</h4><ul class="ben">' + p.ben.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul>' +
      '<div class="caution">' + esc(p.cau) + '</div>' +
      '<div class="ch-act"><button class="btn" type="button" data-pran="' + p.id + '">＋ 加入我的序列</button></div></article>').join('');
    applyBrFilter();
  }
  function applyBrFilter() {
    let n = 0;
    document.querySelectorAll('#brList .brc').forEach(c => {
      const f = brFilt.tag;
      const ok = !f || (f.indexOf('w:') === 0 ? (c.dataset.when === f.slice(2) || c.dataset.when === 'any') : c.dataset.tags.split(' ').includes(f));
      c.hidden = !ok; if (ok) n++;
    });
    $('#brEmpty').hidden = n > 0;
  }
  $('#brTags').addEventListener('click', e => {
    const b = e.target.closest('[data-btag]'); if (!b) return;
    brFilt.tag = b.dataset.btag;
    document.querySelectorAll('#brTags .chip').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    applyBrFilter();
  });
  $('#v-breath').addEventListener('click', e => {
    const c = e.target.closest('[data-chant]');
    if (c) { const ch = CHANT[c.dataset.chant]; addToSeq('sukhasana', c.dataset.mod || (ch.when === 'open' ? 'open' : 'rest'), { br: 4, note: ch.zh + '・' + ch.sk }); return; }
    const p = e.target.closest('[data-pran]');
    if (p) { const pr = PRANAYAMA.find(x => x.id === p.dataset.pran); addToSeq('sukhasana', pr.when === 'close' ? 'rest' : 'open', { br: pr.br, note: (pr.zh + '・' + pr.rhythm).slice(0, 60) }); }
  });

  /* ---------- builder ---------- */
  function createSeq(name, items) {
    const id = 's' + Date.now().toString(36);
    store.list.push({ id, name, items: items || [], peaks: [] });
    store.cur = id; save();
  }
  function touched() { const q = cur(); if (q.example) q.example = false; if (q._tmp) delete q._tmp; save(); }
  function insertAt(items, mod) {
    const mi = MOD[mod].i;
    let at = -1;
    items.forEach((it, i) => { if (it.mod === mod) at = i; });
    if (at < 0) items.forEach((it, i) => { if (MOD[it.mod] && MOD[it.mod].i < mi) at = i; });
    if (at < 0) { const j = items.findIndex(it => MOD[it.mod] && MOD[it.mod].i > mi); return j < 0 ? items.length : j; }
    return at + 1;
  }
  function addToSeq(id, mod, extra) {
    const q = cur();
    const m = mod || (store.target !== 'auto' ? store.target : modOf(id));
    const br = MOD[m].br && POSE[id].br < MOD[m].br && POSE[id].cat !== 'sun' ? MOD[m].br : POSE[id].br;
    const at = insertAt(q.items, m);
    q.items.splice(at, 0, Object.assign({ id, br, mod: m }, extra || {}));
    touched();
    $('#tabCount').textContent = q.items.length;
    if (lastTab === 'builder' && detail.hidden) { renderMine(); const r = $('#myList').querySelector('.my[data-i="' + at + '"]'); if (r) { r.classList.add('flash'); } }
    toast('已把「' + (extra && extra.note ? extra.note.split('・')[0] : POSE[id].zh) + '」加入「' + MOD[m].zh + '」');
  }
  let libDone = false;
  function renderLib() {
    if (!libDone) {
      $('#lcat').innerHTML = '<option value="">全部類別</option>' + Object.keys(CATS).map(k => '<option value="' + k + '">' + CATS[k] + '</option>').join('');
      $('#libList').innerHTML = POSES.map(p =>
        '<div class="lib-row" data-cat="' + p.cat + '" data-q="' + esc((p.zh + ' ' + p.sk + ' ' + p.en).toLowerCase()) + '"><span class="mini">' + fig(p.id, 'mini') + '</span>' +
        '<button class="nm" type="button" data-open="' + p.id + '"><strong>' + esc(p.zh) + '</strong><span class="sk">' + esc(p.sk) + '</span></button>' +
        '<button class="add" type="button" data-add="' + p.id + '" aria-label="加入' + esc(p.zh) + '">＋</button></div>').join('');
      libDone = true;
    }
    const q = $('#lq').value.trim().toLowerCase(), c = $('#lcat').value;
    document.querySelectorAll('#libList .lib-row').forEach(r => { r.hidden = !((!c || r.dataset.cat === c) && (!q || r.dataset.q.includes(q))); });
  }
  $('#lq').addEventListener('input', renderLib);
  $('#lcat').addEventListener('change', renderLib);

  function renderBuilder() {
    renderLib();
    const opt = q => '<option value="' + esc(q.id) + '"' + (q.id === store.cur ? ' selected' : '') + '>' + esc(q.name) + '（' + q.items.length + '）</option>';
    const mine = store.list.filter(q => !q.example), ex = store.list.filter(q => q.example);
    $('#seqPick').innerHTML = '<optgroup label="我的序列">' + mine.map(opt).join('') + '</optgroup>' +
      (ex.length ? '<optgroup label="公開範例（已載入）">' + ex.map(opt).join('') + '</optgroup>' : '');
    renderExamples();
    $('#seqName').value = cur().name;
    resetDel();
    renderTpl();
    updHistBtns();
    renderModBar();
    renderMine();
  }
  /* module target chips + suggestions */
  function renderModBar() {
    $('#modBar').innerHTML = '<span class="mb-label">加入到</span>' +
      '<button class="chip" type="button" data-target="auto" aria-pressed="' + (store.target === 'auto') + '">自動分類</button>' +
      MODULES.map(m => '<button class="chip" type="button" data-target="' + m.k + '" aria-pressed="' + (store.target === m.k) + '">' + m.zh + '</button>').join('');
    const m = MOD[store.target];
    $('#modPanel').hidden = !m;
    if (m) $('#modPanel').innerHTML = '<div class="mp-head"><strong>' + m.zh + '</strong><ul>' + m.tips.map(t => '<li>' + esc(t) + '</li>').join('') + (['open', 'rest'].includes(m.k) ? '<li><a href="#breath">到「呼吸・唱誦」分頁挑呼吸法與唱誦 →</a></li>' : '') + '</ul></div>' +
      '<div class="mp-sugg">' + m.sugg.filter(id => POSE[id]).map(id => '<button class="sg" type="button" data-add="' + id + '" title="加入' + esc(POSE[id].zh) + '"><span class="mini">' + fig(id, 'mini') + '</span><span>' + esc(POSE[id].zh) + '</span><i>＋</i></button>').join('') + '</div>';
  }
  $('#modBar').addEventListener('click', e => {
    const b = e.target.closest('[data-target]'); if (!b) return;
    store.target = b.dataset.target; save(); renderModBar();
  });
  const collapsed = new Set();
  function runs(items) {
    const out = [];
    items.forEach((it, i) => { const last = out[out.length - 1]; if (last && last.mod === it.mod) last.idx.push(i); else out.push({ mod: it.mod, idx: [i] }); });
    return out;
  }
  function renderMine() {
    const q = cur();
    $('#exampleFlag').hidden = !q.example;
    $('#memo').hidden = !q.memo;
    if (q.memo) $('#memo').innerHTML = '<summary>課堂筆記・呼吸法與梵唱</summary><div class="memo-text">' + esc(q.memo) + '</div>';
    $('#tabCount').textContent = q.items.length;
    const opt = $('#seqPick').querySelector('option[value="' + CSS.escape(q.id) + '"]');
    if (opt) opt.textContent = q.name + '（' + q.items.length + '）';
    const row = (it, i) => {
      const p = POSE[it.id];
      const isPeak = (q.peaks || []).includes(it.id);
      return '<div class="my' + (isPeak ? ' peak' : '') + '" draggable="true" data-i="' + i + '"><span class="n" title="拖曳排序">' + (i + 1) + '</span>' +
        '<button class="mini" type="button" data-open="' + it.id + '" style="all:unset;cursor:pointer;background:var(--plate);border-radius:6px" aria-label="查看' + esc(p.zh) + '">' + fig(it.id, 'mini') + '</button>' +
        '<div class="nm"><strong>' + (isPeak ? '<span class="pk">巔峰</span>' : '') + esc(p.zh) + '</strong><span>' + esc(it.note ? it.note : p.sk) + '</span></div>' +
        '<div class="ctrl"><span class="brs"><button type="button" data-br="-1" data-i="' + i + '" aria-label="減少呼吸數">−</button><span>' + (Number(it.br) || 0) + ' 息</span><button type="button" data-br="1" data-i="' + i + '" aria-label="增加呼吸數">＋</button></span>' +
        '<span class="brs"><button type="button" data-rp="-1" data-i="' + i + '" aria-label="減少重複次數">−</button><span>×' + (Number(it.reps) || 1) + '</span><button type="button" data-rp="1" data-i="' + i + '" aria-label="增加重複次數">＋</button></span>' +
        '<button class="ib" type="button" data-mv="-1" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="上移">↑</button>' +
        '<button class="ib" type="button" data-mv="1" data-i="' + i + '"' + (i === q.items.length - 1 ? ' disabled' : '') + ' aria-label="下移">↓</button>' +
        '<button class="ib" type="button" data-rm="' + i + '" aria-label="移除">✕</button></div></div>';
    };
    $('#myList').innerHTML = q.items.length ? runs(q.items).map(r => {
      const m = MOD[r.mod] || MOD.stand, key = r.mod + '@' + r.idx[0], closed = collapsed.has(key);
      const sec = r.idx.reduce((s, i) => s + itemDur(q.items[i]), 0);
      return '<div class="mod-sec"><div class="mod-h"><button class="mod-t" type="button" data-collapse="' + key + '" aria-expanded="' + !closed + '"><span class="caret">' + (closed ? '▸' : '▾') + '</span>' + m.zh + '</button>' +
        '<span class="mod-meta">' + r.idx.length + ' 個・' + fmtMin(sec).replace('約 ', '') + '</span><button class="btn ghost sm" type="button" data-target-here="' + r.mod + '">＋ 在這段加入</button></div>' +
        (closed ? '' : '<div class="mod-items">' + r.idx.map(i => row(q.items[i], i)).join('') + '</div>') + '</div>';
    }).join('') : '<p class="empty">還沒有體式。先選上方的模組，再從體式庫或建議體式按「＋」加入；也可以設定巔峰體式，一鍵排出整堂課。</p>';
    renderPeak(q);
    renderAnalysis(q.items, q.peaks || []);
  }
  $('#myList').addEventListener('click', e => {
    const q = cur();
    const c = e.target.closest('[data-collapse]');
    if (c) { const k = c.dataset.collapse; if (collapsed.has(k)) collapsed.delete(k); else collapsed.add(k); renderMine(); return; }
    const th = e.target.closest('[data-target-here]');
    if (th) { store.target = th.dataset.targetHere; save(); renderModBar(); $('#modBar').scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); toast('接下來加入的體式會放在「' + MOD[store.target].zh + '」'); return; }
    const b = e.target.closest('[data-br],[data-mv],[data-rm],[data-rp]'); if (!b) return;
    if (b.dataset.rm != null) q.items.splice(+b.dataset.rm, 1);
    else if (b.dataset.br != null) { const it = q.items[+b.dataset.i]; it.br = Math.max(1, Math.min(60, it.br + +b.dataset.br)); delete it.bt; }
    else if (b.dataset.rp != null) { const it = q.items[+b.dataset.i]; it.reps = Math.max(1, Math.min(10, (it.reps || 1) + +b.dataset.rp)); if (it.reps === 1) delete it.reps; }
    else {
      const i = +b.dataset.i, j = i + +b.dataset.mv;
      if (j >= 0 && j < q.items.length) {
        if (q.items[j].mod !== q.items[i].mod) q.items[i].mod = q.items[j].mod; /* cross into the neighbouring section */
        else { const t = q.items[i]; q.items[i] = q.items[j]; q.items[j] = t; }
      }
    }
    touched(); renderMine();
    if (b.dataset.mv != null) { const nb = $('#myList').querySelector('[data-mv="' + b.dataset.mv + '"][data-i="' + (+b.dataset.i + +b.dataset.mv) + '"]') || $('#myList').querySelector('[data-mv="' + b.dataset.mv + '"][data-i="' + b.dataset.i + '"]'); if (nb && !nb.disabled) nb.focus(); }
  });
  /* drag & drop */
  let dragI = -1;
  const ml = $('#myList');
  ml.addEventListener('dragstart', e => { const r = e.target.closest('.my'); if (!r) return; dragI = +r.dataset.i; r.classList.add('dragging'); try { e.dataTransfer.setData('text/plain', String(dragI)); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* */ } });
  ml.addEventListener('dragover', e => { const r = e.target.closest('.my'); if (!r || dragI < 0) return; e.preventDefault(); ml.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over')); r.classList.add('drag-over'); });
  ml.addEventListener('drop', e => {
    const r = e.target.closest('.my'); if (!r || dragI < 0) return; e.preventDefault();
    const q = cur(), to = +r.dataset.i; const tmod = q.items[to].mod; const [it] = q.items.splice(dragI, 1); it.mod = tmod; q.items.splice(to, 0, it);
    dragI = -1; touched(); renderMine();
  });
  ml.addEventListener('dragend', () => { dragI = -1; ml.querySelectorAll('.dragging,.drag-over').forEach(x => x.classList.remove('dragging', 'drag-over')); });

  $('#seqPick').addEventListener('change', e => { store.cur = e.target.value; save(); renderBuilder(); });
  $('#seqName').addEventListener('input', e => { const q = cur(); q.name = e.target.value.trim() || '未命名序列'; touched(); const o = $('#seqPick').querySelector('option[value="' + CSS.escape(q.id) + '"]'); if (o) o.textContent = q.name + '（' + q.items.length + '）'; });
  $('#newSeq').addEventListener('click', () => { createSeq('我的序列 ' + (store.list.length + 1), []); renderBuilder(); $('#seqName').focus(); $('#seqName').select(); });
  $('#clearSeq').addEventListener('click', () => {
    const q = cur(); if (!q.items.length) return;
    const backup = q.items.slice(); q.items = []; touched(); renderMine();
    toastUndo('已清空「' + q.name + '」', () => { q.items = backup; save(); renderMine(); });
  });
  function toastUndo(msg, undo) {
    const t = $('#toast'); t.innerHTML = esc(msg) + ' <button type="button" style="all:unset;cursor:pointer;text-decoration:underline;margin-left:8px">復原</button>'; t.hidden = false;
    t.querySelector('button').onclick = () => { undo(); t.hidden = true; };
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 8000);
  }
  function renderExamples() {
    const box = $('#exList'); if (!box) return;
    box.innerHTML = PUBLIC_EXAMPLES.map(x => {
      const has = store.list.some(q => q.id === x.id);
      return '<li><span><strong>' + esc(x.name.replace(/^範例：/, '')) + '</strong>（' + x.items.length + ' 個體式）</span>' +
        '<button class="btn sm" type="button" data-ex="' + esc(x.id) + '">' + (has ? '切換過去' : '載入') + '</button></li>';
    }).join('');
    const q = cur();
    $('#emptyHint').hidden = !(q && !q.example && !q.items.length);
  }
  $('#exPanel').addEventListener('click', e => {
    const b = e.target.closest('[data-ex]'); if (!b) return;
    const x = PUBLIC_EXAMPLES.find(t => t.id === b.dataset.ex); if (!x) return;
    if (!store.list.some(q => q.id === x.id)) {
      store.list = store.list.filter(q => !(q._tmp && !q.items.length));
      const c = JSON.parse(JSON.stringify(x)); c.example = true; inferMods(c.items); if (!c.peaks) c.peaks = [];
      store.list.push(c); toast('已載入範例「' + x.name.replace(/^範例：/, '') + '」，修改後就會變成你自己的序列');
    }
    store.cur = x.id; save(); renderBuilder();
  });
  function renderTpl() {
    const w = $('#tplWrap'); if (!w) return;
    w.innerHTML = TEMPLATES[cur().id] ? '<button class="btn ghost" id="tplRestore" type="button">恢復成原始版本</button>' : '';
  }
  $('#tplWrap').addEventListener('click', e => {
    if (e.target.closest('#tplRestore')) {
      $('#tplWrap').innerHTML = '<span class="confirm">恢復「' + esc(cur().name) + '」？目前的修改會被取代<button class="btn primary" id="tplYes" type="button">恢復</button><button class="btn ghost" id="tplNo" type="button">取消</button></span>';
      $('#tplNo').focus();
    } else if (e.target.closest('#tplNo')) renderTpl();
    else if (e.target.closest('#tplYes')) {
      const q = cur(), T = JSON.parse(JSON.stringify(TEMPLATES[q.id]));
      q.items = T.items; q.peaks = T.peaks || []; if (T.memo) q.memo = T.memo;
      touched(); renderBuilder(); toast('已恢復成原始版本，可以按「上一步」反悔');
    }
  });
  $('#undoBtn').addEventListener('click', undo);
  $('#redoBtn').addEventListener('click', redo);
  function resetDel() { $('#delWrap').innerHTML = '<button class="btn ghost danger" id="delSeq" type="button">刪除</button>'; }
  $('#delWrap').addEventListener('click', e => {
    if (e.target.closest('#delSeq')) {
      $('#delWrap').innerHTML = '<span class="confirm">刪除「' + esc(cur().name) + '」？<button class="btn danger" id="delYes" type="button">刪除</button><button class="btn ghost" id="delNo" type="button">取消</button></span>';
      $('#delNo').focus();
    } else if (e.target.closest('#delNo')) resetDel();
    else if (e.target.closest('#delYes')) {
      const q = cur(); store.list = store.list.filter(x => x !== q);
      if (!store.list.length) createSeq('我的序列 1', []);
      store.cur = store.list[store.list.length - 1].id; save(); renderBuilder(); toast('已刪除「' + q.name + '」');
    }
  });
  $('#exportBtn').addEventListener('click', () => {
    const q = cur(); const txt = JSON.stringify({ name: q.name, memo: q.memo, peaks: q.peaks || [], items: q.items });
    const ta = $('#ioText'); ta.value = txt;
    const fallback = () => { ta.focus(); ta.select(); toast('已產生 JSON，請手動複製'); };
    try { navigator.clipboard.writeText(txt).then(() => toast('已複製序列 JSON'), fallback); } catch (er) { fallback(); }
  });
  $('#backupBtn').addEventListener('click', backupAll);
  $('#importFile').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > LIMITS.importBytes) { toast('檔案太大（上限 2 MB），無法匯入'); e.target.value = ''; return; }
    const r = new FileReader();
    r.onload = () => { $('#ioText').value = String(r.result || ''); $('#importBtn').click(); e.target.value = ''; };
    r.readAsText(f);
  });
  $('#importBtn').addEventListener('click', () => {
    try {
      const raw = $('#ioText').value;
      if (raw.length > LIMITS.importBytes) { toast('檔案太大（上限 2 MB），無法匯入'); return; }
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object') throw new Error('bad');
      if (Array.isArray(d.sequences)) { const n = mergeSeqs(d.sequences, '（匯入）'); toast(n ? '已匯入 ' + n + ' 份序列' : '這些序列都已經在了'); return; }
      const one = sanitizeSeq(Object.assign(Object.create(null), { name: d.name || '匯入的序列', items: d.items, peaks: d.peaks, memo: d.memo }), false);
      const items = one.items;
      if (!items.length) throw new Error('empty');
      createSeq(one.name, items);
      cur().peaks = one.peaks;
      if (one.memo) cur().memo = one.memo;
      save();
      renderBuilder(); toast('已匯入 ' + items.length + ' 個體式');
    } catch (er) { toast('無法匯入：請貼上從這裡匯出的 JSON'); }
  });

  /* ---------- peak poses ---------- */
  const PEAK_OPTS = POSES.filter(p => !['sun', 'rest'].includes(p.cat) && !PREP_SKIP.has(p.id));
  function renderPeak(q) {
    const peaks = q.peaks || [];
    const need = peakNeeds(peaks);
    const groups = { s: [], c: [], t: [] }; for (const k in need) groups[need[k]].push(k);
    const cands = prepCandidates(peaks);
    const inSeq = new Set(q.items.map(it => it.id));
    const byMod = {};
    cands.filter(c => !inSeq.has(c.id)).slice(0, 14).forEach(c => { (byMod[c.mod] = byMod[c.mod] || []).push(c); });
    $('#peakBox').innerHTML =
      '<div class="pk-head"><h3>巔峰體式</h3><span class="pk-sub">一堂課選 2–3 個希望學生完成的體式，其他動作都用來準備它們</span></div>' +
      '<div class="pk-row">' + peaks.map(id => '<span class="pk-chip"><span class="mini">' + fig(id, 'mini') + '</span><button type="button" class="pk-nm" data-open="' + id + '">' + esc(POSE[id].zh) + '</button><button type="button" class="ib" data-unpeak="' + id + '" aria-label="移除巔峰體式' + esc(POSE[id].zh) + '">✕</button></span>').join('') +
      (peaks.length < 3 ? '<select id="peakPick" class="field" aria-label="選擇巔峰體式"><option value="">＋ 選擇巔峰體式…</option>' +
        Object.keys(CATS).filter(c => !['sun', 'rest'].includes(c)).map(c => '<optgroup label="' + CATS[c] + '">' + PEAK_OPTS.filter(p => p.cat === c && !peaks.includes(p.id)).map(p => '<option value="' + p.id + '">' + esc(p.zh) + '</option>').join('') + '</optgroup>').join('') + '</select>' : '') + '</div>' +
      (peaks.length ? '<div class="pk-need"><div class="pk-lbl">需要準備的肌肉</div>' + ['s', 'c', 't'].filter(r => groups[r].length).map(r =>
        '<div class="mrow"><span><i class="sw ' + r + '"></i>' + ROLE_TXT[r] + '</span><div class="mchips">' + groups[r].map(k => '<span class="mchip ' + r + '">' + MUSCLES[k].zh + '</span>').join('') + '</div></div>').join('') + '</div>' +
        '<div class="pk-prep"><div class="pk-lbl">建議的準備動作（依模組，點「＋」加入對應模組）</div>' +
        (Object.keys(byMod).length ? MODULES.filter(m => byMod[m.k]).map(m => '<div class="pp-mod"><span class="pp-m">' + m.zh + '</span><div class="pp-list">' + byMod[m.k].map(c =>
          '<span class="pp"><button type="button" class="pp-nm" data-open="' + c.id + '" title="練到：' + esc(c.hits.map(k => MUSCLES[k].zh).join('、')) + '">' + esc(POSE[c.id].zh) + '</button><button type="button" class="pp-add" data-addmod="' + c.id + '|' + c.mod + '" aria-label="把' + esc(POSE[c.id].zh) + '加入' + m.zh + '">＋</button></span>').join('') + '</div></div>').join('')
          : '<p class="pk-sub" style="margin:4px 0 0">建議的準備動作都已經在序列裡了。</p>') + '</div>' +
        '<div class="pk-act"><button class="btn primary" type="button" id="draftBtn">依巔峰體式排出新序列</button><span class="pk-sub">會另存成新序列，不會改動目前這份</span></div>'
        : '');
  }
  $('#peakBox').addEventListener('change', e => {
    if (e.target.id !== 'peakPick' || !e.target.value) return;
    const q = cur(); q.peaks = (q.peaks || []).concat(e.target.value).slice(0, 3); touched(); renderMine();
    const p = $('#peakPick'); if (p) p.focus();
  });
  $('#peakBox').addEventListener('click', e => {
    const q = cur();
    const u = e.target.closest('[data-unpeak]');
    if (u) { q.peaks = q.peaks.filter(id => id !== u.dataset.unpeak); touched(); renderMine(); return; }
    const ad = e.target.closest('[data-addmod]');
    if (ad) { const [id, m] = ad.dataset.addmod.split('|'); addToSeq(id, m); return; }
    if (e.target.closest('#draftBtn')) {
      const peaks = q.peaks.slice();
      createSeq('巔峰：' + peaks.map(id => POSE[id].zh.replace(/（.*）/, '')).join('・'), draftForPeaks(peaks));
      cur().peaks = peaks; save(); renderBuilder();
      toast('已排出新序列，可以再自由調整');
    }
  });

  /* analysis */
  const INV_IDS = ['salamba-sarvangasana', 'sirsasana', 'sirsasana-b', 'pincha-mayurasana', 'mukta-hasta-sirsasana', 'baddha-hasta-sirsasana', 'halasana'];
  function renderAnalysis(items, peaks) {
    peaks = peaks || [];
    const w = [];
    const cat = i => POSE[items[i].id].cat;
    if (items.length) {
      if (!['sun', 'stand'].includes(cat(0)) && !['warm', 'open'].includes(items[0].mod)) w.push('建議以拜日式或站立體式開始，先讓身體暖起來。');
      items.forEach((it, i) => {
        if (cat(i) === 'back' && !['urdhva-mukha'].includes(it.id)) {
          const nx = items[i + 1];
          if (!nx) w.push('序列最後是後彎，建議接前彎、扭轉或休息來中和脊椎。');
          else if (!['back', 'fold', 'twist', 'rest', 'hip', 'inv'].includes(POSE[nx.id].cat) && nx.id !== 'vinyasa') w.push('第 ' + (i + 1) + ' 個「' + POSE[it.id].zh + '」是後彎，之後建議接前彎或扭轉來中和。');
        }
        if (cat(i) === 'arm' && !['chaturanga', 'vinyasa', 'nakrasana'].includes(it.id) && i < 3) w.push('「' + POSE[it.id].zh + '」放得很前面，手臂平衡建議在身體暖開之後再做。');
        if (INV_IDS.includes(it.id)) { const nx = items[i + 1]; if (nx && POSE[nx.id].cat === 'stand') w.push('第 ' + (i + 1) + ' 個「' + POSE[it.id].zh + '」之後直接站起來，建議先接嬰兒式或坐姿讓血壓回穩。'); }
      });
      const sv = items.findIndex(it => it.id === 'savasana');
      if (sv >= 0 && items.slice(sv + 1).some(it => !['sukhasana', 'padmasana', 'vajrasana', 'baddha-padmasana'].includes(it.id))) w.push('大休息建議放在序列最後。');
      const total = items.reduce((a, it) => a + it.br * breathSec() * (it.reps || 1), 0);
      if (sv < 0 && total > 600) w.push('超過 10 分鐘的練習，建議以大休息（Savasana）結束。');
      if (items.some(it => it.id === 'sirsasana') && !items.some(it => it.id === 'balasana')) w.push('頭倒立之後傳統上會接嬰兒式休息。');
      const lastBack = items.map(it => it.mod === 'back' || POSE[it.id].cat === 'back').lastIndexOf(true);
      if (lastBack >= 0 && lastBack < items.length - 1 && !items.slice(lastBack + 1).some(it => ['fold', 'twist'].includes(POSE[it.id].cat) || ['core', 'hip'].includes(it.mod))) w.push('後彎之後記得用前彎或扭轉復原。');
      for (const pid of peaks) {
        const at = items.findIndex(it => it.id === pid);
        if (at < 0) { w.push('巔峰體式「' + POSE[pid].zh + '」還沒有放進序列。'); continue; }
        const st = Object.keys(POSE[pid].roles).filter(k => POSE[pid].roles[k] === 's');
        const miss = st.filter(k => !items.slice(0, at).some(it => POSE[it.id].roles[k] === 's'));
        if (miss.length) w.push('「' + POSE[pid].zh + '」需要伸展的' + miss.map(k => MUSCLES[k].zh.replace(/（.*）/, '')).join('、') + '，在它之前還沒練到。');
        else if (at > 0) w.push('「' + POSE[pid].zh + '」需要伸展的肌肉，前面都已經準備到了。');
      }
    }
    const total = items.reduce((a, it) => a + itemDur(it), 0);
    const head = items.length ? '<li class="ok">共 ' + items.length + ' 個體式，' + fmtMin(total) + '（每息 ' + breathSec() + ' 秒）</li>' : '';
    $('#warns').innerHTML = head + ([...new Set(w)].slice(0, 8).map(x => '<li>' + esc(x) + '</li>').join('') || (items.length ? '<li class="ok">序列結構看起來很平衡。</li>' : '<li class="ok">加入體式後，這裡會提示編排上要注意的地方。</li>'));
    const load = {};
    for (const it of items) { const p = POSE[it.id]; for (const k in p.roles) { load[k] = load[k] || { s: 0, c: 0 }; load[k][p.roles[k] === 's' ? 's' : 'c'] += it.br * (it.reps || 1); } }
    const arr = Object.keys(load).map(k => ({ k, s: load[k].s, c: load[k].c, t: load[k].s + load[k].c })).sort((a, b) => b.t - a.t).slice(0, 8);
    const max = arr.length ? arr[0].t : 1;
    $('#bars').innerHTML = arr.length ? arr.map(a =>
      '<div class="bar"><span>' + MUSCLES[a.k].zh + '</span><span class="tr" title="伸展 ' + a.s + ' 息・收縮與穩定 ' + a.c + ' 息"><i class="s" style="width:' + (a.s / max * 100) + '%"></i><i class="c" style="width:' + (a.c / max * 100) + '%"></i></span><span class="v">' + a.t + '</span></div>').join('') +
      '<div class="legend" style="margin-top:4px"><span><i class="sw s"></i>伸展</span><span><i class="sw c"></i>收縮・穩定</span><span>數字＝呼吸數</span></div>'
      : '<p style="color:var(--muted);margin:0;font-size:13px">加入體式後會顯示各肌群的累計負荷。</p>';
  }

  /* ---------- boot ---------- */
  initHist();
  $('#tabCount').textContent = cur().items.length;
  route();
  initShare();
  initCloud();
})();
