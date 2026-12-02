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
