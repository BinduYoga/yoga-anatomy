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
  /* simplified front (F) / back (B) views of the torso: local x is left–right, symmetric.
     Used for frontal figures (legs apart) and twists (pelvis one view, chest the other). */
  abdF: [
    ['u', fus(0, -9, 0, 25, 24, 22, 21)],
    ['b', ell(0, -2, 12.5, 6)],
    ['m', 'gmed', fus(-10, 4, -9.5, -5, 4, 6, 3)],
    ['m', 'gmed', fus(10, 4, 9.5, -5, 4, 6, 3)],
    ['m', 'obl', fus(-7, -1, -7.5, 22, 6, 8.5, 7)],
    ['m', 'obl', fus(7, -1, 7.5, 22, 6, 8.5, 7)],
    ['m', 'rect', fus(-2.4, -5, -2.4, 23, 3.6, 4.6, 4.2)],
    ['m', 'rect', fus(2.4, -5, 2.4, 23, 3.6, 4.6, 4.2)],
    ['m', 'psoas', fus(-4, 17, -6.5, -7, 3.5, 5, 3), 1],
    ['m', 'psoas', fus(4, 17, 6.5, -7, 3.5, 5, 3), 1],
  ],
  abdB: [
    ['u', fus(0, -9, 0, 25, 24, 22, 21)],
    ['b', ell(0, -2, 12.5, 6)],
    ['m', 'gmed', fus(-9.5, 4, -8.5, -5, 5, 7, 4)],
    ['m', 'gmed', fus(9.5, 4, 8.5, -5, 5, 7, 4)],
    ['m', 'obl', fus(-8, 4, -8, 21, 4, 6, 5)],
    ['m', 'obl', fus(8, 4, 8, 21, 4, 6, 5)],
    ['m', 'erec', fus(-3, -5, -3, 24, 4.4, 5.4, 4.4)],
    ['m', 'erec', fus(3, -5, 3, 24, 4.4, 5.4, 4.4)],
  ],
  pelvisF: [
    ['m', 'rot', fus(-3, -5, -9, -7, 2.4, 3, 2), 1],
    ['m', 'rot', fus(3, -5, 9, -7, 2.4, 3, 2), 1],
  ],
  pelvisB: [
    ['m', 'gmax', fus(-5, 3, -6, -13, 8, 11, 7)],
    ['m', 'gmax', fus(5, 3, 6, -13, 8, 11, 7)],
  ],
  chestF: [
    ['u', fus(0, -3, 0, 31, 22, 27, 25)],
    ['b', ell(0, 14, 11, 13.5)],
    ['m', 'obl', fus(-7.5, -3, -7.5, 9, 6, 7, 4)],
    ['m', 'obl', fus(7.5, -3, 7.5, 9, 6, 7, 4)],
    ['m', 'rect', fus(-2.4, -3, -2.4, 11, 3.6, 4.4, 3.6)],
    ['m', 'rect', fus(2.4, -3, 2.4, 11, 3.6, 4.4, 3.6)],
    ['m', 'serr', fus(-10, 6, -9.5, 17, 3, 4.4, 3)],
    ['m', 'serr', fus(10, 6, 9.5, 17, 3, 4.4, 3)],
    ['m', 'pec', fus(-5, 16, -8, 27, 7, 10, 6)],
    ['m', 'pec', fus(5, 16, 8, 27, 7, 10, 6)],
    ['m', 'trap', fus(-4.5, 29, -9, 32, 3, 4, 3)],
    ['m', 'trap', fus(4.5, 29, 9, 32, 3, 4, 3)],
    ['b', fus(-12, 29.5, 12, 29.5, 1.8, 2, 1.8)],
  ],
  chestB: [
    ['u', fus(0, -3, 0, 31, 22, 27, 25)],
    ['b', ell(-6.5, 21, 4.5, 7)],
    ['b', ell(6.5, 21, 4.5, 7)],
    ['m', 'lat', fus(-6, 0, -10.5, 21, 6, 10, 5)],
    ['m', 'lat', fus(6, 0, 10.5, 21, 6, 10, 5)],
    ['m', 'erec', fus(-2.8, -2, -2.8, 26, 4, 4.6, 3)],
    ['m', 'erec', fus(2.8, -2, 2.8, 26, 4, 4.6, 3)],
    ['m', 'trap', fus(0, 10, 0, 33, 4, 15, 9)],
  ],
  /* simplified front / back view heads for frontal figures */
  headF: [
    ['m', 'neck', fus(0.5, -1, 0.5, 11, 11, 9, 10)],
    ['b', ell(0.5, 19, 10, 11.5)],
    ['g', fus(-5.5, 13, -5, 18, 3.4, 4, 3)],
    ['g', fus(6.5, 13, 6, 18, 3.4, 4, 3)],
    ['e', ell(-3.6, 21, 1.5, 1.2)],
    ['e', ell(4.6, 21, 1.5, 1.2)],
  ],
  headB: [
    ['m', 'neck', fus(0.5, -1, 0.5, 11, 11, 9, 10)],
    ['b', ell(0.5, 19, 10, 11.5)],
    ['g', fus(0.5, 22, 0.5, 30, 12, 13, 8)],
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

/* angle (our convention) of the vector (dx, dy) */
function angOf(dx, dy) { return Math.atan2(dx, dy) * 180 / Math.PI; }
/* point offset sideways from (x, y) by n along a segment's local +x (perpendicular to angle phi) */
function sideOff(x, y, phi, n) { const r = phi * Math.PI / 180; return [x + n * Math.cos(r), y - n * Math.sin(r)]; }

/* Optional extras on top of the joint angles (all simplified, 2D):
   lo / mo: near / far hip moved sideways (pelvis local x), ao / bo: near / far shoulder moved sideways (chest local x);
     with these a simplified front or back view can show legs apart or both arms.
   ag / bg: near / far hand reaches a target instead of using a1/a2 (b1/b2):
     'lf' / 'mf' near / far foot, 'lk' / 'mk' near / far knee, or [x, y] relative to the hip joint.
     ae / be: elbow bend side (1 or -1).  face: 'f' front / 'b' back view head.
   tv: 'f' / 'b' whole torso seen from the front / back; cv: chest only (a twist: pelvis one way, chest the other).
   v: caption only ('f' front, 'b' back, 'tw' twist, 'top' seen from above, 'side' lying on the side); pending: posture only, muscle roles not verified. */
function buildSkeleton(ang) {
  const A = normAngles(ang);
  const segs = [];
  const add = (k, x, y, phi, layer, view, sc) => {
    const s = { k: view ? k + view : k, base: k, x, y, phi, layer }; if (sc && sc !== 1) s.sc = sc; segs.push(s);
    const [dx, dy] = dirv(phi); const L = SEG_LEN[k] * (sc || 1);
    return [x + dx * L, y + dy * L];
  };
  const tv = ang.tv === 'f' || ang.tv === 'b' ? ang.tv.toUpperCase() : '';
  const cvw = ang.cv === 'f' || ang.cv === 'b' ? ang.cv.toUpperCase() : tv;
  const [ax, ay] = add('abd', 0, 0, A.t1, 'torso', tv);
  const [cx, cy] = add('chest', ax, ay, A.t2, 'torso', cvw);
  const [d2x, d2y] = dirv(A.t2);
  const sx = ax + d2x * 25, sy = ay + d2y * 25;
  segs.push({ k: ang.face === 'f' ? 'headF' : ang.face === 'b' ? 'headB' : 'head', x: cx, y: cy, phi: A.hd, layer: 'torso' });
  segs.push({ k: 'pelvis' + tv, x: 0, y: 0, phi: A.t1, layer: 'pelvis' });
  const legPts = (t, s, ft, o) => {
    const [hx, hy] = sideOff(0, 0, A.t1, o || 0);
    const [tx, ty] = dirv(t), [nx, ny] = dirv(s), [fx, fy] = dirv(ft);
    const k = [hx + tx * SEG_LEN.thigh, hy + ty * SEG_LEN.thigh];
    const n = [k[0] + nx * SEG_LEN.shin, k[1] + ny * SEG_LEN.shin];
    return { h: [hx, hy], k, n, f: [n[0] + fx * 7, n[1] + fy * 7] };
  };
  const LP = legPts(A.l1, A.l2, A.lf, ang.lo), MP = legPts(A.m1, A.m2, A.mf, ang.mo);
  const shoulder = o => sideOff(sx, sy, A.t2, o || 0);
  const SA = shoulder(ang.ao), SB = shoulder(ang.bo);
  /* two-link reach: elbow from law of cosines. This figure's arms are shorter than real proportions (real arms are
     about 20% longer relative to the legs), so an arm that has to reach a grip may lengthen up to 25%; beyond that it points at the target. */
  const reach = (S, T, side) => {
    const dx = T[0] - S[0], dy = T[1] - S[1], D = Math.hypot(dx, dy);
    const sc = Math.min(Math.max(D / (SEG_LEN.uarm + SEG_LEN.farm + 3 - 0.5), 1), 1.25);
    const L1 = SEG_LEN.uarm * sc, L2 = SEG_LEN.farm * sc + 3;
    const d = Math.min(Math.max(D, Math.abs(L1 - L2) + 0.5), L1 + L2 - 0.01);
    const th = angOf(dx, dy);
    const al = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)) * 180 / Math.PI;
    const u = th + (side || 1) * al;
    const [ux, uy] = dirv(u), E = [S[0] + ux * L1, S[1] + uy * L1];
    return [u, angOf(T[0] - E[0], T[1] - E[1]), sc];
  };
  const target = g => {
    if (Array.isArray(g)) return g;
    if (g === 'lf') return LP.f; if (g === 'mf') return MP.f;
    if (g === 'lk') return LP.k; if (g === 'mk') return MP.k;
    return null;
  };
  const solve = (g, S, side) => { const T = g && target(g); return T ? reach(S, T, side) : null; };
  const ra = solve(ang.ag, SA, ang.ae);
  if (ra) { A.a1 = ra[0]; A.a2 = ra[1]; if (ang.ah == null) A.ah = ra[1] + 40; if (ang.b1 == null) { A.b1 = A.a1; A.b2 = A.a2; A.bh = A.ah; } }
  const rb = solve(ang.bg, SB, ang.be);
  if (rb) { A.b1 = rb[0]; A.b2 = rb[1]; if (ang.bh == null) A.bh = rb[1] + 40; }
  const arm = (S, u, f, h, layer, sc) => { const e = add('uarm', S[0], S[1], u, layer, '', sc); const w = add('farm', e[0], e[1], f, layer, '', sc); add('hand', w[0], w[1], h, layer); };
  const leg = (P, t, s, ft, layer) => { const k = add('thigh', P.h[0], P.h[1], t, layer); const n = add('shin', k[0], k[1], s, layer); add('foot', n[0], n[1], ft, layer); };
  arm(SB, A.b1, A.b2, A.bh, 'farArm', rb && rb[2]);
  leg(MP, A.m1, A.m2, A.mf, 'farLeg');
  leg(LP, A.l1, A.l2, A.lf, 'nearLeg');
  arm(SA, A.a1, A.a2, A.ah, 'nearArm', ra && ra[2]);

  // ground + bounds
  const pts = [];
  for (const s of segs) {
    if (s.k.startsWith('pelvis')) continue;
    if (s.k.startsWith('head')) {
      const [hx, hy] = l2w(s, 0.5, 19);
      pts.push([hx - 11, hy], [hx + 11, hy], [hx, hy - 11.5], [hx, hy + 11.5]);
      continue;
    }
    const hw = SEG_HW[s.base || s.k], L = SEG_LEN[s.base || s.k] * (s.sc || 1);
    for (const ly of [0, L]) for (const lx of [-hw, hw]) pts.push(l2w(s, lx, ly));
  }
  if (ang.seat !== false) { /* sitting bones: just below the hip joint, whatever the pelvis tilt */ pts.push([-3, 12], [5, 12]); }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  return { segs, A, minX, maxX, minY, maxY };
}

const LAYER_ORDER = ['farArm', 'farLeg', 'torso', 'nearLeg', 'pelvis', 'nearArm'];
/* under: 'arms' — both arms drawn beneath the legs (e.g. 龜式 seen from above, arms threaded under the knees) */
const LAYER_ARMS_UNDER = ['farArm', 'nearArm', 'torso', 'farLeg', 'nearLeg', 'pelvis'];
const TORSO_ORDER = { abd: 0, abdF: 0, abdB: 0, chest: 1, chestF: 1, chestB: 1, head: 2, headF: 2, headB: 2 };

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
  /* any roles object (even empty, e.g. 大休息) dims unmarked muscles to neutral; only roles: null shows plain anatomy colours */
  const focus = roles ? ' focus' : '';
  let body = '';
  for (const layer of (ang.under === 'arms' ? LAYER_ARMS_UNDER : LAYER_ORDER)) {
    let segs = sk.segs.filter(s => s.layer === layer);
    if (layer === 'torso') segs.sort((a, b) => TORSO_ORDER[a.k] - TORSO_ORDER[b.k]);
    let g = '';
    for (const s of segs) {
      const parts = PARTS[s.k];
      g += '<g transform="translate(' + f1(s.x) + ' ' + f1(s.y) + ') rotate(' + f1(-s.phi) + ')' + (s.sc ? ' scale(1 ' + f1(s.sc * 100) / 100 + ')' : '') + '">' +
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
function mkRoles(s, c, t) {
  const roles = {};
  for (const k of (t || '').split(' ').filter(Boolean)) roles[k] = 't';
  for (const k of (c || '').split(' ').filter(Boolean)) roles[k] = 'c';
  for (const k of (s || '').split(' ').filter(Boolean)) roles[k] = 's';
  return roles;
}
function P(id, sk, zh, en, cat, ang, s, c, t, ben, cau, br) {
  const roles = mkRoles(s, c, t);
  /* 同一條肌肉列在兩種作用（例如扭轉時腹斜肌一側伸展、一側收縮）：圖上只能顯示一種顏色（伸展＞收縮＞穩定），詳細頁兩種都列出 */
  const all = {};
  for (const [r, str] of [['s', s], ['c', c], ['t', t]]) for (const k of (str || '').split(' ').filter(Boolean)) (all[k] = all[k] || []).includes(r) || all[k].push(r);
  const multi = Object.keys(all).filter(k => all[k].length > 1).reduce((o, k) => (o[k] = all[k], o), {});
  const p = { id, sk, zh, en, cat, ang, roles, multi, ben: ben.split('|'), cau, br: br == null ? 5 : br };
  POSES.push(p); POSE[id] = p;
}

/* ---------- 拜日式與串連 ---------- */
P('surya-a', 'Surya Namaskara A', '拜日式 A', 'Sun Salutation A', 'sun',
  { t1: 45, t2: 42, hd: 35, a1: 40, a2: 40, ah: 90, l1: -36, l2: -36, lf: 65 },
  'ham calf lat pec rect', 'tri delt quad erec serr', 'obl',
  '一個動作配合一次呼吸，把呼吸和動作串在一起，讓全身暖起來|連續動作讓身體暖起來，為後面的體式做準備|建立呼吸、凝視（Drishti）和收束（Bandha）的節奏',
  '照自己的呼吸長度做，不要憋氣；手腕不適可先屈膝', 13);
P('surya-b', 'Surya Namaskara B', '拜日式 B', 'Sun Salutation B', 'sun',
  { a1: 178, hd: 192, l1: 88, l2: 2, lf: 92, m1: -65, m2: -65, mf: 45 },
  'psoas ham calf lat pec', 'quad gmax tri delt erec', 'add obl',
  '加入椅子式和戰士一式，進一步強化下肢|17 個連續動作，作為整堂課的暖身|反覆伸展髖屈肌，平衡久坐造成的緊繃',
  '戰士式前膝對齊腳尖；膝蓋不適時減少屈膝幅度', 21);
P('vinyasa', 'Vinyasa', '串連', 'Half Vinyasa', 'sun',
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
  '伸展體側和背闊肌，打開肩關節|抬高胸廓，幫助深吸氣',
  '肩膀夾擠或受傷時，雙手可以打開與肩同寬', 1);
P('uttanasana', 'Uttanasana', '站立前彎', 'Standing Forward Bend', 'fold',
  { t1: 22, t2: 2, hd: -8, a1: -26, l1: 3, a2: 70, ah: 90 },
  'ham calf erec gmax', 'quad psoas', 'tib',
  '深度伸展膕旁肌和小腿後側|放鬆頸部和背部的緊張|頭低於心臟；傳統上用來讓心情平靜',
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
  '伸展胸腔、腹部和髖屈肌|強化背部和手臂，改善駝背|擴張胸廓、打開胸口',
  '下背不適時收緊臀部和腹部；肩膀遠離耳朵', 1);
P('adho-mukha', 'Adho Mukha Svanasana', '下犬式', 'Downward-Facing Dog', 'inv',
  { t1: 45, t2: 42, hd: 35, a1: 40, a2: 40, ah: 90, l1: -36, l2: -36, lf: 65 },
  'ham calf lat erec', 'delt tri quad serr', 'rect fore',
  '同時伸展整條身體後側鏈|強化肩膀、手臂和手腕|頭低於心臟的輕度倒轉姿勢',
  '高血壓或青光眼時不要停留太久；手腕痛時把重量分散到整個手掌', 5);

/* ---------- 站立體式 ---------- */
P('padangusthasana', 'Padangusthasana', '手抓大腳趾前彎', 'Big Toe Pose', 'fold',
  { t1: 16, t2: -4, hd: -12, a1: -30, a2: 70, l1: 3, ah: 90 },
  'ham calf erec gmax', 'bic quad psoas', 'fore',
  '伸展大腿後側、小腿和整條背部|拉手的動作帶出更深的髖屈曲',
  '腰背不適時屈膝；不要硬拉造成駝背');
P('padahastasana', 'Padahastasana', '手墊腳下前彎', 'Hand Under Foot', 'fold',
  { t1: 8, t2: -14, hd: -20, a1: -66, a2: 12, ah: 90, l1: 3 },
  'ham calf erec fore', 'quad bic', 'tib',
  '比手抓腳趾更深地伸展身體後側|伸展手腕屈肌|傳統上認為能刺激消化（尚未經充分研究證實）',
  '腕關節不適時改回手抓腳趾');
P('utthita-trikonasana', 'Utthita Trikonasana', '三角式', 'Extended Triangle', 'stand',
  { v: 'f', tv: 'f', face: 'f', t1: 108, t2: 104, hd: 110, ao: -12, bo: 12, lo: -6, mo: 6, ag: 'lk', b1: 182, b2: 182, bh: 182, l1: 32, l2: 32, lf: 120, m1: -32, m2: -32, mf: 20 },
  'ham add obl lat', 'quad delt', 'gmed erec obl',
  '伸展大腿後側、內收肌和體側|強化腿部和核心側面的穩定|打開胸腔和肩膀',
  '頸部不適時看前方或地面；前腿膝蓋不要過伸');
P('parivrtta-trikonasana', 'Parivrtta Trikonasana', '扭轉三角式', 'Revolved Triangle', 'twist',
  { v: 'tw', cv: 'b', face: 'b', t1: 100, t2: 96, hd: 100, ao: -12, bo: 12, ag: [52, 74], b1: 180, b2: 180, bh: 180, l1: 25, l2: 25, lf: 115, m1: -25, m2: -25, mf: 60 },
  'ham gmed obl erec', 'obl quad', 'add delt',
  '扭轉脊椎，增加胸椎的活動度|伸展大腿後側和臀部外側|傳統上認為能刺激消化（尚未經充分研究證實）',
  '下背或骶髂關節不適時縮小步距，扭轉從胸椎開始');
P('utthita-parsvakonasana', 'Utthita Parsvakonasana', '側角伸展式', 'Extended Side Angle', 'stand',
  { v: 'f', tv: 'f', face: 'f', t1: 118, t2: 122, hd: 128, ao: -12, bo: 12, lo: -6, mo: 6, ag: [38, 42], ae: -1, b1: 126, b2: 126, bh: 126, l1: 90, l2: 0, lf: 90, m1: -67, m2: -67, mf: 20 },
  'add lat obl psoas', 'quad gmax delt', 'gmed obl',
  '從後腳跟到指尖拉長整個身體側線|強化大腿和臀部|伸展內收肌，開展髖部',
  '前膝對齊第二腳趾，不要內扣');
P('parivrtta-parsvakonasana', 'Parivrtta Parsvakonasana', '扭轉側角式', 'Revolved Side Angle', 'twist',
  { v: 'tw', cv: 'b', face: 'b', t1: 105, t2: 110, hd: 115, ao: -12, bo: 12, ag: [56, 42], b1: 128, b2: 128, bh: 128, l1: 90, l2: 0, lf: 90, m1: -67, m2: -67, mf: 30 },
  'gmed obl erec psoas', 'obl quad gmax', 'add',
  '深度扭轉胸椎與腰椎|強化腿部，提升平衡感|伸展後腿的髖屈肌',
  '平衡不穩時後膝可著地；不要用手臂硬扭');
P('prasarita-padottanasana', 'Prasarita Padottanasana', '寬腿前彎', 'Wide-Legged Forward Bend', 'fold',
  { v: 'f', tv: 'b', face: 'b', t1: 2, t2: -2, hd: 0, ao: -12, bo: 12, ag: [14, 73], ae: -1, bg: [-14, 73], be: 1, lo: -6, mo: 6, l1: 27, l2: 27, lf: 60, m1: -27, m2: -27, mf: -60, seat: false },
  'ham add erec calf', 'quad', 'tri delt',
  '伸展大腿後側和內收肌|頭部向下，達到輕度倒轉的效果|A、B、C、D 四個變化分別加入手臂和肩膀的伸展',
  '低血壓者起身要慢；頭頂不要承受太多重量');
P('parsvottanasana', 'Parsvottanasana', '加強側伸展', 'Intense Side Stretch', 'fold',
  { t1: 30, t2: 14, hd: 4, a1: 195, a2: 20, l1: 22, l2: 22, lf: 110, m1: -22, m2: -22, mf: 60 },
  'ham calf erec pec delt', 'quad rot', 'gmed add',
  '單腿深度伸展大腿後側|反轉祈禱手打開肩膀前側和胸口|鍛鍊骨盆在不對稱站姿下的平衡',
  '肩膀緊時雙手改抓手肘；前膝微彎保護膝蓋');
P('utthita-hasta-padangusthasana', 'Utthita Hasta Padangusthasana', '手抓腳趾單腿站立', 'Extended Hand-to-Big-Toe', 'stand',
  { t1: 168, t2: 150, hd: 162, ag: 'lf', ae: -1, ah: 120, b1: -35, b2: 55, l1: 96, l2: 96, lf: 176, m1: 0, m2: 0, mf: 90, seat: false },
  'ham calf add', 'psoas quad rect', 'gmed calf tib',
  '強化支撐腿和腳踝，大幅提升平衡感|伸展抬起腿的大腿後側|練習穩定凝視點（drishti）與單腳平衡',
  '抬腿那側的膝蓋可以微彎，或用瑜伽繩輔助');
P('ardha-baddha-padmottanasana', 'Ardha Baddha Padmottanasana', '半蓮花站立前彎', 'Half-Bound Lotus Forward Bend', 'hip',
  { t1: 14, t2: -2, hd: -10, a1: 200, a2: 110, b1: -60, b2: 30, bh: 90, l1: 40, l2: 205, lf: 205, m1: 0, m2: 0, mf: 90 },
  'rot ham gmax pec delt', 'quad', 'gmed calf',
  '打開髖關節外旋|伸展支撐腿的後側|蓮花腳跟靠近下腹；傳統上認為能刺激消化（尚未經充分研究證實）',
  '膝蓋有任何刺痛就停止；髖外旋不足時不要硬做蓮花');
P('utkatasana', 'Utkatasana', '椅子式', 'Chair', 'stand',
  { t1: 145, t2: 158, hd: 170, a1: 165, a2: 168, l1: 60, l2: -18, lf: 90 },
  'lat', 'quad gmax erec delt calf', 'rect add',
  '強化大腿、臀部和小腿|鍛鍊背部伸展肌和肩膀的耐力|大腿與臀部持續用力，讓身體暖起來',
  '膝蓋不適時減少屈膝；保持下背自然弧度');
P('virabhadrasana-a', 'Virabhadrasana A', '戰士一式', 'Warrior I', 'stand',
  { a1: 178, hd: 192, l1: 88, l2: 2, lf: 92, m1: -65, m2: -65, mf: 45 },
  'psoas quad lat calf', 'quad gmax delt erec', 'add obl',
  '伸展後腿的髂腰肌和小腿|強化前腿的大腿和臀部|打開胸腔和肩膀',
  '前膝對齊第二腳趾，不要內扣');
P('virabhadrasana-b', 'Virabhadrasana B', '戰士二式', 'Warrior II', 'stand',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, lo: -6, mo: 6, a1: 90, a2: 90, ah: 90, b1: -90, b2: -90, bh: -90, hd: 180, l1: 88, l2: 0, lf: 90, m1: -65, m2: -65, mf: 20 },
  'add psoas', 'quad gmax delt trap', 'gmed obl',
  '強化大腿、臀部和肩膀的耐力|開展髖部和內收肌|練習下盤的穩定',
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
  '完整伸展身體後側，從腳跟到頭頂|傳統上用來讓身心安靜下來|傳統上認為能刺激消化（尚未經充分研究證實）',
  '腰椎間盤突出時保持背部平直，或微屈膝');
P('purvottanasana', 'Purvottanasana', '反向棒式', 'Upward Plank', 'back',
  { t1: 241, t2: 245, hd: 300, a1: 0, a2: 0, ah: 90, l1: 61, l2: 61, lf: 50 },
  'pec delt psoas rect bic', 'gmax ham erec tri trap', 'quad',
  '中和前彎，伸展身體前側|強化臀部、大腿後側和手臂|打開肩膀前側和胸口',
  '頸部不適時下巴微收，不要讓頭往後掉');
P('ardha-baddha-padma-paschimottanasana', 'Ardha Baddha Padma Paschimottanasana', '半蓮花坐姿前彎', 'Half-Bound Lotus Forward Bend', 'hip',
  { t1: 112, t2: 104, hd: 96, a1: -120, a2: 150, b1: 92, b2: 92, bh: 120, l1: 88, l2: -88, lf: -80, m1: 85, m2: 85, mf: 175 },
  'ham rot erec calf pec', 'psoas', 'rect',
  '同時開展髖部外旋並伸展另一條腿|蓮花腳跟靠近下腹；傳統上認為能刺激消化（尚未經充分研究證實）|背後綁手打開肩膀',
  '膝蓋有壓力就不要綁手，改用手抓腳');
P('triang-mukhaikapada-paschimottanasana', 'Triang Mukhaikapada Paschimottanasana', '單腿跪伸展前彎', 'Three-Limbed Forward Bend', 'fold',
  { t1: 112, t2: 104, hd: 96, a1: 92, a2: 92, ah: 120, l1: 88, l2: -92, lf: -92, m1: 85, m2: 85, mf: 175 },
  'ham quad tib calf erec', 'psoas', 'add obl',
  '伸展彎曲腿的股四頭肌和腳背|鍛鍊骨盆左右平衡|放鬆足弓和腳踝',
  '膝蓋內側疼痛時在臀下墊毯子');
P('janu-sirsasana-a', 'Janu Sirsasana A', '頭碰膝前彎 A', 'Head-to-Knee A', 'fold',
  { t1: 116, t2: 106, hd: 98, ag: 'mf', ae: -1, l1: 79, l2: -92, lf: -40, m1: 82, m2: 82, mf: 175 },
  'ham erec add rot lat', 'psoas', 'obl',
  '單側伸展大腿後側和下背|開展彎曲腿的髖部和內收肌|傳統上用來讓身心安靜下來',
  '彎曲腿的膝蓋不要懸空太高，可在下方墊支撐');
P('janu-sirsasana-b', 'Janu Sirsasana B', '頭碰膝前彎 B', 'Head-to-Knee B', 'fold',
  { t1: 116, t2: 106, hd: 98, ag: 'mf', ae: -1, l1: 84, l2: -84, lf: -170, m1: 78, m2: 78, mf: 175, seat: false },
  'ham erec add rot', 'psoas', 'obl',
  '會陰坐在腳跟上，啟動根鎖（Mula Bandha）|伸展大腿後側和背部',
  '腳踝不適時減少坐上去的重量');
P('janu-sirsasana-c', 'Janu Sirsasana C', '頭碰膝前彎 C', 'Head-to-Knee C', 'fold',
  { t1: 116, t2: 106, hd: 98, ag: 'mf', ae: -1, l1: 62, l2: -150, lf: 20, m1: 82, m2: 82, mf: 175 },
  'ham erec rot add tib', 'psoas', 'obl',
  '強烈伸展腳趾、腳踝和髖部外旋|強化足弓|鍛鍊膝關節在扭轉中的控制',
  '膝蓋有扭轉壓力時立刻退出，不要勉強');
P('marichyasana-a', 'Marichyasana A', '聖哲馬里奇 A', 'Marichi A', 'fold',
  { t1: 118, t2: 108, hd: 100, ag: [-14, -6], ae: -1, bg: [-14, -6], be: -1, l1: 142, l2: 2, lf: 92, m1: 85, m2: 85, mf: 175 },
  'ham gmax erec pec delt', 'psoas', 'add',
  '伸展大腿後側和彎曲腿的臀部|綁手打開肩膀前側|傳統上認為能刺激消化（尚未經充分研究證實）',
  '肩膀很緊時用瑜伽繩連接雙手');
P('marichyasana-b', 'Marichyasana B', '聖哲馬里奇 B', 'Marichi B', 'hip',
  { t1: 118, t2: 108, hd: 100, ag: [-14, -6], ae: -1, bg: [-14, -6], be: -1, l1: 142, l2: 2, lf: 92, m1: 84, m2: -92, mf: -80 },
  'rot gmax erec pec delt', 'psoas', 'add',
  '結合半蓮花和前彎，深度開展髖部|蓮花腳跟靠近下腹；傳統上認為能刺激消化（尚未經充分研究證實）|綁手打開肩膀',
  '蓮花那側的膝蓋要有支撐，疼痛就停止');
P('marichyasana-c', 'Marichyasana C', '聖哲馬里奇 C', 'Marichi C', 'twist',
  { v: 'tw', cv: 'f', face: 'f', t1: 178, t2: 180, hd: 180, ao: -12, bo: 12, bg: [-14, -8], be: 1, ag: [-14, -8], ae: -1, l1: 142, l2: 2, lf: 92, m1: 88, m2: 88, mf: 175 },
  'obl erec gmax pec', 'obl erec', 'add rect',
  '扭轉脊椎，維持椎間盤的活動|傳統上認為能刺激消化（尚未經充分研究證實）|打開胸口和肩膀',
  '先坐高延長脊椎再扭轉；不要用手臂撬');
P('marichyasana-d', 'Marichyasana D', '聖哲馬里奇 D', 'Marichi D', 'twist',
  { v: 'tw', cv: 'f', face: 'f', t1: 178, t2: 180, hd: 180, ao: -12, bo: 12, bg: [-14, -8], be: 1, ag: [-14, -8], ae: -1, l1: 142, l2: 2, lf: 92, m1: 86, m2: -92, mf: -80 },
  'obl erec rot gmax pec', 'obl', 'add rect',
  '初級序列中最深的扭轉，結合髖外旋|提升脊椎和髖部的整體活動度',
  '半蓮花不穩時先練 Marichyasana C');
P('navasana', 'Navasana', '船式', 'Boat', 'core',
  { t1: 212, t2: 205, hd: 190, a1: 92, a2: 92, ah: 92, l1: 138, l2: 138, lf: 150 },
  'ham', 'psoas rect quad add obl', 'erec',
  '強化腹肌和髖屈肌|鍛鍊坐骨上的平衡|Ashtanga 中做 5 次，每次之間抬臀，產生大量熱能',
  '下背不適時屈膝；保持胸口上提，不要塌背');
P('bhujapidasana', 'Bhujapidasana', '壓臂式', 'Shoulder-Pressing', 'arm',
  { v: 'f', tv: 'f', face: 'f', ao: -11, bo: 11, a1: 2, a2: -2, ah: 90, b1: -2, b2: 2, bh: -90, lo: -6, mo: 6, l1: 120, l2: -40, lf: -90, m1: -120, m2: 40, mf: 90, seat: false },
  'add ham rot', 'tri serr pec rect psoas', 'fore delt',
  '強化手臂、手腕和核心|開展髖部和內收肌|提升身體控制和協調',
  '手腕受傷時不要做；下巴碰地時注意頸部');
P('kurmasana', 'Kurmasana', '龜式', 'Tortoise', 'fold',
  { v: 'top', under: 'arms', tv: 'b', face: 'b', t1: 90, t2: 90, hd: 90, ao: -12, bo: 12, a1: -14, a2: -14, ah: -14, b1: 194, b2: 194, bh: 194, lo: -6, mo: 6, l1: 48, l2: 62, lf: 62, m1: 132, m2: 118, mf: 118, seat: false },
  'ham erec gmax add lat', 'quad psoas', 'rect',
  '深度伸展背部和大腿後側|傳統上視為收攝感官（pratyāhāra）的練習|打開肩胛之間',
  '腰背不適時不要強求胸口貼地');
P('supta-kurmasana', 'Supta Kurmasana', '臥龜式', 'Sleeping Tortoise', 'hip',
  { v: 'top', under: 'arms', tv: 'b', face: 'b', t1: 90, t2: 90, hd: 90, ao: -12, bo: 12, ag: [10, 3], ae: 1, bg: [10, -3], be: -1, lo: -6, mo: 6, l1: 60, l2: 114, lf: 150, m1: 120, m2: 66, mf: 30, seat: false },
  'ham gmax erec rot add', 'rect', 'neck',
  '極度開展髖部和下背|雙手背後相扣，打開肩膀|深度內攝，練習放下抵抗',
  '頸部或下背有傷時避免雙腿繞到頭後');
P('garbha-pindasana', 'Garbha Pindasana', '胎兒式', 'Embryo in the Womb', 'hip',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, hd: 180, lo: -6, mo: 6, l1: 145, l2: -118, lf: -100, m1: -145, m2: 118, mf: 100, ag: [6, -60], bg: [-6, -60] },
  'rot add erec', 'rect psoas', 'obl',
  '蓮花坐姿中沿著脊椎前後滾動（傳統做法滾 9 次）|強化腹部和核心控制|開展髖部，培養耐心',
  '沒有穩定的蓮花坐時不要穿手；在軟墊上滾動');
P('kukkutasana', 'Kukkutasana', '公雞式', 'Rooster', 'arm',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, hd: 180, lo: -6, mo: 6, l1: 124, l2: -120, lf: -104, m1: -124, m2: 120, mf: 104, a1: 12, a2: 6, ah: 0, b1: -12, b2: -6, bh: 0, seat: false },
  'rot', 'tri delt serr rect', 'fore psoas',
  '強化手臂和手腕|蓮花加上雙手撐起，訓練核心收束|練習手臂支撐與平衡',
  '手腕受傷時避免');
P('baddha-konasana', 'Baddha Konasana', '束角式', 'Bound Angle', 'hip',
  { t1: 120, t2: 110, hd: 100, a1: 80, a2: 20, ah: 90, l1: 84, l2: -92, lf: -60 },
  'add rot gmax erec', 'psoas', 'rect',
  '伸展內收肌和腹股溝',
  '膝蓋不要用手往下壓；腹股溝受傷時不要做');
P('upavistha-konasana', 'Upavistha Konasana', '坐角式', 'Wide-Angle Seated Forward Bend', 'fold',
  { v: 'top', tv: 'b', face: 'b', t1: 90, t2: 90, hd: 90, ao: -12, bo: 12, ag: 'lf', bg: 'mf', lo: -6, mo: 6, l1: 42, l2: 42, lf: 42, m1: 138, m2: 138, mf: 138, seat: false },
  'add ham erec', 'psoas quad', 'rect',
  '伸展內收肌和大腿後側|B 式在坐骨上平衡，強化核心',
  '膝蓋骨朝上，避免腿往內轉造成膝蓋壓力');
P('supta-konasana', 'Supta Konasana', '臥角式', 'Reclining Angle', 'inv',
  { v: 'b', tv: 'b', face: 'b', t1: 0, t2: 0, hd: 0, lo: 6, mo: -6, ao: 13, bo: -13, l1: 27, l2: 27, lf: 60, m1: -27, m2: -27, mf: -60, ag: 'lf', bg: 'mf', seat: false },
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
  '結合平衡和前彎|強化腹部，伸展身體後側|練習在坐骨上保持平衡',
  '下背不適時屈膝');
P('setu-bandhasana', 'Setu Bandhasana', '頭頂支撐橋式', 'Bridge (Crown Supported)', 'back',
  { t1: -55, t2: -55, hd: 0, a1: 120, a2: -120, l1: 50, l2: 20, lf: 100 },
  'rect psoas pec', 'gmax ham erec neck', 'quad',
  '強化頸部、背部和臀部|伸展身體前側|為後彎做準備',
  '頸部有傷時絕對不要做；改做一般橋式');

/* ---------- 中級序列 ---------- */
P('pasasana', 'Pasasana', '套索式', 'Noose', 'twist',
  { v: 'tw', cv: 'f', face: 'f', t1: 150, t2: 178, hd: 180, ao: -12, bo: 12, ag: [-16, -6], ae: -1, bg: [-16, -6], be: 1, l1: 120, l2: -25, lf: 90, m1: 116, m2: -28, mf: 86, seat: false },
  'calf erec lat pec', 'obl quad', 'add tib',
  '深蹲加扭轉，伸展小腿和腳踝|傳統上認為能刺激消化（尚未經充分研究證實）|開啟中級序列的脊椎活動',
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
  { t1: 100, t2: 116, hd: 125, ag: 'lf', ae: -1, l1: -122, l2: 145, lf: 150, seat: false },
  'quad psoas rect pec delt', 'erec gmax ham trap', 'add',
  '同時伸展身體前側和強化背側|打開胸腔',
  '懷孕、腹部手術後避免');
P('parsva-dhanurasana', 'Parsva Dhanurasana', '側弓式', 'Side Bow', 'back',
  { v: 'side', tv: 'f', face: 'f', t1: 93, t2: 98, hd: 104, ag: 'lf', ae: -1, bg: 'mf', be: -1, lo: -4, mo: 4, ao: -10, bo: 10, l1: -104, l2: 130, lf: 150, m1: -114, m2: 140, mf: 150, seat: false },
  'quad psoas rect pec obl', 'erec gmax ham', 'obl add',
  '側滾維持弓形，強化核心整體控制|左右各一次，平衡身體',
  '肩膀不穩時先熟練弓式');
P('ustrasana', 'Ustrasana', '駱駝式', 'Camel', 'back',
  { t1: 205, t2: 252, hd: 305, a1: -15, a2: -15, ah: -15, l1: -15, l2: -90, lf: -90 },
  'rect psoas quad pec neck tib', 'erec gmax ham tri', 'add',
  '深度伸展身體前側，從大腿到喉嚨|強化背部和臀部|打開胸腔',
  '頸部不適時下巴微收；髖部保持在膝蓋正上方');
P('laghu-vajrasana', 'Laghu Vajrasana', '小雷電式', 'Little Thunderbolt', 'back',
  { t1: 215, t2: 285, hd: 340, a1: -5, a2: -5, ah: -80, l1: 35, l2: -90, lf: -90 },
  'quad psoas rect pec', 'quad erec gmax', 'add tri',
  '極度強化股四頭肌（離心控制）|深度後彎，打開胸椎|培養勇氣和信任',
  '只在駱駝式穩定後練習');
P('kapotasana', 'Kapotasana', '鴿王式', 'Pigeon (Kneeling)', 'back',
  { t1: 218, t2: 300, hd: 355, a1: 10, a2: -80, ah: -90, l1: 15, l2: -90, lf: -90 },
  'rect psoas quad pec lat delt', 'erec gmax tri', 'add serr',
  '中級序列的後彎高峰，打開整條身體前側|大幅增加胸椎和肩膀的活動度',
  '需要老師指導；下背有壓迫感時退回');
P('supta-vajrasana', 'Supta Vajrasana', '臥雷電式', 'Reclining Thunderbolt', 'back',
  { t1: 240, t2: 300, hd: 330, a1: -80, a2: 30, l1: 50, l2: -100, lf: -90, seat: false },
  'rect psoas quad rot pec', 'erec', 'add',
  '蓮花坐姿中的後彎，打開喉嚨和胸口|強化背部|傳統上由老師扶住膝蓋',
  '沒有穩定的蓮花坐時不要做');
P('bakasana', 'Bakasana', '鶴式', 'Crane', 'arm',
  { t1: 72, t2: 76, hd: 90, a1: 2, a2: 2, ah: 90, l1: 52, l2: -128, lf: -140, seat: false },
  'erec', 'tri serr rect delt fore add psoas', 'pec',
  '強化手臂、手腕和核心|A 式從下犬跳入，B 式訓練跳躍控制|練習手臂支撐與重心前移',
  '在前方放枕頭防止往前摔');
P('bharadvajasana', 'Bharadvajasana', '巴拉瓦伽扭轉', "Bharadvaja's Twist", 'twist',
  { a1: -60, a2: 30, b1: 70, b2: 20, l1: 82, l2: -100, lf: -90, m1: 88, m2: -92, mf: -92 },
  'obl erec quad rot', 'obl', 'rect',
  '溫和扭轉脊椎|伸展股四頭肌和髖部|後彎之後的中和',
  '膝蓋不適時把半蓮花改成簡單盤腿');
P('ardha-matsyendrasana', 'Ardha Matsyendrasana', '半魚王式', 'Half Lord of the Fishes', 'twist',
  { a1: -35, a2: 0, ah: 90, b1: 110, b2: 20, l1: 140, l2: 5, lf: 92, m1: 90, m2: -90, mf: -90 },
  'obl erec gmax rot', 'obl', 'add',
  '扭轉脊椎，增加旋轉活動度|伸展臀部外側|傳統上認為能刺激消化（尚未經充分研究證實）',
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
  '仰躺時深度開展髖部，背部有地面支撐',
  '頸部受傷時避免把雙腿壓在頭後');
P('tittibhasana', 'Tittibhasana', '螢火蟲式', 'Firefly', 'arm',
  { t1: 110, t2: 105, hd: 100, a1: 2, a2: 2, ah: 90, l1: 100, l2: 100, lf: 160, seat: false },
  'ham add', 'tri serr rect psoas quad', 'delt fore',
  '強化手臂和核心|伸展大腿後側和內收肌|A–D 四個變化包含前彎和走步',
  '手腕受傷時避免');
P('pincha-mayurasana', 'Pincha Mayurasana', '前臂倒立', 'Forearm Balance', 'inv',
  { t1: -4, t2: 8, hd: -30, a1: 0, a2: -90, ah: -90, l1: 176, l2: 176, lf: 185, seat: false },
  'lat pec rect', 'delt trap tri serr erec', 'obl add',
  '強化肩膀和上背|頭低於心臟的倒轉體式|培養平衡和信心',
  '靠牆練習；肩膀不穩或高血壓時避免');
P('karandavasana', 'Karandavasana', '野鴨式', 'Duck', 'arm',
  { t1: -30, t2: -20, hd: -50, a1: 0, a2: -90, ah: -90, l1: -70, l2: 60, lf: 60, seat: false },
  'erec gmax rot', 'rect psoas delt tri serr trap', 'add',
  '從前臂倒立放下蓮花到手臂上再回去|極度強化核心和肩膀|中級序列中最考驗控制力的體式',
  '先熟練前臂倒立和蓮花坐');
P('mayurasana', 'Mayurasana', '孔雀式', 'Peacock', 'arm',
  { t1: 92, t2: 94, hd: 96, a1: -38, a2: 0, ah: -90, l1: -88, l2: -88, lf: -88, seat: false },
  'fore', 'rect erec gmax tri pec ham', 'delt serr',
  '手肘壓在腹部；傳統上認為能強化消化之火（尚未經充分研究證實）|強化手臂、手腕和整條背側|鍛鍊全身水平平衡',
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
  { v: 'b', tv: 'b', face: 'b', ao: 12, bo: -12, a1: 178, ag: [0, -42], ae: 1, bg: [0, -42], be: -1, l1: 78, l2: -100, lf: -80, m1: -78, m2: 100, mf: 80, lo: 6, mo: -6 },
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
P('table', 'Bharmanasana', '四足跪姿', 'Tabletop', 'core',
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
P('uttana-shishosana', 'Uttana Shishosana', '延展小狗式', 'Extended Puppy', 'rest',
  { t1: 50, t2: 66, hd: 60, a1: 98, a2: 98, ah: 98, l1: 0, l2: -90, lf: -90 },
  'lat pec delt erec', '', 'quad',
  '深度伸展肩膀和背闊肌|打開胸椎，為後彎和倒立做準備|可作為收尾的放鬆姿勢',
  '肩膀不適時雙手分開一點；可在胸口下墊枕頭');
P('ashta-chandrasana', 'Ashta Chandrasana', '高弓步', 'High Lunge', 'stand',
  { t1: 176, t2: 180, hd: 186, a1: 176, a2: 178, l1: 86, l2: 2, lf: 92, m1: -65, m2: -65, mf: 20 },
  'psoas quad calf', 'quad gmax delt', 'add obl gmed',
  '伸展後腿的髂腰肌，平衡久坐|強化前腿和臀部|訓練平衡，延伸整個身體前側',
  '前膝在腳踝正上方；後腳跟往後推，不要往內倒');
P('parivrtta-ashta-chandrasana', 'Parivrtta Ashta Chandrasana', '高弓步扭轉', 'Revolved High Lunge', 'twist',
  { t1: 138, t2: 142, hd: 150, a1: 60, a2: 150, ah: 160, b1: 70, b2: 150, bh: 160, l1: 86, l2: 2, lf: 92, m1: -65, m2: -65, mf: 20 },
  'obl erec psoas', 'quad gmax obl', 'add gmed',
  '扭轉脊椎|強化腿部，同時考驗平衡|伸展後腿髂腰肌和背部',
  '從胸椎開始轉，不要只轉脖子；下背不適時後膝著地');
P('anjaneyasana', 'Anjaneyasana', '低弓步後彎', 'Low Lunge Backbend', 'back',
  { t1: 192, t2: 214, hd: 236, a1: 200, a2: 206, l1: 92, l2: 0, lf: 90, m1: -20, m2: -94, mf: -94 },
  'psoas quad rect pec', 'erec gmax', 'add obl',
  '深度伸展髂腰肌和大腿前側|溫和的後彎，打開胸口和肩膀|為輪式、舞王等後彎做準備',
  '後膝墊毯子；不要把重量壓在下背，延長再後彎');
P('viparita-virabhadrasana', 'Viparita Virabhadrasana', '反轉戰士', 'Reverse Warrior', 'stand',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, lo: -6, mo: 6, t1: 196, t2: 212, hd: 210, a1: 205, a2: 212, b1: -24, b2: -14, l1: 88, l2: 0, lf: 90, m1: -63, m2: -63, mf: 20 },
  'obl lat psoas', 'quad gmax delt', 'add gmed',
  '伸展身體側邊和背闊肌|保持前腿彎曲，持續強化大腿|和戰士二式交替，形成流動',
  '後手輕放在後腿，不要壓；前膝保持彎曲');
P('baddha-virabhadrasana', 'Baddha Virabhadrasana', '謙卑勇士', 'Humble Warrior', 'stand',
  { t1: 82, t2: 60, hd: 44, a1: 176, a2: 176, ah: 176, l1: 88, l2: 2, lf: 92, m1: -65, m2: -65, mf: 45 },
  'pec delt ham psoas', 'quad', 'gmax add obl',
  '打開肩膀和胸口|伸展後腿和髖部|低頭前彎，讓心安靜下來',
  '肩膀緊時可以抓毛巾；高血壓者不要停留太久');
P('utkata-konasana', 'Utkata Konasana', '女神式', 'Goddess', 'stand',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, lo: -6, mo: 6, hd: 180, a1: 90, a2: 180, ah: 180, b1: -90, b2: 180, bh: 180, l1: 70, l2: 6, lf: 90, m1: -70, m2: -6, mf: -90 },
  'add', 'quad gmax gmed', 'erec delt trap',
  '強化大腿和臀部|打開髖部和大腿內側|手臂仙人掌，同時鍛鍊肩膀',
  '膝蓋朝向腳尖方向；尾骨往下，不要翹臀');
P('malasana', 'Malasana', '花環式', 'Garland', 'hip',
  { t1: 164, t2: 170, hd: 176, a1: 66, a2: 150, ah: 160, l1: 100, l2: -16, lf: 90, seat: false },
  'add calf erec gmax', 'tib', 'rect',
  '打開髖部和骨盆底|伸展小腿和下背|和久坐相反的深蹲姿勢',
  '腳跟碰不到地時墊毯子；膝蓋不適時坐在磚上');
P('virabhadrasana-c', 'Virabhadrasana C', '戰士三式', 'Warrior III', 'bal',
  { t1: 90, t2: 90, hd: 96, a1: 92, a2: 92, ah: 92, l1: 0, l2: 0, lf: 90, m1: -90, m2: -90, mf: -4, seat: false },
  'ham', 'gmax erec ham quad delt', 'gmed calf rect',
  '強化站立腿、臀部和整條背|訓練單腳平衡|讓身體成為一直線，建立核心控制',
  '骨盆保持水平；平衡不穩時手扶牆或磚');
P('ardha-chandrasana', 'Ardha Chandrasana', '半月式', 'Half Moon', 'bal',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, lo: -6, mo: 6, t1: 80, t2: 84, hd: 96, a1: 2, a2: 2, ah: 0, b1: 180, b2: 180, bh: 180, l1: -2, l2: -2, lf: 90, m1: -92, m2: -92, mf: -90, seat: false },
  'add ham', 'gmed gmax quad obl', 'delt erec calf',
  '強化站立腿的臀中肌和大腿|打開髖部和胸口|訓練平衡和身體的空間感',
  '手碰不到地時用磚；膝蓋不要鎖死');
P('garudasana', 'Garudasana', '老鷹式', 'Eagle', 'bal',
  { v: 'f', tv: 'f', face: 'f', hd: 180, ao: -12, bo: 12, a1: -118, a2: 172, ah: 180, b1: 118, b2: -172, bh: 180, lo: -5, mo: 5, l1: -6, l2: 6, lf: 20, m1: 28, m2: -14, mf: -60, seat: false },
  'trap delt rot gmed', 'quad add', 'calf tib rect',
  '伸展上背和肩胛之間|強化腳踝和大腿|收攏四肢，訓練單腳平衡',
  '腳纏不住時，上方的腳尖點地即可；膝蓋不適時避免');
P('natarajasana', 'Natarajasana', '舞王式', "Dancer's Pose", 'bal',
  { t1: 118, t2: 126, hd: 140, a1: 140, a2: 144, bg: 'mf', be: -1, l1: 0, l2: 0, lf: 90, m1: -128, m2: 150, mf: 190, seat: false },
  'psoas quad pec rect delt', 'gmax erec ham', 'gmed calf obl',
  '深度伸展大腿前側、髂腰肌和胸口|強化站立腿和背部|訓練平衡中的後彎',
  '腳往後踢手，而不是用手拉腳；下背不適時減少幅度');
P('vrksasana', 'Vrksasana', '樹式', 'Tree', 'bal',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, lo: -6, mo: 6, hd: 180, a1: 172, a2: 188, ah: 180, b1: 188, b2: 172, bh: 180, l1: -2, l2: 0, lf: 40, m1: -60, m2: 62, mf: 12, seat: false },
  'add rot', 'gmed calf', 'tib quad rect',
  '強化腳踝和站立腿|打開彎曲腿的髖部|雙手上舉後可左右側彎，伸展身體側邊',
  '腳掌放在小腿或大腿內側，避開膝蓋');
P('vasisthasana', 'Vasisthasana', '側板式', 'Side Plank', 'arm',
  { v: 'f', tv: 'f', face: 'f', t1: 106, t2: 106, hd: 104, ao: -11, bo: 11, a1: 2, a2: 2, ah: 90, b1: 180, b2: 180, bh: 180, lo: -5, mo: 5, l1: -74, l2: -74, lf: 16, m1: -74, m2: -74, mf: 16, seat: false },
  '', 'obl gmed delt tri serr', 'rect fore add',
  '強化側腹和臀中肌|鍛鍊手臂、肩膀和手腕|訓練身體成一直線的整體力量',
  '手腕不適時改前臂著地；下方膝蓋可著地減輕重量');
P('vasisthasana-b', 'Vasisthasana B', '抓腳側板', 'Side Plank with Big-Toe Hold', 'arm',
  { v: 'f', tv: 'f', face: 'f', t1: 108, t2: 108, hd: 106, ao: -11, bo: 11, a1: 2, a2: 2, ah: 90, bg: 'mf', lo: -5, mo: 5, l1: -72, l2: -72, lf: 16, m1: 168, m2: 168, mf: 200, seat: false },
  'ham add', 'obl gmed delt tri', 'rect fore',
  '在側板中伸展大腿後側和內側|強化側腹和肩膀|考驗平衡和柔軟度的結合',
  '抓不到腳趾時屈膝或用毛巾；肩膀疼痛時避免');
P('dolphin', 'Ardha Pincha Mayurasana', '海豚式', 'Dolphin', 'arm',
  { t1: 53, t2: 40, hd: 30, a1: 12, a2: 92, ah: 92, l1: -47, l2: -47, lf: 65 },
  'ham calf lat delt', 'serr delt trap', 'rect fore',
  '強化肩膀和上背|伸展大腿後側和小腿|前臂倒立和頭倒立的基礎準備',
  '手肘與肩同寬，不要往外開；大腿後側緊時屈膝');
P('parsva-bakasana', 'Parsva Bakasana', '側烏鴉', 'Side Crow', 'arm',
  { v: 'f', cv: 'f', face: 'f', t1: -80, t2: -72, hd: -100, ao: -11, bo: 11, a1: -6, a2: 6, ah: 90, b1: 6, b2: -6, bh: -90, l1: 115, l2: 20, lf: 110, m1: 105, m2: 10, mf: 100, seat: false },
  'erec', 'obl tri serr fore rect delt', 'add pec',
  '強化手臂、手腕和側腹|結合扭轉和手臂平衡|培養勇氣和身體控制',
  '先練扭轉椅子式；在臉前放枕頭');
P('eka-pada-rajakapotasana', 'Eka Pada Rajakapotasana', '鴿式', 'Pigeon', 'hip',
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
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, lo: -6, mo: 6, t1: 136, t2: 116, hd: 116, ag: 'lf', bg: 'lf', l1: 90, l2: 90, lf: 180, m1: -90, m2: 90, mf: 90 },
  'lat obl ham add', 'obl', 'erec',
  '伸展身體側邊、背闊肌和肋間|伸展大腿後側和內側|打開胸腔，幫助呼吸更深',
  '保持胸口朝上，不要往前塌；坐骨不平時墊毯子');
P('ananda-balasana', 'Ananda Balasana', '快樂嬰兒', 'Happy Baby', 'hip',
  { t1: 270, t2: 270, hd: 270, ag: 'lf', bg: 'mf', l1: -132, l2: 178, lf: 88, m1: -126, m2: 178, mf: 88 },
  'add gmax ham erec', '', '',
  '溫和打開髖部和大腿內側|放鬆下背和骶骨|安靜的仰臥姿勢，適合收尾',
  '頭和肩膀留在地上；懷孕後期避免');
P('setu-bandha-sarvangasana', 'Setu Bandha Sarvangasana', '仰臥橋式', 'Bridge', 'back',
  { t1: -50, t2: -76, hd: -90, a1: 92, a2: 92, ah: 92, l1: 96, l2: 0, lf: 90 },
  'psoas quad rect pec', 'gmax ham erec', 'add',
  '強化臀部、大腿後側和背部|打開胸口和髖屈肌|輪式的準備，也可作為溫和收尾',
  '膝蓋與腳同寬不外開；頸部不適時不要轉頭');
P('sukhasana', 'Sukhasana', '簡易坐', 'Easy Seat', 'seat',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, ag: 'lk', bg: 'mk', lo: -6, mo: 6, l1: 80, l2: -84, lf: -70, m1: -80, m2: 84, mf: 70 },
  'rot add', '', 'erec',
  '舒適坐姿，適合呼吸法和冥想|讓脊椎自然延伸|在大休息前整合練習',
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
  '放鬆下背和骶骨|收操時讓身體回到中立、安靜下來',
  '頸部放鬆；頭找膝蓋時用腹部捲起，不要拉扯脖子');
/* ---------- 結束體式 ---------- */
P('urdhva-dhanurasana', 'Urdhva Dhanurasana', '上弓式', 'Wheel', 'back',
  { t1: 250, t2: 320, hd: 0, a1: 0, a2: 0, ah: 90, l1: 45, l2: -15, lf: 90 },
  'rect psoas pec quad lat delt', 'erec gmax ham tri trap', 'add serr',
  '全面打開身體前側和肩膀|強化手臂、背部、臀部和腿',
  '腕、肩或下背有傷時避免；雙腳不要外八', 10);
P('salamba-sarvangasana', 'Salamba Sarvangasana', '肩立式', 'Supported Shoulderstand', 'inv',
  { t1: 2, t2: 0, hd: -92, a1: 92, a2: 178, ah: 180, l1: 180, l2: 180, lf: 200 },
  'neck trap erec', 'rect gmax quad tri', 'delt add',
  '傳統上稱為「倒立之母」；雙腿高於心臟',
  '頸部受傷、高血壓、生理期避免；肩下可墊毯子', 10);
P('halasana', 'Halasana', '犁式', 'Plow', 'inv',
  { t1: -14, t2: -8, hd: -92, a1: 88, a2: 88, ah: 90, l1: -58, l2: -58, lf: -30 },
  'ham erec neck trap calf', 'rect psoas quad', 'tri delt',
  '伸展整條脊椎和頸後|伸展大腿後側',
  '頸部受傷時避免；腳碰不到地時用磚支撐', 10);
P('karnapidasana', 'Karnapidasana', '膝碰耳犁式', 'Ear-Pressure', 'inv',
  { t1: -40, t2: -30, hd: -95, a1: 88, a2: 88, ah: 90, l1: -20, l2: -90, lf: -90 },
  'erec neck trap gmax', 'rect', 'delt',
  '最大程度彎曲脊椎|膝蓋靠近耳朵；傳統上視為收攝感官的練習|放鬆背部',
  '頸部受傷時避免', 10);
P('urdhva-padmasana', 'Urdhva Padmasana', '肩立蓮花式', 'Upward Lotus', 'inv',
  { t1: 5, t2: 0, hd: -92, a1: 195, a2: 195, l1: 210, l2: 80, lf: 80 },
  'rot add neck trap', 'rect tri delt', 'erec',
  '在倒轉中開展髖部|強化手臂和核心平衡',
  '沒有穩定的蓮花坐時不要做', 10);
P('pindasana', 'Pindasana', '肩立胎兒式', 'Embryo in Shoulderstand', 'inv',
  { t1: -20, t2: -10, hd: -92, a1: -70, a2: 20, l1: -40, l2: 60, lf: 60 },
  'erec neck trap rot', 'rect', 'add',
  '把蓮花帶向胸口，深度彎曲脊椎|傳統上視為收攝感官的練習',
  '頸部受傷時避免', 10);
P('matsyasana', 'Matsyasana', '魚式', 'Fish', 'back',
  { t1: 255, t2: 245, hd: -15, a1: 70, a2: 80, ah: 90, l1: 90, l2: -90, lf: -80 },
  'rect psoas pec neck quad', 'erec trap tri', 'rot',
  '中和肩立式對頸部的彎曲|打開胸口和喉嚨|打開胸口',
  '頭頂只放少量重量；頸部受傷時避免', 10);
P('uttana-padasana', 'Uttana Padasana', '伸展腿式', 'Extended Leg', 'core',
  { t1: 255, t2: 245, hd: -15, a1: 135, a2: 135, l1: 135, l2: 135, lf: 150 },
  'rect pec neck', 'psoas rect quad erec delt', 'add',
  '強化腹部和髖屈肌|維持胸口上提，強化背部|結束倒轉序列',
  '頸部不適時改為魚式', 10);
P('sirsasana', 'Sirsasana', '頭倒立', 'Headstand', 'inv',
  { t1: 0, t2: 0, hd: 0, a1: -28, a2: 88, ah: 88, l1: 180, l2: 180, lf: 190, seat: false },
  '', 'delt trap tri serr rect', 'erec quad add neck',
  '傳統上稱為「體式之王」|強化肩膀、手臂和核心|培養平衡和冷靜',
  '頸部受傷、高血壓、青光眼避免；重量主要放在前臂', 10);
P('sirsasana-b', 'Ardha Sirsasana', '半頭倒立', 'Half Headstand', 'inv',
  { t1: 0, t2: 0, hd: 0, a1: -28, a2: 88, ah: 88, l1: -90, l2: -90, lf: -100, seat: false },
  'ham erec', 'psoas rect delt trap', 'neck',
  '強化核心和髖屈肌|伸展大腿後側|訓練控制和耐力',
  '同頭倒立', 10);
P('balasana', 'Balasana', '嬰兒式', "Child's Pose", 'rest',
  { t1: 78, t2: 98, hd: 60, a1: -80, a2: -85, ah: -90, l1: 70, l2: -92, lf: -92, seat: false },
  'erec gmax quad tib lat', '', '',
  '倒立之後休息、讓呼吸回穩|溫和伸展背部和腳踝|休息和恢復',
  '膝蓋不適時在膝後墊毯子', 10);
P('baddha-padmasana', 'Baddha Padmasana', '束縛蓮花式', 'Bound Lotus', 'hip',
  { v: 'b', tv: 'b', face: 'b', ao: 12, bo: -12, ag: [16, 0], bg: [-16, 0], ae: -1, be: 1, lo: 6, mo: -6, l1: -70, l2: 114, lf: 96, m1: 70, m2: -114, mf: -96 },
  'rot add pec delt quad', 'erec trap', 'rect',
  '背後抓腳趾，深度打開肩膀|蓮花坐開展髖部',
  '沒有穩定的蓮花坐時不要做', 10);
P('yoga-mudra', 'Yoga Mudra', '瑜伽身印', 'Sealed Yoga Pose', 'fold',
  { t1: 130, t2: 112, hd: 80, ag: [-4, -10], ah: 120, l1: 82, l2: -100, lf: -90 },
  'erec rot pec delt', 'rect', 'add',
  '在束縛蓮花中前彎，額頭碰地|傳統上認為能刺激消化（尚未經充分研究證實）|傳統上用來向內收攝、準備靜坐',
  '同束縛蓮花式', 10);
P('padmasana', 'Padmasana', '蓮花坐', 'Lotus', 'hip',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, ag: 'lk', bg: 'mk', lo: -6, mo: 6, l1: 70, l2: -114, lf: -96, m1: -70, m2: 114, mf: 96 },
  'rot add quad tib', 'erec', 'rect',
  '傳統的冥想坐姿|開展髖部，強化脊椎延長|適合練習呼吸法',
  '膝蓋有任何刺痛就改成半蓮花或簡單盤腿', 10);
P('utpluthih', 'Utpluthih', '提升式', 'Scale', 'arm',
  { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, hd: 180, lo: -6, mo: 6, l1: 92, l2: -114, lf: -96, m1: -92, m2: 114, mf: 96, a1: 8, a2: 4, ah: 0, b1: -8, b2: -4, bh: 0, seat: false },
  'rot', 'tri rect psoas serr delt', 'fore',
  '強化手臂和核心|呼吸強而有力，產生最後的熱能|結束序列前的收束',
  '手腕受傷時避免；撐不起時可在手下墊磚', 10);
P('savasana', 'Savasana', '大休息', 'Corpse', 'rest',
  { t1: 270, t2: 270, hd: 270, a1: 95, a2: 95, ah: 95, l1: 85, l2: 85, lf: 160 },
  '', '', '',
  '傳統上認為讓身體吸收練習的效果|全身放鬆休息，讓練習告一段落',
  '下背不適時在膝蓋下墊捲起的毯子', 10);

/* ---------- 解剖資料待補充的體式（v1.3：補上阿斯坦加序列需要、但資料庫還沒有的體式） ----------
   只收錄名稱與基本動作說明；沒有查證過的肌肉作用不自行填上。ang.pending：只畫姿勢（全部中性色），肌肉作用顯示「待補充」；
   ang 為 null 時顯示簡單圖示。 */
P('supta-virasana', 'Supta Virasana', '英雄臥姿', 'Reclining Hero', 'back',
  { pending: true, t1: -96, t2: -86, hd: -92, a1: -88, a2: -96, ah: -96, l1: 86, l2: -100, lf: -70 }, '', '', '',
  '從英雄坐（臀部坐在兩腳之間）往後躺下的仰臥姿勢|肌肉作用待補充（圖只表示姿勢，不標示肌肉作用）',
  '膝蓋或腳踝不舒服時不要勉強；可以在背後墊抱枕或瑜伽磚，或只做英雄坐', 10);
const POSE_PENDING = new Set(POSES.filter(p => !p.ang || p.ang.pending).map(p => p.id));

/* ===== 序列中的變化式 =====
   VFIG[id][變化名稱]：這個變化有自己的圖（ang）與肌肉作用（只用原體式已有的作用，拿掉不適用的，不另外新增）。
   沒有列在這裡的變化沿用體式本身的圖，畫面標示「代表圖」；SAME_FIG_V 是只描述停留方式、動作本身不變的備註，不標示。
   REP_FIG：一整組動作只用一張圖表示的項目（拜日式、串連）。 */
const VFIG = {
  'eka-pada-rajakapotasana': {
    '趴姿': { ang: { t1: 100, t2: 94, hd: 92, a1: 96, a2: 96, ah: 96, l1: 90, l2: -100, lf: -100, m1: -83, m2: -83, mf: -83 }, roles: mkRoles('rot gmax psoas', '', '') },
  },
  gomukhasana: {
    '基本版': { ang: { v: 'f', tv: 'f', face: 'f', ao: -12, bo: 12, lo: -6, mo: 6, ag: 'mk', bg: 'mk', ae: -1, be: 1, l1: -28, l2: 84, lf: 110, m1: 28, m2: -84, mf: -110 }, roles: mkRoles('rot gmed', '', 'erec') },
  },
  'yoga-mudra': {
    '預備：束縛蓮花抓腳': { from: 'baddha-padmasana' },
  },
};
VFIG.gomukhasana.A = VFIG.gomukhasana['基本版'];
VFIG.gomukhasana.B = VFIG.gomukhasana['加入牛面手'] = { from: 'gomukhasana' };   /* 體式本身的圖就是牛面手 */
for (const id in VFIG) for (const v in VFIG[id]) { const f = VFIG[id][v]; if (f.from) { f.ang = POSE[f.from].ang; f.roles = POSE[f.from].roles; } }
const SAME_FIG_V = new Set(['回到正弓式', '復原', '收尾', '下犬停留 5 息', '向上支撐']);
const REP_FIG = new Set(['surya-a', 'surya-b', 'vinyasa']);
/* 這個步驟的圖是否為代表圖（沿用體式本身的圖，不是這個變化專屬的圖） */
function isRepFig(id, v) {
  if (REP_FIG.has(id)) return true;
  if (!v || SAME_FIG_V.has(v)) return false;
  return !(VFIG[id] && VFIG[id][v]);
}

/* ===== 參考資料（2026-12-03 查證） =====
   只列實際讀過或確認過內容的來源；use 說明「這個來源支持網站上的哪一點」，不代表整個網站的內容都出自這些來源。
   肌肉作用、梵文名稱、阿斯坦加序列、唱誦翻譯尚未逐條和教材或原典核對，網站上會標示「尚未核對」。 */
const REFS = Object.assign(Object.create(null), {
  nccih: { t: 'NCCIH（美國國家輔助與整合健康中心）：Yoga: Effectiveness and Safety', u: 'https://www.nccih.nih.gov/health/yoga-effectiveness-and-safety',
    use: '安全建議：初學者避免頭倒立、肩立、蓮花坐和用力的呼吸法；懷孕、青光眼、嚴重高血壓、舊傷或平衡問題可能需要調整或避免部分體式。也說明瑜伽研究的證據多半有限，而且研究中的瑜伽形式差異很大。' },
  cramer2015: { t: 'Cramer H, et al. The Safety of Yoga: A Systematic Review and Meta-Analysis of Randomized Controlled Trials. American Journal of Epidemiology, 2015.', u: 'https://pubmed.ncbi.nlm.nih.gov/26116216/',
    use: '94 個隨機對照試驗的統合分析：瑜伽的不良事件和一般照護或運動相近；作者也指出試驗對安全資料的報告不足。' },
  jasien2015: { t: 'Jasien JV, et al. Intraocular Pressure Rise in Subjects with and without Glaucoma during Four Common Yoga Positions. PLoS One, 2015.', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4689525/',
    use: '下犬式等頭低的姿勢會讓眼壓在 1 分鐘內上升、2 分鐘內恢復；樣本小（青光眼與一般受試者各 10 人），是否造成青光眼惡化仍未知。' },
  zaccaro2018: { t: 'Zaccaro A, et al. How Breath-Control Can Change Your Life: A Systematic Review on Psycho-Physiological Correlates of Slow Breathing. Frontiers in Human Neuroscience, 2018.', u: 'https://pubmed.ncbi.nlm.nih.gov/30245619/',
    use: '慢呼吸（每分鐘少於 10 次）與心率變異度增加、放鬆感、焦慮感降低有關；只納入 15 篇研究，作用機制仍有爭議。' },
  /* v1.3 呼吸法（2026-12-03 透過 NCBI 官方 API 讀取摘要查證；未讀全文） */
  russo2017: { t: "Russo MA, Santarelli DM, O'Rourke D. The physiological effects of slow breathing in the healthy human. Breathe, 2017;13(4):298-309.", u: 'https://pubmed.ncbi.nlm.nih.gov/29209423/',
    use: '研究回顧：慢呼吸對呼吸肌、換氣效率、壓力反射、心率變異度與自律神經平衡的生理影響；作者指出仍非常需要更多研究。（依摘要）' },
  lehrer2020: { t: 'Lehrer P, et al. Heart Rate Variability Biofeedback Improves Emotional and Physical Health and Performance: A Systematic Review and Meta Analysis. Applied Psychophysiology and Biofeedback, 2020;45(3):109-129.', u: 'https://pubmed.ncbi.nlm.nih.gov/32385728/',
    use: '58 個隨機對照試驗的統合分析：心率變異度生物回饋有小到中等的效果；每種用途的研究數量不多。（依摘要）' },
  balban2023: { t: 'Balban MY, et al. Brief structured respiration practices enhance mood and reduce physiological arousal. Cell Reports Medicine, 2023;4(1):100895.', u: 'https://pubmed.ncbi.nlm.nih.gov/36630953/',
    use: '遠距隨機對照試驗，每天 5 分鐘、1 個月：比較循環嘆氣（延長吐氣）、方塊呼吸、過度換氣加閉氣與正念冥想；循環嘆氣在情緒改善與呼吸頻率下降上優於正念冥想。（依摘要）' },
  ma2017: { t: 'Ma X, et al. The Effect of Diaphragmatic Breathing on Attention, Negative Affect and Stress in Healthy Adults. Frontiers in Psychology, 2017;8:874.', u: 'https://pubmed.ncbi.nlm.nih.gov/28626434/',
    use: '40 位健康成人隨機分組，8 週 20 次腹式呼吸訓練（搭配回饋裝置）：專注、負面情緒與皮質醇改善；樣本小。（依摘要）' },
  kuppusamy2017: { t: 'Kuppusamy M, et al. Effects of Bhramari Pranayama on health – A systematic review. Journal of Traditional and Complementary Medicine, 2018;8(1):11-16.', u: 'https://pubmed.ncbi.nlm.nih.gov/29321984/',
    use: '只有 6 篇研究、方法品質非常低、沒有隨機對照試驗；需要更大型、設計良好的試驗。（依摘要）' },
  rohini2021: { t: 'Rohini P, et al. Immediate effects of the practise of Sheethali pranayama on heart rate and blood pressure parameters in healthy volunteers. Journal of Complementary and Integrative Medicine, 2021 (2022;19(2):415-418).', u: 'https://pubmed.ncbi.nlm.nih.gov/33962510/',
    use: '60 位健康成人隨機分組，練習 5 分鐘後心率與血壓立即下降；單一小型研究、只觀察立即效果。（依摘要）' },
  almahayni2024: { t: 'Almahayni O, Hammond L. Does the Wim Hof Method have a beneficial impact on physiological and psychological outcomes in healthy and non-healthy participants? A systematic review. PLoS One, 2024;19(3):e0286933.', u: 'https://pubmed.ncbi.nlm.nih.gov/38478473/',
    use: '9 篇論文的系統性回顧：可能降低發炎反應（證據初步），運動表現的結果不一致。（依摘要）' },
  boyd2015: { t: 'Boyd C, et al.; CDC. Fatal and nonfatal drowning outcomes related to dangerous underwater breath-holding behaviors – New York State, 1988–2011. MMWR, 2015;64(19):518-521.', u: 'https://pubmed.ncbi.nlm.nih.gov/25996093/',
    use: '刻意過度換氣後在水中閉氣，造成失去意識與溺水的案例回顧。（依摘要）' },
});
const CONTENT_NOTES = {
  anatomy: '解剖圖是程式繪製的簡化教學示意圖，不是醫學解剖模型。標示的伸展、收縮、穩定肌群是依一般動作分析整理的教學簡化，尚未逐條和解剖學教材核對；實際用到的肌肉會因個人體態、柔軟度和施力方式而不同。',
  benefits: '「益處」主要描述動作本身（伸展或用力的部位）。寫「傳統上」的是瑜伽傳統的說法，不是研究結論。瑜伽的健康研究多半針對整體練習，不能直接套用到單一體式。',
  caution: '注意事項是一般的安全建議，不是醫療評估。有傷病、懷孕或其他健康狀況時，請先諮詢醫療專業人員或合格的瑜伽老師。',
  ashtanga: '「1 級完整序列」依阿斯坦加傳統整理，尚未以原書（例如 K. Pattabhi Jois《Yoga Mala》）逐一核對；不同傳承略有差異。MPS（1 級簡易）與 MIS（2 級簡易）是依師資培訓教材整理的簡易序列，不是傳統完整序列；教材沒有指定的呼吸數會標示「未指定」。',
  breath: '呼吸法的做法依瑜伽傳統教學與師資培訓教材重新撰寫（不照抄教材），尚未逐條和原典核對。「傳統說法」「練習感受」與「科學研究」分開列出；呼吸比例與時間是教學上的建議，不是唯一正確的方式。一般慢呼吸的研究不當成特定比例呼吸法的功效證據；參考資料只讀了摘要的會註明「依摘要」。',
  chant: '梵文原文依傳統唸誦整理，中文是意譯，尚未和原典逐字核對。',
  builder: '編排提示是依一般教學原則提供的建議，不是安全評估。',
};

/* 參考資料對應的內容（頁尾列出時標明「適用於」）。pose: 體式 id；breath: 呼吸法 id；topic: 其他知識內容 */
const REF_APPLIES = Object.assign(Object.create(null), {
  nccih: { topic: ['全站的一般安全建議'], pose: ['sirsasana', 'salamba-sarvangasana', 'padmasana'] },
  cramer2015: { topic: ['瑜伽整體的安全性（不是針對單一體式）'] },
  jasien2015: { pose: ['adho-mukha'], topic: ['下犬式注意事項中的青光眼與眼壓'] },
  zaccaro2018: { topic: ['慢呼吸與放鬆感'] },
  boyd2015: { topic: ['閉氣與過度換氣的安全提醒'] },
  /* 呼吸法的「適用於」由 PRANAYAMA 每一項的 sci.refs 自動產生（見 app.js refItem），不在這裡重複寫 */
});

/* 搜尋別名：常見的中文簡稱、其他譯名、英文俗稱（只用來搜尋，不顯示、不改變體式 id） */
const ALIASES = Object.assign(Object.create(null), {
  table: '四足跪姿（繞圈） 繞圈 四足繞圈 桌式 tabletop', 'adho-mukha': '下犬 downward dog down dog', 'urdhva-mukha': '上犬 upward dog up dog', 'urdhva-dhanurasana': '輪式 上弓 wheel',
  bakasana: '烏鴉 烏鴉式 crow', 'parsva-bakasana': '側烏鴉式 side crow', 'virabhadrasana-a': '英雄一 英雄一式 戰士1 warrior 1',
  'virabhadrasana-b': '英雄二 英雄二式 戰士2 warrior 2', 'virabhadrasana-c': '戰士三 英雄三 英雄三式 warrior 3', 'viparita-virabhadrasana': '反轉英雄',
  utkatasana: '幻椅式 幻椅 椅子', 'eka-pada-rajakapotasana': '鴿子式 單腿鴿王 趴姿鴿式 趴鴿', kapotasana: '鴿王 跪姿鴿王', phalakasana: '平板 高棒式 高平板 plank',
  balasana: '嬰兒 child', savasana: '攤屍 大休息式 corpse', sukhasana: '盤腿 呼吸坐姿 冥想坐姿', padmasana: '全蓮花', 'salamba-sarvangasana': '肩倒立',
  sirsasana: '頭立', 'pincha-mayurasana': '手肘倒立 孔雀起舞 孔雀開屏式 孔雀開屏', vrksasana: '樹 可側彎', malasana: '深蹲 花環', 'utthan-pristhasana': '蜥蜴',
  'ardha-hanumanasana': '半劈腿', krounchasana: '白鷺鷥式 白鷺鷥 蒼鷺', 'supta-virasana': '仰臥英雄 臥英雄 英雄臥 reclining hero', utpluthih: '向上支撐 提起式', 'setu-bandha-sarvangasana': '橋式', 'uttana-shishosana': '小狗式 大貓式 大貓', navasana: '船', 'ananda-balasana': '快樂嬰兒式',
  'utthita-trikonasana': '三角', 'utthita-hasta-padangusthasana': '單腳站立 單腿站立 手抓大腳趾單腳站立', dolphin: '海豚', gomukhasana: '牛面', marjaryasana: '貓牛式', bitilasana: '貓牛式', chaturanga: '四柱',
  vinyasa: '跳回 跳過',
  'janu-sirsasana-b': '坐腳跟',
  'janu-sirsasana-c': '腳趾著地',
  'marichyasana-c': '馬里奇扭轉',
  'marichyasana-d': '蓮花扭轉',
  'setu-bandhasana': '頭頂橋式 頭頂支撐',
  'sirsasana-b': '腿平舉',
});

/* 體式庫預設顯示的常用體式（其餘按「顯示更多體式」或搜尋） */
const LIB_COMMON = ['adho-mukha', 'utkatasana', 'virabhadrasana-b', 'utthita-trikonasana', 'balasana', 'phalakasana', 'vrksasana', 'savasana'];

/* 推薦的巔峰體式（需要較多準備、力量、柔軟度或平衡）。仍可搜尋所有內建體式 */
const PEAK_GROUPS = [
  { t: '後彎', ids: ['urdhva-dhanurasana', 'kapotasana', 'ustrasana', 'dhanurasana'] },
  { t: '手平衡', ids: ['bakasana', 'parsva-bakasana', 'tittibhasana', 'bhujapidasana'] },
  { t: '倒立', ids: ['sirsasana', 'pincha-mayurasana', 'salamba-sarvangasana', 'mukta-hasta-sirsasana'] },
  { t: '站姿平衡', ids: ['natarajasana', 'ardha-chandrasana', 'virabhadrasana-c', 'utthita-hasta-padangusthasana'] },
  { t: '深度開髖', ids: ['eka-pada-rajakapotasana', 'eka-pada-sirsasana', 'kurmasana', 'ardha-hanumanasana'] },
  { t: '核心與力量', ids: ['navasana', 'utpluthih', 'mayurasana', 'ubhaya-padangusthasana'] },
];

/* ===== Ashtanga fixed sequences =====
   Item: {id, br?, v? (variant), side? (true = right & left), sd? ('右'|'左'), reps?, cnt? (傳統計數名稱，網站不顯示), bt? ('吸'|'吐'), vc? (傳統 vinyasa 總數，網站不顯示),
          unset? (true = 教材沒有指定呼吸數：畫面標示「未指定」，時間用 br 估算), tbc? (變化的動作定義待確認)}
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
/* 傳統中級序列（參考用；v1.3 起 MIS 改用培訓教材的簡易序列，這份清單目前沒有在畫面上使用） */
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
/* MPS 站立（依培訓教材）：原第 14 個改成樹式、原第 15 個改成單腳站立 D，其餘不變 */
const STANDING_PRIMARY_MPS = [
  { id: 'vrksasana', side: true, br: 5 },
  { id: 'utthita-hasta-padangusthasana', side: true, v: 'D', br: 5, tbc: true },
  { id: 'utkatasana', vc: 13 },
  { id: 'virabhadrasana-a', side: true, vc: 16 },
  { id: 'virabhadrasana-b', side: true, vc: 16 },
];
/* v1.3：依培訓教材再移除半蓮花坐姿前彎（原第 22 個） */
const MPS_SKIP = ['ardha-baddha-padma-paschimottanasana', 'janu-sirsasana-c', 'marichyasana-b', 'marichyasana-d', 'bhujapidasana', 'kurmasana', 'supta-kurmasana', 'garbha-pindasana', 'kukkutasana', 'upavistha-konasana', 'supta-konasana', 'ubhaya-padangusthasana', 'urdhva-mukha-paschimottanasana'];
const SEATED_MPS = SEATED_PRIMARY.filter(it => !MPS_SKIP.includes(it.id)).map(it => it.id === 'setu-bandhasana' ? { id: 'setu-bandha-sarvangasana', v: '簡單版' } : it);
const FINISHING_MPS = [
  { id: 'urdhva-dhanurasana', reps: 3 },
  { id: 'paschimottanasana', v: '收尾' },
  { id: 'baddha-padmasana' },
  { id: 'yoga-mudra' },
  { id: 'padmasana' },
  { id: 'savasana' },
].map(it => Object.assign(it, { br: 10 }));

/* MIS 2 級簡易序列（v1.3，依師資培訓教材整理；不是傳統完整中級序列）。沒有指定呼吸數的動作標 unset */
const MIS_SECTIONS = [
  { title: '拜日式', items: [{ id: 'surya-a', reps: 3, v: '下犬停留 5 息' }, { id: 'surya-b', reps: 3, v: '下犬停留 5 息' }] },
  { title: '站姿', items: STANDING_FUND.concat([{ id: 'virabhadrasana-c', side: true, br: 5 }]) },
  { title: '套索與後彎', items: [
    { id: 'pasasana', side: true, unset: true },
    { id: 'krounchasana', side: true, unset: true },
    { id: 'shalabhasana', v: 'A', unset: true },
    { id: 'shalabhasana', v: 'B', unset: true },
    { id: 'supta-virasana', br: 10 },
    { id: 'dhanurasana', br: 5 },
    { id: 'parsva-dhanurasana', side: true, br: 5 },
    { id: 'dhanurasana', v: '回到正弓式', br: 5 },
    { id: 'ustrasana', br: 5 },
  ] },
  { title: '駱駝式之後', items: [
    { id: 'uttana-shishosana', br: 5 },
    { id: 'setu-bandha-sarvangasana', br: 5 },
    { id: 'urdhva-dhanurasana', reps: 3, br: 10 },
    { id: 'paschimottanasana', v: '復原', unset: true },
  ] },
  { title: '手平衡與倒立準備', items: [
    { id: 'bakasana', br: 5 },
    { id: 'balasana', br: 5 },
    { id: 'pincha-mayurasana', side: true, v: '預備，可進入完整前臂倒立', br: 5, tbc: true },
    { id: 'balasana', br: 5 },
    { id: 'phalakasana', v: '火箭高平板', br: 10, tbc: true },
  ] },
  { title: '髖部與坐姿扭轉', items: [
    { id: 'eka-pada-rajakapotasana', side: true, v: '趴姿', br: 10 },
    { id: 'ardha-matsyendrasana', side: true, br: 5 },
    { id: 'parighasana', side: true, v: '坐姿變化', br: 5, tbc: true },
    { id: 'gomukhasana', sd: '右', v: '基本版', br: 5 },
    { id: 'gomukhasana', sd: '右', v: '加入牛面手', br: 5 },
    { id: 'gomukhasana', sd: '左', v: '基本版', br: 5 },
    { id: 'gomukhasana', sd: '左', v: '加入牛面手', br: 5 },
  ] },
  { title: '倒立與結束', items: [
    { id: 'sirsasana', br: 10 },
    { id: 'balasana', br: 5 },
    { id: 'yoga-mudra', v: '預備：束縛蓮花抓腳', br: 5 },
    { id: 'padmasana', br: 10 },
    { id: 'utpluthih', v: '向上支撐', br: 10 },
    { id: 'savasana', unset: true },
  ] },
];

const SEQUENCES = {
  mps: {
    code: 'MPS', name: '阿斯坦加 1 級簡易序列', sk: 'Yoga Chikitsa・Primary Series（培訓簡易版）',
    blurb: '依師資培訓教材整理的 1 級簡易序列，不是傳統完整的初級序列。拜日式 A、B 各做 3 次，站立系列以樹式和單腳站立 D 取代手抓腳趾單腿站立與半蓮花站立前彎；坐姿省略半蓮花坐姿前彎、頭碰膝 C、馬里奇 B／D、壓臂式到公雞式、坐角式之後幾個較難的體式，橋式用仰臥的簡單版；輪式和坐姿前彎收尾後，接三個蓮花式和大休息。每個體式 5 次呼吸，結束體式 10 次呼吸。',
    sections: [
      { title: '拜日式', items: [{ id: 'surya-a', reps: 3 }, { id: 'surya-b', reps: 3 }] },
      { title: '站立體式', items: STANDING_FUND.concat(STANDING_PRIMARY_MPS) },
      { title: '坐姿（初級簡單版）', items: SEATED_MPS },
      { title: '結束體式', items: FINISHING_MPS },
    ],
  },
  mis: {
    code: 'MIS', name: '阿斯坦加 2 級簡易序列', sk: 'Nadi Shodhana・Intermediate Series（培訓簡易版）',
    blurb: '依師資培訓教材整理的 2 級簡易序列，不是傳統完整的中級序列。拜日式 A、B 各做 3 次（下犬停留 5 息），站姿基礎後加入戰士三式；接著是套索式、後彎系列（英雄臥姿、弓式、側弓式、駱駝式）、大貓式與仰臥橋式、輪式，再到手平衡與前臂倒立預備、髖部與坐姿扭轉、頭倒立與蓮花坐收尾。教材沒有指定呼吸數的動作標示「未指定」。通常要先穩定完成 1 級。',
    sections: MIS_SECTIONS,
  },
  l1: {
    code: 'Level 1', name: '阿斯坦加 1 級完整序列', sk: 'Primary Series・Full Vinyasa',
    blurb: '阿斯坦加 1 級的完整版：拜日式 A、B 各做 5 次，並把每個動作完整展開——拜日式拆成每一個動作並標出吸吐，左右兩側分開，坐姿體式之間加入半拜日串連。適合想完整練習或帶課的人。',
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
          const base = { id: it.id, br: it.br != null ? it.br : POSE[it.id].br, v: it.v, cnt: it.cnt, bt: it.bt, vc: it.vc, sec: sec.title, unset: !!it.unset };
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

/* ===== 呼吸法（v1.3） =====
   內容由網站重新撰寫：分開「練習方法」「傳統說法」「練習感受」「科學研究」「注意事項」。
   - 呼吸比例與時間是教學上的建議，不是唯一正確的方式。
   - 科學研究只寫已查證的來源（REFS，見 data.js），並說明研究規模與限制；一般慢呼吸的研究不當成特定比例的功效證據。
   - 舊 id 全部保留（加入序列時不存呼吸法 id，舊序列與備份不受影響）。
   欄位：id、zh、sk（梵文或英文）、grp 分類、lvl 程度（beg 初學／mid 中級／adv 進階・需老師指導）、
   ratio 呼吸比例 [[種類, 秒數]]（in 吸、hi 吸滿後停、ex 吐、ho 吐完後停；沒有固定比例就省略）、
   ratioNote、min 建議練習分鐘、when 建議時機、how 練習方法、vars 變化、trad 傳統說法、feel 練習感受、
   sci 科學研究 [{ t, refs }]、cau 注意事項（一直顯示）、add 是否可以加入序列（知識介紹的項目為 false）、info 補充說明 */
const BREATH_WHEN = { open: '開課', close: '收尾', any: '隨時' };
const BREATH_LVL = { beg: '初學', mid: '中級', adv: '進階・需老師指導' };
const BREATH_PART = { in: '吸', hi: '停（吸滿）', ex: '吐', ho: '停（吐完）' };
const BREATH_GROUPS = [
  { k: 'basic', t: '基礎呼吸與覺察', d: '其他呼吸法的基礎，適合初學者。' },
  { k: 'calm', t: '平靜與放鬆', d: '節奏放慢、吐氣較長的練習。' },
  { k: 'energy', t: '提振精神與暖身', d: '包含強力呼吸，強力呼吸屬於進階練習。' },
  { k: 'cool', t: '清涼與緩和', d: '從嘴巴吸入涼的空氣、鼻子吐氣。' },
  { k: 'retain', t: '分段呼吸與閉氣', d: '分段吸吐與閉氣（Kumbhaka）；閉氣與鎖印屬於進階練習。' },
  { k: 'modern', t: '現代呼吸練習（知識介紹）', d: '非傳統瑜伽的呼吸方法，只做知識介紹。' },
];
const KUMBHAKA_CAU = '懷孕、高血壓、心血管或呼吸疾病、青光眼、癲癇者，或最近動過手術，不要做停息或閉氣；改做不停息的版本。停息時喉嚨、臉和肩膀放鬆，不要用力憋。';
const FORCE_CAU = '懷孕、生理期、高血壓、心臟病、青光眼、癲癇、疝氣、最近動過手術或剛吃飽時不要做。初學者不建議自行練習。頭暈、手腳發麻就立刻停止，回到鼻子慢慢呼吸。';
const PRANAYAMA = [
  /* ---------- 1 基礎呼吸與覺察 ---------- */
  { id: 'diaphragm', zh: '腹式呼吸', sk: 'Diaphragmatic Breathing', grp: 'basic', lvl: 'beg', min: 3, when: 'any',
    ratioNote: '自然節奏，吐氣可以比吸氣稍長',
    how: ['仰躺屈膝，或舒服坐直；一手放在腹部，一手放在胸口。', '用鼻子吸氣，感覺腹部的手隨著吸氣往外推，胸口的手盡量不動。', '吐氣時讓腹部自然回收，不需要用力擠壓。', '節奏慢下來但不憋氣，舒服就好。'],
    vars: [{ t: '仰躺觀察版', how: ['仰躺時可以在腹部放一個輕的抱枕，觀察它隨呼吸起伏。'] }],
    trad: ['瑜伽教學常把腹式呼吸當作學習其他呼吸法的基礎。'],
    feel: ['多數人會覺得呼吸變慢、注意力回到身體。'],
    sci: [
      { t: '一項小型隨機分組研究（40 位健康成人、8 週 20 次訓練、搭配即時回饋裝置、每分鐘約 4 次呼吸）發現專注力、負面情緒與皮質醇有改善；樣本小，訓練方式也和一般自行練習不同。', refs: ['ma2017'] },
      { t: '關於慢呼吸的生理研究回顧（呼吸、心血管、自律神經）可作為背景，但不是專門針對腹式呼吸。', refs: ['russo2017'] },
    ],
    cau: '不要刻意把腹部推到最大。覺得頭暈或胸悶，就回到自然呼吸。' },
  { id: 'dirga', zh: '三段式呼吸', sk: 'Dīrgha Prāṇāyāma', grp: 'basic', lvl: 'beg', min: 3, when: 'any',
    ratioNote: '自然節奏，吸氣依序腹部→肋骨→胸口，吐氣反過來',
    how: ['仰躺或舒服坐，一手放腹部、一手放胸口。', '吸氣先讓腹部鼓起，接著肋骨往兩側打開，最後胸口微微上提。', '吐氣從胸口、肋骨到腹部依序放鬆。', '每一段都不勉強，讓呼吸自然變深。'],
    vars: [{ t: '分階段學習', how: ['先只練腹部，熟悉後加入肋骨，最後再加入胸口。'] }],
    trad: ['傳統上用來學習完整、深長的呼吸。'],
    feel: ['呼吸變深變慢，多數人會感到放鬆。'],
    sci: [{ t: '慢呼吸的生理研究可作為背景參考，但這些研究不是專門針對三段式呼吸。', refs: ['russo2017', 'zaccaro2018'] }],
    cau: '吸氣不要吸到滿到不舒服。有氣喘的人放慢節奏。' },
  { id: 'sama-vritti', zh: '等長呼吸', sk: 'Sama Vṛtti', grp: 'basic', lvl: 'beg', min: 3, when: 'any',
    ratio: [['in', 4], ['ex', 4]],
    how: ['舒服坐姿，用鼻子呼吸。', '吸氣數 4 拍、吐氣數 4 拍，讓吸與吐一樣長。', '熟練後可以拉長到 5 或 6 拍，前提是不憋氣、不費力。'],
    vars: [
      { t: '方塊呼吸 Box Breathing（中級）', ratio: [['in', 4], ['hi', 4], ['ex', 4], ['ho', 4]], how: ['吸 4・停 4・吐 4・停 4，重複 5–8 輪。初學可以先省略停息。'] },
      { t: '進階版本（需老師指導）', how: ['結合烏加依呼吸（Ujjāyī）、閉氣（Kumbhaka）與鎖印（Bandha）的版本屬於進階練習，網站不提供自行練習步驟，請由老師指導。'] },
    ],
    trad: ['「Sama Vṛtti」意思是相等的呼吸。'],
    feel: ['規律的節奏讓注意力放在呼吸上。'],
    sci: [{ t: '一項遠距隨機對照試驗（每天 5 分鐘、1 個月）把方塊呼吸列為比較組之一；情緒改善最多的是以延長吐氣為主的練習，方塊呼吸本身的效果不能單獨下結論。', refs: ['balban2023'] }],
    cau: '基礎版不停息。方塊呼吸有停息：' + KUMBHAKA_CAU },
  { id: 'ujjayi', zh: '烏加依呼吸', sk: 'Ujjāyī', grp: 'basic', lvl: 'beg', min: 2, when: 'open',
    ratio: [['in', 4], ['ex', 4]], ratioNote: '吸吐各約 4–5 秒，整堂課持續',
    how: ['舒服坐姿，脊椎延伸，嘴巴閉上，用鼻子呼吸。', '喉嚨後方微微收窄，像對鏡子哈氣但嘴巴閉著，呼吸會發出輕柔的海浪聲。', '吸氣和吐氣一樣長、一樣平穩。', '可以把手放在肋骨兩側，感覺吸氣時肋骨往外打開。'],
    trad: ['傳統上認為能產生內在熱能，是阿斯坦加和流動瑜伽的基礎呼吸。'],
    feel: ['呼吸聲可以當成專注的錨點，幫助動作與呼吸同步。'],
    sci: [{ t: '目前沒有查證到專門針對烏加依呼吸的研究；網站不把一般慢呼吸的研究當成它的功效。', refs: [] }],
    cau: '不要用力擠壓喉嚨。覺得頭暈或喉嚨緊，就先回到自然呼吸。' },

  /* ---------- 2 平靜與放鬆 ---------- */
  { id: 'resonance', zh: '協振式呼吸／666 呼吸法', sk: 'Resonance Breathing', grp: 'calm', lvl: 'beg', min: 6, when: 'any',
    ratio: [['in', 5], ['ex', 5]], ratioNote: '一般慢速版本：約每分鐘 6 次呼吸',
    how: ['舒服坐姿或仰躺。', '吸氣約 5 秒、吐氣約 5 秒，吸吐之間平順銜接、不停頓。', '吸氣不要深到用力，保持輕鬆；不舒服就縮短秒數。'],
    vars: [{ t: '666 呼吸法（培訓教材的練習版本）', ratio: [['in', 6], ['ex', 6]], how: ['吸氣 6 秒、吐氣 6 秒，練習 6 分鐘（教材也建議可以練到 15 分鐘）。', '搭配烏加依呼吸，把注意力集中在呼吸上。', '第三個「6」是練習分鐘數，不是閉氣秒數。每輪 12 秒，6 分鐘大約 30 輪。'] }],
    trad: ['666 版本是培訓教材把烏加依呼吸與協振式呼吸結合的教學設計。'],
    feel: ['多數人會感到平靜、呼吸變得規律。'],
    sci: [
      { t: '心率變異度（HRV）生物回饋常用「共振頻率呼吸」（多數人約每分鐘 6 次左右）。58 個隨機對照試驗的統合分析顯示小到中等的效果，但每種用途的研究數量不多；這些研究多搭配回饋裝置，不能直接等同自行練習 666。', refs: ['lehrer2020'] },
      { t: '慢呼吸對呼吸、心血管與自律神經的生理影響，見研究回顧；作者強調仍需要更多研究。', refs: ['russo2017'] },
    ],
    cau: '覺得喘不過氣或頭暈，就縮短每次吸吐的秒數，或回到自然呼吸。' },
  { id: 'exhale-48', zh: '延長吐氣呼吸（48 呼吸法）', sk: 'Extended Exhale 4-8', grp: 'calm', lvl: 'beg', min: 3, when: 'close',
    ratio: [['in', 4], ['ex', 8]],
    how: ['用鼻子吸氣 4 秒。', '用鼻子（或微微噘嘴）慢慢吐氣 8 秒。', '吐氣 8 秒太長的話，先從吸 3・吐 6 開始。'],
    feel: ['吐氣拉長時，多數人會感到放鬆。'],
    sci: [{ t: '一項遠距隨機對照試驗（每天 5 分鐘、1 個月）中，以延長吐氣為主的「循環嘆氣」（兩次吸氣、一次長吐氣，和 4-8 不完全相同）在情緒改善與呼吸頻率下降上，優於正念冥想。這是不同的練習方式，不能直接當成 4-8 的效果。', refs: ['balban2023'] }],
    cau: '吐氣不要用力擠到不舒服。頭暈就回到自然呼吸。' },
  { id: 'r-482', zh: '482 呼吸法', sk: '4-8-2 Breathing', grp: 'calm', lvl: 'mid', min: 3, when: 'close',
    ratio: [['in', 4], ['ex', 8], ['ho', 2]], ratioNote: '培訓教材的比例；教材沒有註明單位，這裡以秒為例',
    how: ['吸氣 4 秒。', '吐氣 8 秒。', '吐完後停 2 秒（外在停息），再開始下一次吸氣。'],
    vars: [{ t: '不停息的簡化版', ratio: [['in', 4], ['ex', 8]], how: ['省略吐完後的停息，就是延長吐氣呼吸（4-8）。'] }],
    info: '培訓教材沒有指定練習時間與輪數；網站預設的練習分鐘數只是方便安排課程。',
    sci: [{ t: '目前沒有查證到針對 4-8-2 這個比例的研究。', refs: [] }],
    cau: KUMBHAKA_CAU },
  { id: 'sleep-5102', zh: '5:10:2 睡前放鬆呼吸', sk: '5:10:2 Relaxation Breathing', grp: 'calm', lvl: 'mid', min: 5, when: 'close',
    ratio: [['in', 5], ['ex', 10], ['ho', 2]], ratioNote: '時間比例，沒有規定秒數；可依自己的速度等比例縮短',
    how: ['仰躺；可以選擇在薦骨下墊一條摺好的毯子（不舒服就不要墊）。', '用腹式呼吸。', '依 5：10：2 的比例吸氣、吐氣，吐完後短暫停息；例如吸 3・吐 6・停 1 也可以。'],
    vars: [{ t: '不停息的簡化版', ratio: [['in', 5], ['ex', 10]], how: ['省略吐完後的停息，只做吸 5・吐 10 的比例。'] }],
    info: '培訓教材建議用於睡前、晚間瑜伽與修復瑜伽課程；教材沒有規定固定秒數與輪數。',
    sci: [{ t: '目前沒有查證到針對這個比例的研究。網站不保證助眠，也不是失眠的治療；有睡眠問題請諮詢醫療專業人員。', refs: [] }],
    cau: KUMBHAKA_CAU },
  { id: 'nadi-shodhana', zh: '左右鼻孔交替呼吸', sk: 'Nāḍī Śodhana', grp: 'calm', lvl: 'beg', min: 4, when: 'close',
    ratio: [['in', 4], ['ex', 4]], ratioNote: '一側吸、另一側吐',
    how: ['舒服坐姿，右手食指和中指彎曲（毗濕奴手印），用拇指和無名指控制鼻孔。', '關右鼻孔，從左鼻孔吸氣。', '關左鼻孔、打開右鼻孔吐氣，再從右鼻孔吸氣。', '關右鼻孔、從左鼻孔吐氣，完成一輪。', '結束後放下手，自然呼吸幾次。'],
    vars: [{ t: '不同傳承的起始方式', how: ['有些傳承從左鼻孔開始吸氣，有些從右鼻孔開始；依老師的教法練習即可。'] }, { t: '加入閉氣的版本（需老師指導）', how: ['加入吸滿後停息的版本屬於進階練習，網站不提供自行練習步驟。'] }],
    trad: ['傳統上用來平衡左右脈（nāḍī）、讓心情穩定。「平衡左右腦」的說法尚未經充分研究證實。'],
    feel: ['節奏放慢，適合放在大休息前後或靜坐之前。'],
    cau: '鼻塞或感冒時不適合。手臂痠可以用另一手托住手肘。' },
  { id: 'bhramari', zh: '蜂鳴呼吸', sk: 'Bhrāmarī', grp: 'calm', lvl: 'beg', min: 2, when: 'close',
    ratio: [['in', 4], ['ex', 6]], ratioNote: '吐氣時發出「嗯——」聲，長度隨自己的呼吸',
    how: ['舒服坐姿，閉上眼睛。', '用鼻子吸氣。', '嘴巴閉著，吐氣時從喉嚨發出像蜜蜂一樣的「嗯——」聲。', '覺察聲音在頭部、臉部和喉嚨的振動。'],
    vars: [{ t: '六頭手印 Ṣaṇmukhī Mudrā', how: ['拇指輕輕蓋住耳屏，食指輕放在眉毛上方，中指輕放在閉上的眼皮邊緣，無名指與小指放在鼻翼與嘴唇旁。', '手指只是輕放，絕對不要按壓眼球。', '傳統上視為向內收攝感官（Pratyāhāra）的練習，把注意力轉向蜂鳴聲。'] }],
    trad: ['傳統上用來收攝感官、讓心安靜。'],
    feel: ['多數人會感到平靜；聲音的振動讓注意力集中。'],
    sci: [{ t: '系統性回顧只找到 6 篇研究，方法品質非常低、沒有隨機對照試驗，目前不能下確定的結論。', refs: ['kuppusamy2017'] }],
    cau: '手指絕對不要按壓眼球。耳朵發炎時不要按耳朵。聲音不需要大，舒服就好。' },
  { id: 'chandra-bhedana', zh: '左鼻孔呼吸（月亮脈）', sk: 'Chandra Bhedana', grp: 'calm', lvl: 'beg', min: 2, when: 'close',
    ratio: [['in', 4], ['ex', 6]], ratioNote: '左吸、右吐',
    how: ['舒服坐姿，用右手關住右鼻孔。', '從左鼻孔慢慢吸氣。', '關左鼻孔、從右鼻孔慢慢吐氣。', '每一輪都從左邊吸、右邊吐。'],
    trad: ['傳統上用來讓身心放鬆、降溫。「活化副交感神經」的說法尚未經充分研究證實。'],
    cau: '低血壓、情緒低落或感冒時不建議。' },

  /* ---------- 3 提振精神與暖身 ---------- */
  { id: 'surya-bhedana', zh: '右鼻孔呼吸（太陽脈）', sk: 'Sūrya Bhedana', grp: 'energy', lvl: 'beg', min: 2, when: 'open',
    ratio: [['in', 4], ['ex', 6]], ratioNote: '右吸、左吐',
    how: ['舒服坐姿，用右手關住左鼻孔。', '從右鼻孔慢慢吸氣。', '關右鼻孔、從左鼻孔慢慢吐氣。', '每一輪都從右邊吸、左邊吐。'],
    trad: ['傳統上用來提振精神、讓身體溫暖。「活化交感神經」的說法尚未經充分研究證實。'],
    cau: '高血壓、焦慮或失眠時不建議；晚上睡前不要做。' },
  { id: 'energize', zh: '激發清醒呼吸法', sk: 'Energizing Breath', grp: 'energy', lvl: 'adv', min: 3, when: 'open', add: false,
    info: '只做知識介紹：這個練習包含施力的內在閉氣，實際練習請由老師指導。培訓教材沒有提供閉氣、吐氣的時間與完整呼吸比例，網站也不自行補上。',
    how: ['培訓教材的描述：延長吸氣（吸氣時可以在心中從一數到十）。', '完整吸氣後，做帶有輕微施力的內在閉氣，感覺類似吹氣球。', '教材記載練習 5–10 輪，也可以配合光明頭顱呼吸（Kapālabhāti）。', '主要用在靜坐冥想時感到睏倦的情況。'],
    cau: FORCE_CAU },
  { id: 'kapalabhati', zh: '光明頭顱呼吸', sk: 'Kapālabhāti', grp: 'energy', lvl: 'adv', min: 2, when: 'open',
    ratioNote: '主動吐氣、被動吸氣；每輪 15–30 下，1–3 輪',
    how: ['坐直，雙手放在膝上。先深吸一口氣，吐掉一半。', '原理：主動吐氣、被動吸氣——下腹快速往內收，把氣從鼻子短促地推出去；腹部一放鬆，空氣就自然流入，不需要刻意吸。', '每秒約 1 下，做完一輪後自然呼吸、感受身體。'],
    trad: ['傳統上用來提振精神、清醒頭腦。「清理呼吸道」的說法尚未經充分研究證實。'],
    sci: [{ t: '屬於用力的呼吸法；NCCIH 建議初學者避免用力的呼吸練習。', refs: ['nccih'] }],
    cau: FORCE_CAU },
  { id: 'bhastrika', zh: '風箱式呼吸', sk: 'Bhastrikā', grp: 'energy', lvl: 'adv', min: 2, when: 'open',
    ratioNote: '吸與吐一樣有力；每輪 10–20 下，1–3 輪',
    how: ['坐直，肩膀放鬆。', '用鼻子有力地吸氣，再同樣有力地吐氣，吸吐一樣長。', '動作來自橫膈膜，胸口和肩膀不要聳動。', '一輪結束後深吸一口氣，慢慢吐掉，休息幾個呼吸。'],
    vars: [{ t: '配合手臂動作', how: ['吸氣時雙手往上伸直、張開手掌；吐氣時握拳把手臂拉回肩膀兩側。速度放慢，配合呼吸的節奏。'] }],
    trad: ['傳統上用來提升能量與體溫、讓頭腦清醒。'],
    sci: [{ t: '屬於用力的呼吸法；NCCIH 建議初學者避免用力的呼吸練習。', refs: ['nccih'] }],
    cau: FORCE_CAU },
  { id: 'svana', zh: '狗呼吸法', sk: 'Śvāna Prāṇāyāma', grp: 'energy', lvl: 'adv', min: 1, when: 'open',
    ratioNote: '用嘴快速短促地喘氣 20–30 下為一輪，1–3 輪，輪間用鼻子深呼吸',
    how: ['金剛跪坐或四足跪，雙手放在膝上或地上，脊椎延伸。', '嘴巴張開、舌頭自然伸出。', '用腹部帶動，快速短促地從嘴巴吸、吐。', '一輪結束後閉上嘴，用鼻子慢慢深吸、長吐幾次。'],
    trad: ['傳統上用來提振精神、讓身體暖起來。'],
    sci: [{ t: '屬於快速用力的呼吸法；NCCIH 建議初學者避免用力的呼吸練習。', refs: ['nccih'] }],
    cau: FORCE_CAU + '每輪之間一定要回到鼻子慢慢呼吸；口乾就停止。' },

  /* ---------- 4 清涼與緩和 ---------- */
  { id: 'sitali', zh: '清涼呼吸', sk: 'Śītalī', grp: 'cool', lvl: 'beg', min: 2, when: 'close',
    ratio: [['in', 4], ['ex', 6]], ratioNote: '捲舌吸、鼻子吐',
    how: ['舒服坐姿。', '舌頭兩側捲成管狀，微微伸出嘴外，從舌管慢慢吸氣。', '閉上嘴巴，從鼻子慢慢吐氣。', '感受吸進來的空氣是涼的。捲不起舌頭的人，可以改做齒縫呼吸。'],
    trad: ['傳統上用來讓身體涼爽、緩和煩躁。'],
    sci: [{ t: '一項單一研究（60 位健康成人隨機分組）發現練習 5 分鐘後，心率與血壓立即下降；只觀察練習後的立即變化，不能當成降血壓的治療。', refs: ['rohini2021'] }],
    cau: '天氣寒冷、感冒、氣喘或低血壓時不要做。' },
  { id: 'sitkari', zh: '齒縫呼吸', sk: 'Sītkārī', grp: 'cool', lvl: 'beg', min: 2, when: 'close',
    ratio: [['in', 4], ['ex', 6]], ratioNote: '齒縫吸、鼻子吐',
    how: ['舒服坐姿。', '上下牙齒輕輕咬合，嘴唇打開，從齒縫慢慢吸氣，會有輕微的「嘶」聲。', '閉上嘴巴，從鼻子慢慢吐氣。'],
    trad: ['傳統上和清涼呼吸一樣，用來讓身體涼爽。'],
    sci: [{ t: '上方清涼呼吸的研究不是針對齒縫呼吸；目前沒有查證到齒縫呼吸本身的研究。', refs: [] }],
    cau: '牙齒敏感的人可能不舒服，改做清涼呼吸。天氣寒冷、感冒、氣喘或低血壓時不要做。' },

  /* ---------- 5 分段呼吸與閉氣 ---------- */
  { id: 'viloma', zh: '分段呼吸', sk: 'Viloma', grp: 'retain', lvl: 'mid', min: 3, when: 'any',
    ratioNote: '吸氣分 3 段、每段之間短暫停留，再一口氣慢慢吐完；6–8 輪',
    how: ['仰躺或坐姿。', '吸三分之一的氣，停 2 拍；再吸三分之一，停 2 拍；吸滿後停 2 拍。', '然後一口氣慢慢、平穩地吐完。', '熟練後可以反過來：一口氣吸滿，分 3 段吐氣。'],
    vars: [{ t: '四段版本（進階）', how: ['把吸氣分成 4 段，每段之間短暫停留，再慢慢吐完。', '每一段都要輕鬆、不憋氣；做不到就回到三段的版本。'] }],
    trad: ['「Viloma」意思是逆著自然的流動，用來練習對呼吸的控制。'],
    feel: ['練習對呼吸的覺察與控制，是學習停息前的準備練習。'],
    cau: '停的時候喉嚨和肩膀放鬆，不要憋氣。' + KUMBHAKA_CAU },
  { id: 'r-142', zh: '1:4:2 呼吸法', sk: '1:4:2 Breathing', grp: 'retain', lvl: 'adv', min: 6, when: 'any',
    ratio: [['in', 4], ['hi', 16], ['ex', 8]], ratioNote: '吸：吸滿後停：吐＝1：4：2；圖為培訓教材以每單位 4 秒的進階範例',
    info: '這是培訓教材中的進階練習範例（吸 4 秒、停 16 秒、吐 8 秒，至少 12 輪，並搭配喉鎖 Jālandhara Bandha 與臍鎖 Uḍḍīyāna Bandha），不是初學者自行練習的標準。不要追求更長的閉氣時間；請在老師指導下練習。',
    how: ['以 1：4：2 的比例吸氣、吸滿後停息、吐氣。', '停息與鎖印的做法請由老師指導。'],
    trad: ['傳統調息（Prāṇāyāma）常用固定比例來練習呼吸的控制。'],
    cau: KUMBHAKA_CAU },
  { id: 'antara-kumbhaka', zh: '內在閉氣', sk: 'Antara Kumbhaka', grp: 'retain', lvl: 'adv', min: 3, when: 'any',
    ratioNote: '吸氣後停息；停息的長度請由老師指導',
    info: '進階練習，需老師指導。網站只介紹概念，不提供閉氣秒數，也不鼓勵追求更長的閉氣時間。',
    how: ['「Antara」指內在：吸滿氣之後短暫停留，再慢慢吐氣。', '停留時臉、喉嚨與肩膀保持放鬆，不用力憋氣；一感到不舒服就吐氣。'],
    trad: ['傳統調息中，閉氣（Kumbhaka）被視為進階的練習。'],
    sci: [{ t: '刻意過度換氣後再閉氣（尤其在水中），曾發生失去意識而溺水的案例。', refs: ['boyd2015'] }],
    cau: KUMBHAKA_CAU + '絕對不要在水中、泡澡或開車時練習閉氣。' },
  { id: 'bahya-kumbhaka', zh: '外在閉氣', sk: 'Bāhya Kumbhaka', grp: 'retain', lvl: 'adv', min: 3, when: 'any',
    ratioNote: '吐氣後停息；停息的長度請由老師指導',
    info: '進階練習，需老師指導。網站只介紹概念，不提供閉氣秒數，也不鼓勵追求更長的閉氣時間。',
    how: ['「Bāhya」指外在：吐完氣之後短暫停留，再慢慢吸氣。', '停留時腹部與喉嚨放鬆，不用力；一感到不舒服就吸氣。'],
    trad: ['傳統調息中，閉氣（Kumbhaka）被視為進階的練習，常和鎖印（Bandha）一起教。'],
    sci: [{ t: '刻意過度換氣後再閉氣（尤其在水中），曾發生失去意識而溺水的案例。', refs: ['boyd2015'] }],
    cau: KUMBHAKA_CAU + '絕對不要在水中、泡澡或開車時練習閉氣。' },

  /* ---------- 6 現代呼吸練習（知識介紹） ---------- */
  { id: 'wim-hof', zh: 'Wim Hof 呼吸法（冰人呼吸法）', sk: 'Wim Hof Method', grp: 'modern', lvl: 'adv', min: 0, when: 'any', add: false,
    info: '非傳統瑜伽的呼吸方法，只做知識介紹。網站不提供練習步驟，也不鼓勵追求閉氣時間或過度換氣。',
    how: ['由 Wim Hof 推廣的方法，結合快速深呼吸、閉氣、冷暴露與心態練習。'],
    sci: [
      { t: '系統性回顧（9 篇論文）認為可能降低發炎反應，但證據仍屬初步；對運動表現的結果不一致。', refs: ['almahayni2024'] },
      { t: '一項遠距隨機對照試驗把「過度換氣加閉氣」列為比較組之一；情緒改善最多的是以延長吐氣為主的練習。', refs: ['balban2023'] },
    ],
    cau: '刻意過度換氣後再閉氣，曾發生在水中失去意識而溺水的案例（見參考資料）。絕對不要在水中、泡澡、開車或站立時練習；懷孕、心血管疾病、癲癇者不要嘗試。' },
];
/* 舊 id 對照：v1.2 以前的 12 個 id 全部保留；sitali 原本包含齒縫呼吸，v1.3 拆出 sitkari（不影響舊序列：加入序列時不存呼吸法 id） */
const BREATH_LEGACY_IDS = ['ujjayi', 'dirga', 'sama-vritti', 'nadi-shodhana', 'kapalabhati', 'bhastrika', 'svana', 'bhramari', 'sitali', 'viloma', 'surya-bhedana', 'chandra-bhedana'];
PRANAYAMA.forEach(p => { p.add = p.add !== false; p.vars = p.vars || []; p.trad = p.trad || []; p.feel = p.feel || []; p.sci = p.sci || []; });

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
    if (it.id === '_c') { it.mod = (it.c && CAT_MOD[it.c.cat]) || last || 'stand'; last = it.mod; continue; }   /* 自訂體式 */
    if (!POSE[it.id]) { it.mod = last || 'stand'; continue; }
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

  /* 簡化視角說明（圖是 2D 簡化示意，不是精確的醫學圖） */
  const VIEW_TXT = { f: '簡化正面視角', b: '簡化背面視角', tw: '簡化扭轉：骨盆側面、胸口轉向', top: '簡化俯視（從上方看）', side: '簡化示意：身體側躺' };

  /* ---------- figure cache ---------- */
  const figCache = {};
  function fig(id, size, v) {
    const vf = v && VFIG[id] && VFIG[id][v];
    const key = id + '|' + size + (vf ? '|' + v : '');
    if (!figCache[key]) {
      const p = POSE[id];
      if (vf) return (figCache[key] = figureSVG(vf.ang, { fib: size === 'big', roles: vf.roles, label: p.zh + ' ' + v + '解剖圖', aspect: size === 'big' ? 1.3 : size === 'mini' ? 1.15 : 260 / 228 }));
      /* 解剖資料待補充的體式：不自行繪製解剖圖，顯示簡單圖示 */
      if (!p.ang) return (figCache[key] = '<svg class="fig-pending" viewBox="0 0 120 105" role="img" aria-label="' + p.zh + '：解剖圖待補充"><rect x="1" y="1" width="118" height="103" rx="8" fill="none" stroke="currentColor" stroke-dasharray="4 4" opacity=".45"/><circle cx="60" cy="34" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M60 42v22M44 52l16-4 16 4M48 84l12-20 12 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' + (size === 'big' ? '<text x="60" y="99" text-anchor="middle" font-size="8" fill="currentColor">解剖圖待補充</text>' : '') + '</svg>');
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
        '<span class="sun-n">' + (i + 1) + '</span><strong>' + esc(p.zh) + (s.sd ? '（' + s.sd + '）' : '') + '</strong>' +
        '<span class="pill ' + (s.bt === '吸' ? 'in' : 'ex') + '">' + s.bt + (s.br > 1 ? '・停 ' + s.br + ' 息' : '') + '</span></button>';
    }).join('') + '</div>';
  }

  /* 參考資料一項：連結、支持的內容、適用於哪些體式／呼吸法／主題（只列實際查證過的來源） */
  function refItem(id) {
    const r = REFS[id], a = REF_APPLIES[id] || {};
    const applies = [].concat((a.pose || []).map(x => POSE[x].zh), PRANAYAMA.filter(b => b.sci.some(x => x.refs.includes(id))).map(b => b.zh), a.topic || []);
    return '<li><a href="' + esc(r.u) + '" target="_blank" rel="noopener noreferrer">' + esc(r.t) + '</a><span class="src-use">' + esc(r.use) + '</span>' +
      (applies.length ? '<span class="src-applies">適用於：' + esc(applies.join('、')) + '</span>' : '') + '</li>';
  }

  /* ---------- toast ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  /* ---------- 展開／收合（只記在記憶體裡，影響顯示，不寫入任何資料） ---------- */
  const foldOpen = new Map();
  function fold(key, sum, body, dflt, cls) {
    const open = foldOpen.has(key) ? foldOpen.get(key) : dflt;
    return '<details class="fold' + (cls ? ' ' + cls : '') + '" data-fold="' + esc(key) + '"' + (open ? ' open' : '') + '><summary>' + sum + '</summary>' + body + '</details>';
  }
  document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.fold) foldOpen.set(d.dataset.fold, d.open); }, true);

  /* ---------- 回到頂部：捲到一定距離、而且往上捲時才出現 ---------- */
  (function () {
    const btn = $('#toTop'); if (!btn) return;
    let lastY = window.scrollY, quietUntil = 0;
    const upd = () => {
      const y = window.scrollY, dy = y - lastY;
      if (Date.now() < quietUntil) { lastY = y; return; }       /* 按下按鈕後的捲動動畫期間不重新顯示 */
      if (y < 600 || !$('#detail').hidden) btn.hidden = true;
      else if (dy < -4) btn.hidden = false;
      else if (dy > 4) btn.hidden = true;
      if (Math.abs(dy) > 4) lastY = y;
    };
    window.addEventListener('scroll', upd, { passive: true });   /* 只比較數字、切換 hidden，不需要節流 */
    btn.addEventListener('click', () => {
      quietUntil = Date.now() + 1500;
      btn.hidden = true;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      const t = document.querySelector('.tabs a[aria-current="page"]') || document.querySelector('.tabs a'); if (t) t.focus({ preventScroll: true });
    });
  })();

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
  /* 使用者新增或匯入時的上限。importBytes 必須大於「localStorage 存得下的最大合法資料」匯出成備份檔後的大小
     （中文 UTF-8 每字 3 bytes、備份檔有縮排），由 test/run-storage-tests.js 以最大測試資料實測確認。 */
  const LIMITS = { name: 120, note: 60, memo: 4000, items: 300, seqs: 300, peaks: 3, importBytes: 40 * 1024 * 1024, cname: 60, cue: 300, sec: 900, custom: 200, pn: 1000 };   /* sec 900：呼吸法可以安排到 15 分鐘；pn：每張卡片的備課筆記字數上限 */
  /* LIMITS.items／seqs 只限制「使用者新增」：讀取本機已儲存的資料、還原自己的備份時都不截斷
     （多分頁合併的衝突副本可能讓序列超過 300 份；資料量本身受 localStorage 容量與 importBytes 限制）。 */
  let idSeq = 0;
  const newSeqId = () => 's' + Date.now().toString(36) + (idSeq++).toString(36);
  const clampInt = (v, lo, hi, dflt) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };
  /* ---------- 自訂體式（私人資料，只存在使用者自己的瀏覽器，不會加入公開體式資料庫） ----------
     序列裡的自訂體式是完整副本：{ id: '_c', c: { n 名稱, cat? 類型, cue? 口令與備註 }, sec? 停留秒數, br? 呼吸次數, mod, reps? }。
     常用體式庫 store.custom：[{ id, n, cat?, sec?, br?, cue? }]，最多 200 個；序列不連結到常用體式庫，
     所以修改或刪除常用體式庫的項目，不會改變已建立的序列。
     時間規則：有停留秒數就用秒數；沒有就用「呼吸次數 × 每息秒數」；兩個都沒填，以 5 次呼吸估算。兩者不會相加。 */
  const CID = '_c';
  const isC = it => !!it && it.id === CID;
  const CUSTOM_CATS = Object.assign(Object.create(null), CATS, { flow: '動態串聯', other: '其他' });
  const CUSTOM_DEFAULT_BR = 5;
  function cleanCustom(c) {
    if (!c || typeof c !== 'object') return null;
    const n = typeof c.n === 'string' ? c.n.trim().slice(0, LIMITS.cname) : '';
    if (!n) return null;
    const o = { n };
    if (own(CUSTOM_CATS, c.cat)) o.cat = c.cat;
    if (typeof c.cue === 'string' && c.cue.trim()) o.cue = c.cue.trim().slice(0, LIMITS.cue);
    if (c.src === 'breath') o.src = 'breath';   /* 從「呼吸・唱誦」加入的呼吸法（v1.2 會忽略這個欄位，項目本身保留） */
    return o;
  }
  function cleanTiming(src, o) {
    if (src.sec != null && src.sec !== '') { const v = clampInt(src.sec, 1, LIMITS.sec, 0); if (v) o.sec = v; }
    if (src.br != null && src.br !== '') { const v = clampInt(src.br, 1, 60, 0); if (v) o.br = v; }
    return o;
  }
  function sanitizeLibEntry(e) {
    if (!e || typeof e !== 'object') return null;
    const c = cleanCustom(e); if (!c) return null;
    return cleanTiming(e, Object.assign({ id: typeof e.id === 'string' && SEQ_ID_RE.test(e.id) ? e.id : newCustomId() }, c));
  }
  function sanitizeCustomLib(arr) {
    const seen = new Set(), out = [];
    for (const raw of Array.isArray(arr) ? arr : []) { const e = sanitizeLibEntry(raw); if (!e) continue; if (seen.has(e.id)) e.id = newCustomId(); seen.add(e.id); out.push(e); }
    return out;
  }
  let cidSeq = 0;
  function newCustomId() { return 'cp' + Date.now().toString(36) + (cidSeq++).toString(36); }
  /* 巔峰體式：內建體式 id（字串），或自訂巔峰體式 { c: 名稱, ref?: 參考的內建體式 id } */
  function cleanPeaks(arr) {
    const out = [], seen = new Set();
    for (const p of Array.isArray(arr) ? arr : []) {
      if (typeof p === 'string') { if (own(POSE, p) && !seen.has(p)) { seen.add(p); out.push(p); } continue; }
      if (!p || typeof p !== 'object') continue;
      const n = typeof p.c === 'string' ? p.c.trim().slice(0, LIMITS.cname) : '';
      if (!n || seen.has('c:' + n)) continue;
      seen.add('c:' + n);
      const o = { c: n }; if (own(POSE, p.ref)) o.ref = p.ref;
      out.push(o);
    }
    return out.slice(0, LIMITS.peaks);
  }
  /* 內建解剖資料可以分析的巔峰體式 id（自訂巔峰體式只用使用者選的參考體式） */
  const peakIds = peaks => [...new Set((peaks || []).map(p => typeof p === 'string' ? p : p.ref).filter(Boolean))];
  const peakName = p => typeof p === 'string' ? POSE[p].zh : p.c;
  const peakKey = p => typeof p === 'string' ? p : 'c:' + p.c;

  /* 備課筆記（pn）：屬於序列裡的「這一張卡片」，純文字、保留換行；沒有內容就不存這個欄位（舊資料沒有 pn 照常讀取） */
  const cleanPnText = v => typeof v === 'string' ? v.replace(/\r\n?/g, '\n').slice(0, LIMITS.pn) : '';
  function keepPn(it, o) { const t = cleanPnText(it.pn); if (t.trim()) o.pn = t; return o; }
  function sanitizeItem(it, keepUnknown) {
    if (!it || typeof it !== 'object' || typeof it.id !== 'string') return null;
    if (it.id === CID) {
      const c = cleanCustom(it.c); if (!c) return null;
      const o = cleanTiming(it, { id: CID, c });
      if (own(MOD, it.mod)) o.mod = it.mod;
      const r = clampInt(it.reps, 1, 10, 1); if (r > 1) o.reps = r;
      return keepPn(it, o);
    }
    const known = own(POSE, it.id);
    if (!known && !(keepUnknown && POSE_ID_RE.test(it.id))) return null;
    const o = { id: it.id, br: clampInt(it.br, 1, 60, known ? POSE[it.id].br : 5) };
    if (own(MOD, it.mod)) o.mod = it.mod;
    if (typeof it.note === 'string' && it.note) o.note = it.note.slice(0, LIMITS.note);
    if (it.bt === '吸' || it.bt === '吐') o.bt = it.bt;
    const r = clampInt(it.reps, 1, 10, 1); if (r > 1) o.reps = r;
    return keepPn(it, o);
  }
  function sanitizeSeq(q, keepUnknown) {
    if (!q || typeof q !== 'object') return null;
    const s = {
      id: typeof q.id === 'string' && SEQ_ID_RE.test(q.id) ? q.id : newSeqId(),
      name: (typeof q.name === 'string' ? q.name : '').slice(0, LIMITS.name) || '未命名序列',
      items: (Array.isArray(q.items) ? q.items : []).map(it => sanitizeItem(it, keepUnknown)).filter(Boolean),
      peaks: cleanPeaks(q.peaks),
    };
    inferMods(s.items);
    if (typeof q.memo === 'string' && q.memo) s.memo = q.memo.slice(0, LIMITS.memo);
    if (q.example === true) s.example = true;
    if (q._tmp === true) s._tmp = true;
    return s;
  }
  function sanitizeList(list, keepUnknown) {
    const seen = new Set(), out = [];
    for (const raw of (Array.isArray(list) ? list : [])) {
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
    if (Array.isArray(s.custom)) o.custom = sanitizeCustomLib(s.custom);
    return o;
  }
  /* 匯入（外來資料）的嚴格檢查：超過上限就整份拒絕並說明原因，不偷偷截斷。回傳錯誤訊息，或 '' 表示可以匯入 */
  function checkIncoming(list) {
    if (!Array.isArray(list)) return '格式不正確';
    for (const q of list) {
      if (!q || typeof q !== 'object') continue;
      const nm = typeof q.name === 'string' ? q.name : '';
      const label = '「' + (nm.slice(0, 20) || '未命名序列') + '」';
      if (nm.length > LIMITS.name) return label + '的名稱超過 ' + LIMITS.name + ' 字';
      if (Array.isArray(q.items) && q.items.length > LIMITS.items) return label + '有 ' + q.items.length + ' 個體式，超過每份 ' + LIMITS.items + ' 個的上限';
      if (typeof q.memo === 'string' && q.memo.length > LIMITS.memo) return label + '的課堂筆記超過 ' + LIMITS.memo + ' 字';
      if (Array.isArray(q.peaks) && q.peaks.length > LIMITS.peaks) return label + '的巔峰體式超過 ' + LIMITS.peaks + ' 個';
      if (Array.isArray(q.items) && q.items.some(it => it && typeof it.note === 'string' && it.note.length > LIMITS.note)) return label + '有體式備註超過 ' + LIMITS.note + ' 字';
      if (Array.isArray(q.items) && q.items.some(it => it && typeof it.pn === 'string' && it.pn.length > LIMITS.pn)) return label + '有備課筆記超過 ' + LIMITS.pn + ' 字';
      if (Array.isArray(q.items) && q.items.some(it => it && it.id === CID && it.c && ((typeof it.c.n === 'string' && it.c.n.trim().length > LIMITS.cname) || (typeof it.c.cue === 'string' && it.c.cue.trim().length > LIMITS.cue)))) return label + '有自訂體式的名稱超過 ' + LIMITS.cname + ' 字或口令備註超過 ' + LIMITS.cue + ' 字';
      if (Array.isArray(q.peaks) && q.peaks.some(p => p && typeof p === 'object' && typeof p.c === 'string' && p.c.trim().length > LIMITS.cname)) return label + '的自訂巔峰體式名稱超過 ' + LIMITS.cname + ' 字';
    }
    return '';
  }
  /* 匯入的常用自訂體式：檢查長度；數量在合併後檢查（最多 200 個） */
  function checkCustomLib(arr) {
    if (arr == null) return '';
    if (!Array.isArray(arr)) return '常用自訂體式的格式不正確';
    for (const e of arr) {
      if (!e || typeof e !== 'object') continue;
      if (typeof e.n === 'string' && e.n.trim().length > LIMITS.cname) return '常用自訂體式「' + e.n.slice(0, 20) + '」的名稱超過 ' + LIMITS.cname + ' 字';
      if (typeof e.cue === 'string' && e.cue.trim().length > LIMITS.cue) return '常用自訂體式「' + String(e.n).slice(0, 20) + '」的口令備註超過 ' + LIMITS.cue + ' 字';
    }
    return '';
  }
  const byteSize = text => new Blob([text]).size;

  /* 訪客資料存在 KEY；登入後每個帳號各自存在 'yoga-anatomy-u-<id>'，互不相通 */
  var storeKey = KEY, supa = null;
  /* lastSeen：這個分頁最後一次從 localStorage 讀到、或成功寫入的原始字串（用來偵測其他分頁的修改）。
     baseStore：lastSeen 解析後的內容，三方合併的共同基準。unsaved：記憶體裡有還沒成功寫入的修改。 */
  var lastSeen = null, baseStore = null, unsaved = false;
  /* 寫入標記：1.2 起每次寫入都帶 _w（儲存協定世代）。舊版程式讀取時會丟掉不認得的欄位，
     所以舊版分頁寫回的資料沒有 _w，可以從這點辨認「舊版分頁剛剛寫入」。每次發布需要提醒舊分頁時加一（sw.js 要同步）。 */
  const APP_GEN = 5;   /* 5：卡片的備課筆記 pn（較舊版本會丟掉這個欄位）；3：加入自訂體式（1.2 以前看不懂自訂體式）；4：v1.3 呼吸法可以存 15 分鐘（v1.2 會截成 10 分鐘），所以 v1.2 也視為舊版 */
  var lastSeenGen = 0;
  const rawGen = raw => { try { const o = JSON.parse(raw); return o && Number.isFinite(+o._w) ? +o._w : 0; } catch (e) { return 0; } };
  const parseStore = (raw, k) => { try { return sanitizeStore(JSON.parse(raw), k !== KEY); } catch (e) { return null; } };
  function readRaw(k) { try { return { raw: localStorage.getItem(k) }; } catch (e) { return { err: e }; } }
  function loadKey(k, filterUnknown) {
    const r = readRaw(k); if (r.err) return null;
    try { return sanitizeStore(JSON.parse(r.raw), !filterUnknown); } catch (e) { /* storage unavailable */ }
    return null;
  }
  function load() {
    const r = readRaw(KEY);
    if (r.err) { storageReadErr = r.err; return null; }
    lastSeen = r.raw; baseStore = r.raw == null ? null : parseStore(r.raw, KEY); lastSeenGen = r.raw == null ? 0 : rawGen(r.raw);
    const s = baseStore && JSON.parse(JSON.stringify(baseStore));
    return s && s.list.length ? s : null;
  }
  var storageReadErr = null;
  /* 公開範例序列：網站內建、任何人都看得到；和使用者自己的序列分開顯示 */
  const PUBLIC_EXAMPLES = [EXAMPLE, FLOW_TEMPLATE];
  const tmpSeq = () => ({ id: 's' + Date.now().toString(36), name: '我的序列 1', items: [], peaks: [], _tmp: true });
  /* 新使用者：「我的序列」只有一份空白序列。公開範例只在使用者按「載入」時才加入，網站更新也不會自動補回。 */
  const store = load() || (() => { const t = tmpSeq(); return { cur: t.id, breath: 8, list: [t] }; })();
  if (!store.breath) store.breath = 8;
  if (!Array.isArray(store.custom)) store.custom = [];
  store.list.forEach(q => { inferMods(q.items); if (!q.peaks) q.peaks = []; });
  if (!store.target || (store.target !== 'auto' && !MOD[store.target])) store.target = 'auto';
  function save() { recordHist(); cloudSave(); if (supa) supa.changed(); persist(); }

  /* ---------- 寫入 localStorage：失敗要讓使用者知道、多個分頁不互相覆蓋 ----------
     - 每次修改先標記 unsaved，再排入一次寫入；寫入時才把「當下最新」的 store 轉成字串，所以較舊的請求不會蓋掉新資料。
     - 同一時間只有一個寫入在跑；跑的期間又有修改，就在結束後再寫一次（合併成一次）。
     - 有 Web Locks 時，「讀取 → 比較 → 合併 → 寫入」整段在同一個 lock 裡（同一個瀏覽器的所有分頁共用）；
       沒有 Web Locks 時，寫入前一樣先讀一次比較，但兩個分頁在同一瞬間寫入仍有極短的競爭空間。
     - 寫入請求綁定當時的 storeKey 與 keyGen；切換帳號（storeKey 改變）後，舊請求直接丟棄。 */
  var keyGen = 0, saveGen = 0, persistPending = false, persistRunning = false;
  const hasLocks = () => !!(navigator.locks && typeof navigator.locks.request === 'function');
  function withLock(key, fn) {
    if (hasLocks()) return navigator.locks.request('yoga-anatomy-store:' + key, () => fn());
    return Promise.resolve().then(fn);
  }
  function persist() {
    unsaved = true; saveGen++;
    persistPending = true;
    if (!persistRunning) runPersist();
  }
  async function runPersist() {
    persistRunning = true;
    try {
      while (persistPending) {
        persistPending = false;
        const key = storeKey, kg = keyGen, gen = saveGen;
        await withLock(key, () => {
          if (kg !== keyGen || key !== storeKey) return;          /* 帳號已切換：這個請求屬於舊的 key，丟棄 */
          if (gen !== saveGen && persistPending) return;          /* 等待期間又有更新：交給下一輪，一次寫入最新的 */
          commitStore();
        });
      }
    } finally { persistRunning = false; }
  }
  /* 同步執行：吸收其他分頁的修改，再寫入目前的 store。回傳是否成功 */
  function commitStore() {
    if (hold) { renderHold(); return false; }                  /* 暫停儲存中（有舊版或新版分頁）：修改留在記憶體，稍後再寫 */
    const ab = absorbExternal();
    if (ab.err) { saveFailed(ab.err); return false; }
    if (ab.changed) afterExternal(ab);
    const w = writeNow(store);
    if (!w.ok) { saveFailed(w.err); return false; }
    unsaved = false; saveOk(); return true;
  }
  function writeNow(obj) {
    const json = JSON.stringify(Object.assign({}, obj, { _w: APP_GEN }));
    try { localStorage.setItem(storeKey, json); } catch (e) { return { ok: false, err: e }; }
    lastSeen = json; baseStore = parseStore(json, storeKey); lastSeenGen = APP_GEN;
    return { ok: true };
  }
  /* 讀取 localStorage；如果和這個分頁最後看到的不一樣（其他分頁寫過），併入記憶體中的 store */
  function absorbExternal() {
    const r = readRaw(storeKey);
    if (r.err) return { err: r.err };
    if (r.raw === lastSeen) return { changed: false };
    if (r.raw == null) { lastSeen = null; baseStore = null; return { changed: false }; }   /* 被清除：記憶體的資料就是最新的 */
    const theirs = parseStore(r.raw, storeKey);
    if (!theirs) return { changed: false };                     /* 內容壞掉：保留記憶體中的資料，下一次寫入會覆蓋壞資料 */
    let res = { changed: true, conflicts: 0, setConflict: false, adopted: false };
    const gen = rawGen(r.raw);
    if (gen > APP_GEN) {
      /* 更新版本的網站寫入的資料：這個分頁可能看不懂新欄位，暫停儲存並提示重新整理 */
      if (unsaved) Object.assign(res, merge3(baseStore, theirs)); else { adoptStore(theirs); res.adopted = true; }
      setHold('newer');
    } else if (gen < APP_GEN) {
      /* 舊版分頁寫入（沒有 _w 或世代較小）：舊版沒有多分頁合併、也看不懂自訂體式，寫入的可能是它開啟時的舊資料。
         如果儲存空間裡原本是新版寫的資料，就用保守合併（不接受刪除、內容不同就兩份都留），並暫停這裡的儲存。 */
      if (lastSeenGen >= APP_GEN) { Object.assign(res, merge3(baseStore, theirs, true)); unsaved = true; res.oldWriter = true; }
      else if (unsaved) Object.assign(res, merge3(baseStore, theirs));
      else { adoptStore(theirs); res.adopted = true; }
      setHold('old', 0);
    } else if (unsaved) Object.assign(res, merge3(baseStore, theirs));
    else { adoptStore(theirs); res.adopted = true; }
    lastSeen = r.raw; baseStore = theirs; lastSeenGen = gen;
    return res;
  }
  /* 沒有未儲存的修改：直接採用其他分頁的版本（目前選取的序列與「加入到」是各分頁自己的狀態，保留） */
  function adoptStore(theirs) {
    const keep = { cur: store.cur, target: store.target, custom: store.custom };
    const t = JSON.parse(JSON.stringify(theirs));
    for (const k of Object.keys(store)) delete store[k];
    Object.assign(store, t);
    store.target = keep.target || store.target || 'auto';
    if (!store.breath) store.breath = 8;
    if (!Array.isArray(store.custom)) store.custom = keep.custom || [];   /* 沒有 custom 欄位（舊版寫入）：保留這裡的常用自訂體式 */
    if (!store.list.length) store.list.push(tmpSeq());
    store.cur = store.list.some(q => q.id === keep.cur) ? keep.cur : store.list[0].id;
  }
  /* 三方合併：base（兩邊共同的上一版）、mine（這個分頁的記憶體）、theirs（其他分頁剛寫入的）。
     - 只有一方改過：採用改過的那一方（新增、修改、刪除都一樣）。
     - 兩邊都改了同一份序列：兩份都保留，對方的版本另存「（另一分頁版本）」。
     - 一方刪除、另一方修改：保留修改後的版本（不讓刪除吃掉別人的修改）。
     - 設定（每息秒數等）逐項比較；兩邊都改成不同的值時，以這個分頁為準（較晚寫入的一方）並提示。 */
  const sig = q => q ? JSON.stringify([q.name, q.items, q.peaks || [], q.memo || '', !!q.example, !!q._tmp]) : '';
  function merge3(base, theirs, oldWriter) {
    const B = new Map(((base && base.list) || []).map(q => [q.id, q]));
    const M = new Map(store.list.map(q => [q.id, q]));
    const T = new Map(theirs.list.map(q => [q.id, q]));
    const out = [], extra = [];
    let conflicts = 0;
    const clone = q => JSON.parse(JSON.stringify(q));
    const ids = [...theirs.list.map(q => q.id), ...store.list.map(q => q.id).filter(id => !T.has(id))];
    for (const id of ids) {
      const b = B.get(id), m = M.get(id), t = T.get(id);
      if (oldWriter) {
        /* 舊版分頁：分不出它是「真的修改」還是「開啟時的舊資料」，所以什麼都不丟 */
        const same = (x, y) => x && y && sig(x) === sig(y);
        if (m) out.push(m);                                                  /* 這個分頁的版本一律保留（不接受刪除） */
        if (!t || same(t, m) || same(t, b)) continue;                        /* 舊分頁沒有這份、內容相同、或和上一版相同（沒改）：不用再加 */
        if (!m) { out.push(clone(t)); continue; }                            /* 只有舊分頁有、而且和上一版不同：保留 */
        if ([...M.values(), ...extra].some(x => same(x, t))) continue;      /* 已經有一樣的副本 */
        const c = clone(t); c.id = newSeqId(); delete c._tmp; c.name = c.name + '（舊版分頁）';
        extra.push(c); conflicts++;                                          /* 兩邊不同：兩份都留 */
        continue;
      }
      if (m && t) {
        if (sig(m) === sig(t)) out.push(m);
        else if (b && sig(b) === sig(m)) out.push(clone(t));                 /* 只有對方改了 */
        else if (b && sig(b) === sig(t)) out.push(m);                        /* 只有這個分頁改了 */
        else {                                                               /* 兩邊都改了：兩份都留 */
          out.push(m);
          const c = clone(t); c.id = newSeqId(); delete c._tmp;
          c.name = (c.name + '（另一分頁版本）');
          extra.push(c); conflicts++;
        }
      } else if (m) {
        if (!b) out.push(m);                                                 /* 這個分頁新增的 */
        else if (sig(b) !== sig(m)) { out.push(m); conflicts++; }            /* 對方刪除、這裡修改過：保留 */
        /* 對方刪除、這裡沒改：接受刪除 */
      } else if (t) {
        if (!b) out.push(clone(t));                                          /* 對方新增的 */
        else if (sig(b) !== sig(t)) { out.push(clone(t)); conflicts++; }     /* 這裡刪除、對方修改過：保留 */
      }
    }
    store.list = out.concat(extra);
    let list = store.list;
    if (list.some(q => !(q._tmp && !q.items.length))) store.list = list = list.filter(q => !(q._tmp && !q.items.length));
    if (!list.length) list.push(tmpSeq());
    if (!list.some(q => q.id === store.cur)) store.cur = list[0].id;
    /* 設定 */
    let setConflict = false;
    const bs = base || {};
    for (const k of ['breath']) {
      const bv = bs[k], mv = store[k], tv = theirs[k];
      if (mv === tv) continue;
      if (oldWriter) { if (bv !== tv && bv !== mv) setConflict = true; continue; }   /* 舊版分頁：設定保留這個分頁的值 */
      if (bv === mv) store[k] = tv;
      else if (bv !== tv) setConflict = true;                                /* 兩邊都改：保留這個分頁的值 */
    }
    ['flowAdded', 'mixedAdded'].forEach(k => { if (theirs[k] === true) store[k] = true; });
    if (Array.isArray(theirs.seeded)) store.seeded = [...new Set((store.seeded || []).concat(theirs.seeded))].slice(0, 50);
    conflicts += mergeCustomLib(base, theirs, oldWriter);
    return { conflicts, setConflict };
  }
  /* 常用自訂體式庫的三方合併（規則和序列相同）；對方沒有 custom 欄位（舊版寫入）就保留這裡的，不當成刪除 */
  function libSig(e) { return e ? JSON.stringify([e.n, e.cat || '', e.sec || 0, e.br || 0, e.cue || '']) : ''; }
  function mergeCustomLib(base, theirs, oldWriter) {
    if (!Array.isArray(theirs.custom)) return 0;
    const cs = libSig;
    const B = new Map(((base && base.custom) || []).map(e => [e.id, e])), M = new Map((store.custom || []).map(e => [e.id, e])), T = new Map(theirs.custom.map(e => [e.id, e]));
    const out = [], extra = []; let conflicts = 0;
    const ids = [...theirs.custom.map(e => e.id), ...(store.custom || []).map(e => e.id).filter(id => !T.has(id))];
    for (const id of ids) {
      const b = B.get(id), m = M.get(id), t = T.get(id);
      if (m && t) {
        if (cs(m) === cs(t)) out.push(m);
        else if (!oldWriter && b && cs(b) === cs(m)) out.push(Object.assign({}, t));
        else if (b && cs(b) === cs(t)) out.push(m);
        else { out.push(m); if (![...M.values(), ...extra].some(x => cs(x) === cs(t))) { extra.push(Object.assign({}, t, { id: newCustomId(), n: (t.n + '（另一分頁版本）').slice(0, LIMITS.cname) })); conflicts++; } }
      } else if (m) {
        if (oldWriter || !b || cs(b) !== cs(m)) out.push(m);           /* 對方刪除、這裡沒改：接受刪除（舊版分頁的寫入不算刪除） */
      } else if (t) {
        if (!b || cs(b) !== cs(t)) out.push(Object.assign({}, t));
      }
    }
    store.custom = out.concat(extra);
    return conflicts;
  }
  function afterExternal(ab) {
    /* 其他分頁的修改不進入這個分頁的「上一步」：清空上一步／重做，避免按上一步時把別人的修改蓋掉 */
    if (hist) { hist.undo = []; hist.redo = []; histBase = histSnap(); updHistBtns(); }
    if ($('#tabCount')) $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') {
      const typing = document.activeElement && document.activeElement.id === 'seqName';
      if (typing) renderMine(); else renderBuilder();
    }
    /* 衝突用不會自動消失的提示（使用者按「知道了」才關閉），一般的同步用 toast */
    const notes = [];
    if (ab.conflicts) notes.push('另一個分頁也修改了序列：有 ' + ab.conflicts + ' 份兩邊都改過或被刪除，兩邊的版本都已保留（對方的版本名稱後面標示「另一分頁版本」）。');
    if (ab.setConflict) notes.push('另一個分頁也改了設定，這裡保留目前分頁的設定。');
    if (ab.oldWriter && !ab.conflicts) notes.push('一個舊版分頁剛剛寫入了資料；為避免覆蓋，這個分頁的資料都已保留。');
    if (notes.length) showMergeNote(notes.join(''));
    else toast(ab.adopted ? '其他分頁已更新序列，已載入最新內容' : '已合併其他分頁的修改');
  }
  /* 其他分頁寫入 localStorage 時（同一個瀏覽器） */
  window.addEventListener('storage', e => {
    if (e.key !== storeKey) return;                            /* 只處理目前帳號的 key；其他帳號、上一步紀錄不相干 */
    const ab = absorbExternal();
    if (ab.err || !ab.changed) return;
    afterExternal(ab);
    if (unsaved) persist();                                    /* 合併後的結果（包含這裡還沒存的修改）要寫回去 */
  });

  /* 儲存失敗：顯示固定的警告列（不是會消失的 toast），可以直接下載記憶體中的完整備份 */
  function errName(e) { return (e && (e.name || e.code)) || 'Error'; }
  function saveFailed(err) {
    const bar = $('#saveWarn'); if (!bar) return;
    const full = /quota/i.test(errName(err)) || (err && (err.code === 22 || err.code === 1014));
    $('#saveWarnMsg').textContent = full
      ? '儲存失敗：瀏覽器的儲存空間已滿。剛才的修改還在這個畫面，但重新整理就會消失，請先下載備份。'
      : '儲存失敗：瀏覽器不允許這個網站儲存資料（可能是隱私設定或無痕模式）。請先下載備份，避免資料遺失。';
    bar.hidden = false;
  }
  function showMergeNote(msg) {
    const box = $('#mergeNote'); if (!box) return;
    const m = $('#mergeNoteMsg');
    m.textContent = box.hidden ? msg : m.textContent + ' ' + msg;   /* 還沒關掉又有新的衝突：接在後面，不覆蓋 */
    box.hidden = false;
  }
  function saveOk() { const bar = $('#saveWarn'); if (bar) bar.hidden = true; }
  window.addEventListener('beforeunload', e => { if (unsaved) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- 版本過渡：避免新舊版本的分頁同時寫入 ----------
     hold：'' 正常；'checking' 開啟時確認其他分頁的版本（不顯示提示）；'old' 有舊版分頁；'newer' 有更新版本。
     暫停期間修改只留在記憶體（unsaved），不寫入 localStorage、不清除任何資料；可以隨時下載備份。
     確認舊版分頁都關閉後，自動和其他分頁的修改合併再寫入。 */
  var hold = '', holdOld = 0, swPeers = false, peerChecking = false;
  function setHold(kind, n) {
    if (hold === 'newer' && kind !== 'newer') return;           /* 更新版本的提示優先，直到重新整理 */
    hold = kind; if (kind === 'old') holdOld = n || holdOld; renderHold();
  }
  function releaseHold() {
    if (!hold || hold === 'newer') return;
    hold = ''; holdOld = 0; renderHold();
    if (unsaved) persist();
  }
  function renderHold() {
    const box = $('#holdNote'); if (!box) return;
    if (!hold || hold === 'checking') { box.hidden = true; return; }
    const pending = unsaved ? '你在這個分頁的修改都還在畫面上，但還沒有存到瀏覽器；' : '';
    $('#holdMsg').textContent = hold === 'newer'
      ? '網站已有新版本（可能在另一個分頁開啟）。為了避免新舊版本互相覆蓋，這個分頁已暫停儲存。' + pending + '請先下載備份，再重新整理這個分頁。'
      : '偵測到' + (holdOld ? ' ' + holdOld + ' 個' : '有') + '分頁還開著舊版網站。舊版沒有多分頁合併，為了避免互相覆蓋，這個分頁先暫停儲存。' + pending +
        '請把其他分頁重新整理或關閉（舊分頁裡的修改都已存在瀏覽器，不會遺失）。' + (swPeers ? '確認舊分頁都關閉後會自動儲存。' : '');
    $('#holdReload').hidden = hold !== 'newer';
    $('#holdCheck').hidden = hold !== 'old';
    $('#holdCheck').textContent = swPeers ? '重新檢查' : '我已關閉舊分頁，繼續儲存';
    box.hidden = false;
  }
  const holdText = () => hold === 'newer' ? '網站已有新版本，請重新整理後再匯入' : '還有舊版分頁開著，請先關閉或重新整理其他分頁再匯入';
  $('#holdDl').addEventListener('click', backupAll);
  $('#holdReload').addEventListener('click', () => location.reload());   /* 有未儲存修改時，瀏覽器會先詢問是否離開 */
  $('#holdCheck').addEventListener('click', () => { if (swPeers) checkPeers(false); else releaseHold(); });

  /* 透過 Service Worker 詢問其他分頁的版本：SW 會傳 ping 給同網站的每個分頁，1.2 起的分頁回覆自己的世代；舊版分頁不會回覆 */
  const swAsks = new Map();
  function swAsk(ms) {
    return new Promise(res => {
      const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (!c) { res(null); return; }
      const id = Math.random().toString(36).slice(2);
      const t = setTimeout(() => { swAsks.delete(id); res(null); }, ms || 2500);
      swAsks.set(id, r => { clearTimeout(t); swAsks.delete(id); res(r); });
      try { c.postMessage({ type: 'who', id, gen: APP_GEN }); } catch (e) { clearTimeout(t); swAsks.delete(id); res(null); }
    });
  }
  function onSwMessage(e) {
    const d = e.data || {};
    if (d.type === 'ping') {
      try { e.source && e.source.postMessage({ type: 'pong', nonce: d.nonce, gen: APP_GEN }); } catch (er) { /* */ }
      if (+d.gen > APP_GEN) setHold('newer');                   /* 更新版本的分頁在詢問：這個分頁比較舊 */
    } else if (d.type === 'who-result' && swAsks.has(d.id)) swAsks.get(d.id)(d);
  }
  const waitCtl = ms => new Promise(res => { const t = setTimeout(res, ms); navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); res(); }, { once: true }); });
  async function checkPeers(initial) {
    if (peerChecking) return; peerChecking = true;
    try {
      let r = await swAsk(2000);
      if (!r && initial) { await waitCtl(8000); r = await swAsk(2000); }     /* 第一次升級：舊版 SW 不會回答，等新版 SW 接手 */
      if (!r) { swPeers = false; if (hold === 'checking') releaseHold(); renderHold(); return; }   /* 無法確認：只靠寫入標記偵測 */
      swPeers = true;
      const older = r.tabs.filter(t => t.gen < APP_GEN).length;
      if (+r.swGen > APP_GEN || r.tabs.some(t => t.gen > APP_GEN)) setHold('newer');
      else if (older) setHold('old', older);
      else releaseHold();
    } finally { peerChecking = false; }
  }
  function initPeerGuard() {
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    navigator.serviceWorker.startMessages();
    setInterval(() => { if (document.visibilityState === 'visible' && (hold === 'old' || !hold)) checkPeers(false); }, 5000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkPeers(false); });
    /* 之後的版本更新：新版 SW 接手時詢問它的版本，比這個分頁新就顯示更新提示並暫停儲存 */
    navigator.serviceWorker.addEventListener('controllerchange', () => { setTimeout(() => { if (!peerChecking) checkPeers(false); }, 300); });
  }

  /* ---------- undo / redo (whole sequence list, per device) ---------- */
  var HIST_KEY = 'yoga-anatomy-history', HIST_MAX = 30;
  const histKey = () => storeKey === KEY ? HIST_KEY : HIST_KEY + '-' + storeKey.slice(15);
  var hist = null, histBase = null, histMute = false;
  function initHist() {
    hist = { undo: [], redo: [], t: 0 };
    try { const h = JSON.parse(localStorage.getItem(histKey())); if (h && Array.isArray(h.undo) && Array.isArray(h.redo)) { hist.undo = h.undo.slice(-HIST_MAX); hist.redo = h.redo.slice(-HIST_MAX); } } catch (e) { /* */ }
    histBase = histSnap();
    updHistBtns();
  }
  function persistHist() { try { localStorage.setItem(histKey(), JSON.stringify({ undo: hist.undo, redo: hist.redo })); } catch (e) { /* storage full: keep in memory */ } }
  function recordHist() {
    if (!hist || histMute) return;
    const now = histSnap();
    if (now === histBase) return;
    const t = Date.now();
    if (t - hist.t > 800 || !hist.undo.length) { hist.undo.push(histBase); if (hist.undo.length > HIST_MAX) hist.undo.shift(); }
    hist.redo = []; hist.t = t; histBase = now;
    persistHist(); updHistBtns();
  }
  function updHistBtns() {
    const u = $('#undoBtn'), r = $('#redoBtn'); if (!u || !hist) return;
    u.disabled = !hist.undo.length; r.disabled = !hist.redo.length;
    const du = $('#dockUndo'), dr = $('#dockRedo'); if (du) { du.disabled = u.disabled; dr.disabled = r.disabled; }
  }
  /* 上一步的快照：序列＋常用自訂體式庫（舊版紀錄只有序列陣列，也可以讀） */
  function histSnap() { return JSON.stringify({ l: store.list, c: store.custom || [] }); }
  function setList(json, msg) {
    const d = JSON.parse(json);
    const next = Array.isArray(d) ? d : d.l;
    if (!Array.isArray(next)) return false;
    /* 上一步／重做也不能讓資料超過上限 */
    if (next.some(q => q.items.length > LIMITS.items)) { toast('這一步的序列超過上限，無法回復'); return false; }
    const before = new Set(store.list.map(q => q.id));
    store.list = next;
    if (!Array.isArray(d) && Array.isArray(d.c)) store.custom = d.c;
    const back = store.list.find(q => !before.has(q.id));
    if (back) store.cur = back.id;
    else if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    histMute = true; histBase = json; save(); histMute = false;
    hist.t = 0; persistHist(); updHistBtns();
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') renderBuilder();
    toast(msg);
    return true;
  }
  function undo() { if (!hist || !hist.undo.length) return; const cur0 = histSnap(), j = hist.undo.pop(); if (setList(j, '已回到上一步')) hist.redo.push(cur0); else hist.undo.push(j); persistHist(); updHistBtns(); }
  function redo() { if (!hist || !hist.redo.length) return; const cur0 = histSnap(), j = hist.redo.pop(); if (setList(j, '已重做下一步')) hist.undo.push(cur0); else hist.redo.push(j); persistHist(); updHistBtns(); }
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
    persist();
    if (hist) histBase = histSnap();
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
  /* 備份一律從記憶體中的 store 產生（就算儲存失敗，也能下載到畫面上最新的完整資料） */
  function backupData() {
    const list = store.list.filter(q => !(q._tmp && !q.items.length)).map(q => { const c = JSON.parse(JSON.stringify(q)); delete c._tmp; return c; });
    return { app: 'yoga-anatomy', format: 1, exportedAt: new Date().toISOString(), settings: { breath: store.breath || 8, target: store.target || 'auto' }, sequences: list,
      custom: JSON.parse(JSON.stringify(store.custom || [])) };   /* 常用自訂體式庫（私人資料，只放在使用者自己的備份檔） */
  }
  /* 下載備份。一般只有一個檔案；萬一超過匯入上限，就自動拆成幾個檔案（每個都是完整、可單獨匯入的備份），
     依序匯入就能分批還原，不必先刪除任何序列。 */
  function backupParts(d) {
    const whole = JSON.stringify(d, null, 2);
    if (byteSize(whole) <= LIMITS.importBytes) return [d];
    const parts = []; let cur0 = [], size = 4096;
    for (const q of d.sequences) {
      const sz = byteSize(JSON.stringify(q, null, 2)) + 16;
      if (cur0.length && size + sz > LIMITS.importBytes * 0.9) { parts.push(cur0); cur0 = []; size = 4096; }
      cur0.push(q); size += sz;
    }
    if (cur0.length) parts.push(cur0);
    return parts.map((list, i) => Object.assign({}, d, { part: i + 1, parts: parts.length, sequences: list }));
  }
  function backupAll() {
    const parts = backupParts(backupData());
    const n = parts.reduce((a, p) => a + p.sequences.length, 0);
    parts.forEach((p, i) => downloadJSON('瑜伽序列備份-' + today() + (parts.length > 1 ? '-第' + (i + 1) + '之' + parts.length + '份' : '') + '.json', p));
    toast(parts.length > 1
      ? '資料較多，已分成 ' + parts.length + ' 個備份檔（共 ' + n + ' 份序列），還原時依序匯入即可'
      : '已下載 ' + n + ' 份序列的備份檔');
  }
  /* 把外來的序列併入目前的序列（同 id 同內容略過；同 id 不同內容另存一份）。
     全部在副本上完成並檢查：超過上限或寫入失敗時，記憶體和 localStorage 都維持原狀。
     回傳 { n: 加入幾份, err: 失敗原因 }。opts.settings：備份檔裡的設定（沒有就保留目前設定） */
  function mergeSeqs(incoming, suffix, opts) {
    if (hold) return { n: 0, err: holdText() };
    const bad = checkIncoming(incoming);
    if (bad) return { n: 0, err: bad };
    /* 先吸收其他分頁剛寫入的修改，避免以舊資料為基礎寫回去 */
    const ab = absorbExternal();
    if (ab.err) return { n: 0, err: storageErrText(ab.err) };
    if (ab.changed) afterExternal(ab);
    const list = JSON.parse(JSON.stringify(store.list));
    let n = 0;
    for (const raw of incoming || []) {
      if (!raw || !Array.isArray(raw.items)) continue;
      const g = sanitizeSeq(raw, false); if (!g) continue;
      delete g.example; delete g._tmp;
      const ex = list.find(x => x.id === g.id);
      if (ex && seqHash(ex) === seqHash(g)) continue;
      if (ex) { g.id = newSeqId(); g.name = (g.name + suffix).slice(0, LIMITS.name); }
      if (ex && list.some(x => seqHash(x) === seqHash(g))) continue;   /* 同樣內容的副本已經存在：重複匯入不再多存一份 */
      list.push(g); n++;
    }
    const st = opts && opts.settings;
    const set = {};
    if (st && typeof st === 'object') {
      if (st.breath !== undefined) set.breath = clampInt(st.breath, 3, 20, store.breath || 8);
      if (st.target === 'auto' || own(MOD, st.target)) set.target = st.target;
    }
    /* 常用自訂體式：備份裡有才合併（同樣內容略過，同 id 不同內容另存）；舊備份沒有 custom 欄位就保留現有的 */
    const cbad = checkCustomLib(opts && opts.custom);
    if (cbad) return { n: 0, err: cbad };
    const lib = JSON.parse(JSON.stringify(store.custom || []));
    let addC = 0;
    for (const raw of (opts && Array.isArray(opts.custom)) ? opts.custom : []) {
      const e = sanitizeLibEntry(raw); if (!e) continue;
      if (lib.some(x => libSig(x) === libSig(e))) continue;
      if (lib.some(x => x.id === e.id)) e.id = newCustomId();
      lib.push(e); addC++;
    }
    if (lib.length > LIMITS.custom) return { n: 0, err: '常用自訂體式會超過 ' + LIMITS.custom + ' 個的上限，沒有匯入任何資料' };
    if (!n && !Object.keys(set).length && !addC) return { n: 0 };
    const kept = list.filter(q => !(q._tmp && !q.items.length));
    const cand = Object.assign(JSON.parse(JSON.stringify(store)), set, { list: kept.length ? kept : list, custom: lib });
    if (!cand.list.some(q => q.id === cand.cur)) cand.cur = cand.list[0].id;
    const w = writeNow(cand);
    if (!w.ok) return { n: 0, err: storageErrText(w.err) + '，沒有匯入任何序列，原本的序列不受影響' };
    for (const k of Object.keys(store)) delete store[k];
    Object.assign(store, cand);
    unsaved = false; saveOk(); recordHist(); cloudSave(); if (supa) supa.changed();
    if (lastTab === 'builder') renderBuilder();
    $('#tabCount').textContent = cur().items.length;
    return { n, c: addC };
  }
  function storageErrText(e) { return /quota/i.test(errName(e)) ? '瀏覽器儲存空間不足' : '瀏覽器不允許儲存資料'; }

  /* ---------- 舊版 GitHub Gist 同步：已移除 ----------
     品牌網址從來沒有提供輸入 GitHub token 的地方，這段功能已無用途。
     若這個網址下殘留舊的 token 或 Gist 編號，開啟網站時直接從這台裝置刪除，不再連線 GitHub。 */
  function cleanupLegacyGh() { ['yoga-anatomy-gh-token', 'yoga-anatomy-gh-gist'].forEach(k => lsSet(k, '')); }

  /* ---------- Supabase：Google 登入，跨裝置同步（只在 GitHub Pages 版執行） ---------- */
  function switchStore(key) {
    const target = store.target;
    /* 舊帳號還有沒寫入的修改：切換前先同步寫一次（寫不進去就留下警告列，資料仍可下載備份） */
    if (unsaved && key !== storeKey) commitStore();
    keyGen++;                                                   /* 舊 key 的寫入請求全部作廢 */
    storeKey = key;
    const rr = readRaw(key);
    lastSeen = rr.err ? null : rr.raw; baseStore = lastSeen == null ? null : parseStore(lastSeen, key);
    unsaved = false;
    const s = loadKey(key, key === KEY);
    for (const k of Object.keys(store)) delete store[k];
    Object.assign(store, s || { list: [], breath: 8 });
    store.target = store.target || target || 'auto';
    if (!store.breath) store.breath = 8;
    if (!store.list.length) store.list.push(tmpSeq());
    if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    persist();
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
    persist();
    if (hist) histBase = histSnap();           // 雲端來的變更不進入上一步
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
      '<details class="fold acct-priv"><summary>隱私權說明與資料管理</summary>' +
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
        if (keep.length) { const r = await withLock(storeKey, () => mergeSeqs(keep, '（原帳號副本）')); if (r.err) toast('副本沒有存下來：' + r.err); }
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
      setSettings: s => { if (s.breath) store.breath = s.breath; store.seeded = s.seeded || []; persist(); },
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
      const src = e.source;
      const finish = (ok, n, why) => {
        try { src.postMessage({ type: 'bindu-move-done', app: 'yoga-anatomy', ok, count: n }, OLD_ORIGIN); } catch (er) { /* */ }
        toast(ok ? (n ? '已從舊網址搬來 ' + n + ' 份序列' : '舊網址的序列這裡都已經有了') : (why ? '沒有匯入：' + why : '搬家資料格式不正確，沒有匯入'));
        try { history.replaceState(null, '', location.pathname + location.search + '#builder'); } catch (er) { /* */ }
        route();
      };
      let size = Infinity; try { size = byteSize(JSON.stringify(d.sequences || [])); } catch (er) { /* */ }
      if (!Array.isArray(d.sequences) || size > LIMITS.importBytes) { finish(false, 0); return; }
      withLock(storeKey, () => mergeSeqs(d.sequences, '（舊網址）')).then(r => finish(!r.err, r.n, r.err), () => finish(false, 0));
    });
    try { window.opener.postMessage({ type: 'bindu-move-ready', app: 'yoga-anatomy' }, OLD_ORIGIN); } catch (e) { /* */ }
  }

  function registerSW() {
    if (!('serviceWorker' in navigator) || window.claude) return;
    if (!/github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) return;
    initPeerGuard();
    navigator.serviceWorker.register('sw.js').then(() => {
      /* 開啟時先確認沒有舊版分頁再開始儲存（通常不到 1 秒；第一次升級時最多約 12 秒），期間的修改留在記憶體 */
      if (!hold) setHold('checking');
      checkPeers(true);
    }).catch(() => { /* 不影響使用；沒有 SW 時只靠寫入標記偵測舊版分頁 */ });
  }

  /* ---------- 分享網址（與梵文測驗相同的操作方式） ----------
     一律分享固定的正式網址 SITE_URL，不使用 location.href，
     所以不會帶到登入資訊、網址參數或任何使用者資料。
     QR code 在建置時由 tools/stamp.py 在本機產生（不連任何外部服務）。 */
  function initShare() {
    const sheet = $('#shareSheet'); if (!sheet) return;
    const url = SITE_URL;
    const SHARE = { title: 'Yoga Planner｜瑜伽序列編排與學習｜Bindu Yoga・一點瑜伽', text: 'Bindu Yoga・一點瑜伽｜Yoga Planner 瑜伽序列編排與學習\nA little practice, a lifetime of change.', url };
    /* 單一檔案版（Claude Artifact、本機預覽）旁邊沒有 qr.png，就不顯示下載 */
    if (!document.querySelector('script[src="app.js"], script[src^="app.js?"]')) { $('#shareDl').hidden = true; $('#shareRow').classList.add('no-dl'); }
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
  /* 自訂體式：有停留秒數就用秒數，否則用呼吸次數（沒填以 5 次估算）；兩者不相加。每個動作和內建體式一樣另加 3 秒轉換 */
  const stepDur = s => isC(s) ? (s.sec || (s.br || CUSTOM_DEFAULT_BR) * breathSec()) : (s.bt && s.br === 1) ? breathSec() / 2 : s.br * breathSec();
  const customTime = it => it.sec ? (it.sec >= 60 && it.sec % 60 === 0 ? it.sec / 60 + ' 分鐘' : it.sec + ' 秒') : it.br ? it.br + ' 息' : '約 ' + CUSTOM_DEFAULT_BR + ' 息（未設定）';
  const itemDur = it => (stepDur(it) + (it.bt ? 0 : 3)) * (it.reps || 1);
  function fmtMin(sec) { const m = Math.round(sec / 60); return m < 1 ? '不到 1 分鐘' : '約 ' + m + ' 分鐘'; }

  /* ---------- tabs & routing ---------- */
  let lastTab = null;   /* 目前顯示的分頁；沒有指定分頁時預設是「我的序列」 */
  const rendered = {};
  function showTab(t) {
    lastTab = t;
    for (const name of ['poses', 'ashtanga', 'builder', 'breath']) $('#v-' + name).hidden = name !== t;
    document.querySelectorAll('.tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.tab === t ? 'page' : 'false'));
    if (t === 'poses' && !rendered.poses) { renderPoses(); rendered.poses = 1; }
    if (t === 'ashtanga') renderAsh();
    if (t === 'builder') renderBuilder();
    if (t === 'breath' && !rendered.breath) { renderBreath(); rendered.breath = 1; }
    if (t !== 'builder') closeLibSheet(false);
    updDock();
  }
  /* 網址 # 後面的內容可能被竄改或編碼不完整（例如 #%E0%A4）：解碼失敗就當作空字串，回到首頁分頁 */
  function safeHash(h) { try { return decodeURIComponent(h); } catch (e) { return ''; } }
  function route() {
    const h = safeHash(location.hash.slice(1)) || 'builder';
    if (h.indexOf('pose-') === 0) {
      const id = h.slice(5);
      if (!POSE[id]) { location.hash = '#poses'; return; }
      showTab(lastTab || 'poses'); openDetail(id); return;   /* 直接開體式連結：關閉後回到體式圖譜 */
    }
    hideDetail();
    showTab(['poses', 'ashtanga', 'builder', 'breath'].includes(h) ? h : 'builder');
  }
  window.addEventListener('hashchange', route);

  /* ---------- pose grid ---------- */
  const filt = { cat: '', reg: '', q: '' };
  function renderPoses() {
    $('#catChips').innerHTML = '<span class="filter-lbl" aria-hidden="true">體式類型</span><button class="chip" type="button" data-cat="" aria-pressed="true">全部</button>' +
      Object.keys(CATS).map(k => '<button class="chip" type="button" data-cat="' + k + '" aria-pressed="false">' + CATS[k] + '</button>').join('');
    $('#reg').innerHTML = '<option value="">練到的部位：全部</option>' + Object.keys(REGIONS).map(k => '<option value="' + k + '">練到' + REGIONS[k] + '</option>').join('');
    $('#poseGrid').innerHTML = POSES.map(p =>
      '<article class="card" data-id="' + p.id + '" data-cat="' + p.cat + '" data-reg="' + regionsOf(p).join(' ') + '" data-q="' + esc((p.zh + ' ' + p.sk + ' ' + p.en).toLowerCase()) + '">' +
      '<button class="card-open" type="button" data-open="' + p.id + '"><span class="thumb">' + fig(p.id, 'card') + '</span>' +
      '<span class="meta"><span class="cat-tag">' + CATS[p.cat] + '</span><strong>' + esc(p.zh) + '</strong><span class="sk">' + esc(p.sk) + '</span></span></button>' +
      '<button class="add" type="button" data-add="' + p.id + '" aria-label="把' + esc(p.zh) + '加入我的序列" title="加入我的序列">＋</button></article>').join('');
  }
  function applyFilter() {
    let n = 0;
    document.querySelectorAll('#poseGrid .card').forEach(c => {
      const ok = (!filt.cat || c.dataset.cat === filt.cat) && (!filt.reg || c.dataset.reg.split(' ').includes(filt.reg)) && (!filt.q || poseScore(POSE[c.dataset.id], filt.q) >= 0);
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
  $('#q').addEventListener('input', e => { filt.q = normQ(e.target.value.trim()); applyFilter(); });

  /* ---------- detail ---------- */
  const detail = $('#detail');
  let detailReturnFocus = null;
  function openDetail(id) {
    const p = POSE[id];
    const i = POSES.indexOf(p);
    const prev = POSES[(i - 1 + POSES.length) % POSES.length].id, next = POSES[(i + 1) % POSES.length].id;
    const groups = { s: [], c: [], t: [] };
    for (const k in p.roles) for (const r of (p.multi && p.multi[k]) || [p.roles[k]]) groups[r].push(k);
    const multiKeys = Object.keys(p.multi || {});
    const mus = ['s', 'c', 't'].filter(r => groups[r].length).map(r =>
      '<div class="mrow"><span><i class="sw ' + r + '"></i>' + ROLE_TXT[r] + '</span><div class="mchips">' +
      groups[r].map(k => '<button class="mchip ' + r + '" type="button" data-m="' + k + '">' + MUSCLES[k].zh + '</button>').join('') + '</div></div>').join('') +
      (multiKeys.length ? '<p class="multi-note">' + multiKeys.map(k => MUSCLES[k].zh).join('、') + '同時列在兩種作用（例如左右兩側或動作不同階段作用不同）；圖上只能以其中一種顏色顯示，左右側的分別尚未查證。</p>' : '');
    if (!detail.hidden) { /* navigating between poses */ } else detailReturnFocus = document.activeElement;
    detail.innerHTML =
      '<div class="ov-bar"><button class="btn ghost" type="button" data-close>← 返回</button>' +
      '<div style="display:flex;gap:6px"><button class="btn ghost" type="button" data-open="' + prev + '">‹ 上一個</button><button class="btn ghost" type="button" data-open="' + next + '">下一個 ›</button></div></div>' +
      '<div class="detail">' +
      '<div class="d-info d-head"><div class="eyebrow">' + CATS[p.cat] + '</div><h2 id="dTitle">' + esc(p.zh) + '</h2><div class="sk">' + esc(p.sk) + '</div><div class="en">' + esc(p.en) + '</div>' +
      '<div class="tags"><span class="tag">建議停留 ' + p.br + ' 次呼吸</span>' + regionsOf(p).map(r => '<span class="tag">' + REGIONS[r] + '</span>').join('') + '</div></div>' +
      /* 主要作用肌群放在解剖圖上方：手機上可以同時看到肌肉名稱與圖，點名稱就會在圖上標出 */
      '<div class="d-info d-mus"><h3>主要作用肌群</h3>' + (POSE_PENDING.has(id) ? '<p class="pending-note">' + (p.ang ? '這個體式的肌肉作用待補充：圖只表示姿勢，肌肉全部以中性色顯示（不自行推測肌肉作用）。' : '這個體式的肌肉作用與解剖圖待補充（目前只收錄名稱與基本動作說明，不自行推測）。') + '</p>' : mus ? '<div class="mgroup">' + mus + '</div>' : '<p style="color:var(--muted);margin:0">這個體式以全身放鬆為主，沒有特定的作用肌群。</p>') + '</div>' +
      '<div class="d-fig"><div class="plate-big" id="bigPlate">' + fig(id, 'big') +
      (p.ang ? '<div class="plate-cap"><span>' + (REP_FIG.has(id) ? '代表圖（整組動作以一張圖表示）・' : '') + (VIEW_TXT[p.ang.v] || '側面視角') + '・顏色較深的肢體在遠側・虛線為深層肌' + (p.ang.pending ? '・肌肉作用待補充，圖只表示姿勢' : '') + '</span><span>指向肌肉可看名稱</span></div>'
        : '<div class="plate-cap"><span>解剖圖待補充：目前只收錄名稱與基本動作說明</span></div>') + '</div>' +
      '<div class="legend" style="margin-top:10px"><span><i class="sw s"></i>伸展</span><span><i class="sw c"></i>收縮・強化</span><span><i class="sw t"></i>穩定</span></div>' +
      (SUN_STEPS[id] ? '<h3>動作分解（' + SUN_STEPS[id].length + ' 個動作・一個動作配合一次呼吸）</h3>' + sunStrip(id) : '') + '</div>' +
      '<div class="d-info d-rest"><h3>對身體的益處</h3><ul class="ben">' + p.ben.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>' +
      '<h3>注意事項</h3><div class="caution">' + esc(p.cau) + '</div>' +
      '<div class="d-actions"><button class="btn primary" type="button" data-add="' + id + '">＋ 加入我的序列</button></div></div></div>';
    detail.hidden = false; detail.scrollTop = 0;
    $('#toTop').hidden = true;                                  /* 體式詳細頁有自己的捲動，不顯示回到頂部 */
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
    const id = safeHash(location.hash.slice(6));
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
    return '<details class="fold chant"' + (opts.open ? ' open' : '') + '><summary><span class="ch-t">' + esc(c.zh) + '</span><span class="ch-sk">' + esc(c.sk) + '</span>' +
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
    const flat = flattenSeq(seq), st = seqStats(flat), nUnset = flat.filter(x => x.unset).length;
    let n = 0;
    const secs = seq.sections.map((sec, si) => {
      const rows = sec.items.map(it => {
        n++;
        const p = POSE[it.id];
        const label = esc(p.zh) + (it.v ? ' ' + esc(it.v) : '') + (it.sd ? '（' + it.sd + '）' : '');
        const right = [];
        if (it.bt) right.push('<span class="pill ' + (it.bt === '吸' ? 'in' : 'ex') + '">' + it.bt + '</span>' + (it.br > 1 ? ' <span>' + it.br + ' 息</span>' : ''));
        else right.push(it.unset
          ? '<span class="unset" title="教材沒有指定呼吸數；預估時間以 ' + p.br + ' 次呼吸估算">呼吸數未指定' + (it.side ? '・左右' : '') + (it.reps ? ' ×' + it.reps : '') + '</span>'
          : '<span>' + (it.br != null ? it.br : p.br) + ' 次呼吸' + (it.side ? '・左右' : '') + (it.reps ? ' ×' + it.reps : '') + '</span>');
        const rep = isRepFig(it.id, it.v) ? '<span class="rep" title="這個步驟沿用體式的代表圖，不是這個變化專屬的圖">代表圖</span>' : '';
        const row = '<button class="step" type="button" data-open="' + it.id + '"><span class="n">' + n + '</span><span class="mini' + (it.sd === '左' ? ' mir' : '') + '">' + fig(it.id, 'mini', it.v) + '</span>' +
          '<span class="nm"><strong>' + label + '</strong><span class="sk">' + esc(p.sk) + rep + '</span></span><span class="rt">' + right.join('') + '</span></button>';
        return SUN_STEPS[it.id] ? '<div class="sun-block">' + row +
          fold('sun:' + ashSel + ':' + n, '動作分解（' + SUN_STEPS[it.id].length + ' 個動作・一個動作一次呼吸）', sunStrip(it.id), false, 'sun-fold') + '</div>' : row;
      }).join('');
      return fold('ash:' + ashSel + ':' + si, '<h3>' + sec.title + '</h3>' + (sec.group ? '<span>重複 ' + sec.reps + ' 輪</span>' : '<span>' + sec.items.length + ' 項</span>'),
        '<div class="steps">' + rows + '</div>', true, 'sec-fold');
    }).join('');
    $('#seqView').innerHTML =
      '<div class="seq-head"><div><h2 style="font-size:24px">' + seq.name + '</h2><p>' + seq.blurb + '</p>' +
      '<div class="seq-stats"><span>步驟 <b>' + st.n + '</b></span><span>不同體式 <b>' + st.uniq + '</b></span><span>預估時間 <b>' + fmtMin(st.sec) + '</b>（每息 ' + breathSec() + ' 秒）</span></div>' +
      (nUnset ? '<p class="unset-note">有 ' + nUnset + ' 個步驟教材沒有指定呼吸數（標示「呼吸數未指定」），預估時間以系統預設的呼吸數估算，不是教材指定的時間。</p>' : '') + '</div>' +
      '<div class="seq-actions"><button class="btn" type="button" id="ashCopy">複製到我的序列</button></div></div>' +
      '<div class="ash-chant">' + chantHTML(CHANT['ashtanga-open'], { add: false }) + '</div>' +
      secs + '<div class="ash-chant">' + chantHTML(CHANT['ashtanga-close'], { add: false }) + '</div>' +
      (seq.note ? '<p class="note">' + seq.note + '</p>' : '') +
      '<p class="note">每個體式停留 5 次呼吸，結束體式停留 10 次呼吸。點任一列可查看解剖圖。</p>' +
      '';
  }
  $('#seqSwitch').addEventListener('click', e => { const b = e.target.closest('[data-seq]'); if (b) { ashSel = b.dataset.seq; renderAsh(); } });
  $('#seqView').addEventListener('click', e => {
    const seq = SEQUENCES[ashSel];
    if (e.target.closest('#ashCopy')) {
      const items = flattenSeq(seq).map(s => {
        const note = [s.v, s.sd && s.sd + '側', s.bt && s.bt + '氣', s.unset && '呼吸數未指定（以預設估算）'].filter(Boolean).join(' ').slice(0, 60);
        const o = { id: s.id, br: s.br, mod: modForSection(s.sec || '') }; if (note) o.note = note; if (s.bt) o.bt = s.bt; return o;
      });
      items.unshift({ id: 'sukhasana', br: 4, mod: 'open', note: '阿斯坦加開課頌 Vande Gurūṇāṁ' });
      items.push({ id: 'sukhasana', br: 4, mod: 'rest', note: '阿斯坦加閉課頌 Maṅgala Mantra' });
      if (!createSeq(seq.code + ' ' + seq.name + '（副本）', items)) return;
      cur().memo = chantText(CHANT['ashtanga-open']) + '\n\n' + chantText(CHANT['ashtanga-close']); save();
      location.hash = '#builder';
      toast('已複製成「' + cur().name + '」，可以自由修改');
    }
  });

  /* ---------- breath & chant tab ---------- */
  /* ---------- 呼吸法（v1.3）：依練習目的分類，每個分類與每個呼吸法都可以獨立收合；注意事項一直顯示 ---------- */
  const BR_COLOR = { in: 'in', hi: 'hold', ex: 'ex', ho: 'hold' };
  /* 呼吸比例的視覺區塊：寬度依秒數等比例；文字一定同時寫出（不只靠顏色） */
  function ratioBar(r) {
    const tot = r.reduce((a, x) => a + x[1], 0);
    return '<div class="rb" role="img" aria-label="呼吸比例：' + esc(r.map(x => BREATH_PART[x[0]] + ' ' + x[1]).join('、')) + '">' +
      r.map(x => '<span class="rb-seg rb-' + BR_COLOR[x[0]] + '" style="flex-grow:' + x[1] + '"><b>' + esc(BREATH_PART[x[0]]) + '</b> ' + x[1] + '</span>').join('') +
      '</div><div class="rb-note">每輪約 ' + tot + ' 秒' + (tot ? '，1 分鐘約 ' + Math.floor(60 / tot * 10) / 10 + ' 輪' : '') + '</div>';
  }
  const ratioTxt = r => r.map(x => BREATH_PART[x[0]].replace(/（.*）/, '') + ' ' + x[1]).join('・');
  const refTag = refs => refs && refs.length ? '<span class="br-ref">（參考：' + refs.map(id => esc(REFS[id].t.split('.')[0].split(',')[0].replace(/ et al$/, '') + (REFS[id].t.match(/(19|20)\d\d/) || [''])[0])).join('；') + '，見頁尾）</span>' : '';
  const BR_MINS = [1, 2, 3, 5, 6, 10, 15];
  function breathCard(p) {
    const lvl = '<span class="br-lvl br-lvl-' + p.lvl + '">' + BREATH_LVL[p.lvl] + '</span>';
    const sum = '<span class="br-sum"><span class="br-nm">' + esc(p.zh) + '</span><span class="sk">' + esc(p.sk) + '</span></span>' + lvl;
    const list = (t, arr) => arr.length ? '<h4>' + t + '</h4><ul class="ben">' + arr.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
    const body =
      '<div class="caution">' + esc(p.cau) + '</div>' +
      (p.info ? '<p class="br-info">' + esc(p.info) + '</p>' : '') +
      (p.ratio ? '<h4>呼吸比例</h4>' + ratioBar(p.ratio) : '') + (p.ratioNote ? '<p class="br-rn">' + esc(p.ratioNote) + '（比例與時間是教學上的建議，不是唯一正確的方式）</p>' : '') +
      '<h4>' + (p.add ? '練習方法' : '內容介紹') + '</h4><ol>' + p.how.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
      p.vars.map((v, vi) => fold('brv:' + p.id + ':' + vi, '變化：' + esc(v.t), (v.ratio ? ratioBar(v.ratio) : '') + '<ul class="ben">' + v.how.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>', false, 'br-var')).join('') +
      list('傳統說法', p.trad) + list('練習感受', p.feel) +
      (p.sci.length ? '<h4>科學研究</h4><ul class="ben">' + p.sci.map(x => '<li>' + esc(x.t) + refTag(x.refs) + '</li>').join('') + '</ul>' : '') +
      (p.add ? '<div class="ch-act br-add"><label class="br-min">練習時間 <select class="field" data-brmin="' + p.id + '" aria-label="' + esc(p.zh) + '的練習時間">' +
        [...new Set(BR_MINS.concat(p.min))].sort((a, b) => a - b).map(m => '<option value="' + m + '"' + (m === p.min ? ' selected' : '') + '>' + m + ' 分鐘</option>').join('') +
        '</select></label><button class="btn" type="button" data-pran="' + p.id + '">＋ 加入我的序列</button></div>'
        : '<p class="br-info">這是知識介紹，沒有「加入我的序列」。</p>');
    return '<article class="brc" data-br="' + p.id + '">' + fold('br:' + p.id, sum, body, false, 'br-item') + '</article>';
  }
  function renderBreath() {
    $('#chantList').innerHTML = CHANTS.map(c => chantHTML(c)).join('');
    const order = { beg: 0, mid: 1, adv: 2 };
    $('#brList').innerHTML = BREATH_GROUPS.map((g, gi) => {
      const items = PRANAYAMA.filter(p => p.grp === g.k).sort((a, b) => order[a.lvl] - order[b.lvl]);
      return fold('brg:' + g.k, '<span class="br-gt">' + esc(g.t) + '</span><span class="br-gc">' + items.length + ' 項</span>',
        '<p class="br-gd">' + esc(g.d) + '</p>' + items.map(breathCard).join(''), gi === 0, 'br-grp');
    }).join('');
  }
  $('#v-breath').addEventListener('click', e => {
    const c = e.target.closest('[data-chant]');
    if (c) { const ch = CHANT[c.dataset.chant]; addToSeq('sukhasana', c.dataset.mod || (ch.when === 'open' ? 'open' : 'rest'), { br: 4, note: ch.zh + '・' + ch.sk }); return; }
    const p = e.target.closest('[data-pran]');
    if (p) {
      /* 以使用者選的「練習總時間」為準（存成秒數），不依每息秒數換算呼吸次數；
         固定比例的呼吸法在備註寫出每輪秒數與大約輪數，避免把時間誤認為實際輪數 */
      const pr = PRANAYAMA.find(x => x.id === p.dataset.pran); if (!pr || !pr.add) return;
      const sel = $('#brList [data-brmin="' + pr.id + '"]'), mins = clampInt(sel ? sel.value : pr.min, 1, 15, pr.min || 3);
      const sec = mins * 60;
      const cyc = pr.ratio ? pr.ratio.reduce((a, x) => a + x[1], 0) : 0;
      const cue = (pr.ratio ? ratioTxt(pr.ratio) + '（每輪 ' + cyc + ' 秒，' + mins + ' 分鐘約 ' + Math.floor(sec / cyc) + ' 輪）' : (pr.ratioNote || '')) + '。' + BREATH_LVL[pr.lvl] + '。';
      addCustomToSeq({ n: pr.zh, src: 'breath', cue, sec }, { mod: pr.when === 'close' ? 'rest' : 'open' });
    }
  });

  /* ---------- builder ---------- */
  /* 新增序列前檢查上限；超過就提示並且完全不新增（不會只加入一部分） */
  function canCreate(items) {
    if (store.list.filter(q => !(q._tmp && !q.items.length)).length >= LIMITS.seqs) { toast('序列數量已達上限 ' + LIMITS.seqs + ' 份，請先刪除不需要的序列'); return false; }
    if ((items || []).length > LIMITS.items) { toast('這份序列有 ' + items.length + ' 個體式，超過每份 ' + LIMITS.items + ' 個的上限，沒有建立'); return false; }
    return true;
  }
  function createSeq(name, items) {
    if (!canCreate(items)) return false;
    const id = newSeqId();
    store.list.push({ id, name: String(name).slice(0, LIMITS.name), items: items || [], peaks: [] });
    store.cur = id; save();
    return true;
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
    if (q.items.length >= LIMITS.items) { toast('這份序列已有 ' + LIMITS.items + ' 個體式（上限），請先移除一些或建立新序列'); return; }
    const m = mod || (store.target !== 'auto' ? store.target : modOf(id));
    const br = MOD[m].br && POSE[id].br < MOD[m].br && POSE[id].cat !== 'sun' ? MOD[m].br : POSE[id].br;
    const at = insertAt(q.items, m);
    const nit = Object.assign({ id, br, mod: m }, extra || {});
    q.items.splice(at, 0, nit);
    if (libRet && !libRet.added && libOpen()) libRet.added = nit;   /* 手機體式庫面板開著時加入的第一張卡片 */
    touched();
    $('#tabCount').textContent = q.items.length;
    if (lastTab === 'builder' && detail.hidden) { renderMine(); const r = $('#myList').querySelector('.my[data-i="' + at + '"]'); if (r) { r.classList.add('flash'); } }
    toast('已把「' + (extra && extra.note ? extra.note.split('・')[0] : POSE[id].zh) + '」加入「' + MOD[m].zh + '」');
  }
  /* ---------- 自訂體式：加入序列、表單 ---------- */
  function addCustomToSeq(src, opts) {
    const q = cur();
    if (q.items.length >= LIMITS.items) { toast('這份序列已有 ' + LIMITS.items + ' 個體式（上限），請先移除一些或建立新序列'); return false; }
    const c = cleanCustom(src); if (!c) return false;
    const it = cleanTiming(src, { id: CID, c });
    const m = (opts && own(MOD, opts.mod)) ? opts.mod : (store.target !== 'auto' ? store.target : (CAT_MOD[c.cat] || 'stand'));
    it.mod = m;
    const at = insertAt(q.items, m);
    q.items.splice(at, 0, it);
    if (libRet && !libRet.added && libOpen()) libRet.added = it;
    touched();
    $('#tabCount').textContent = q.items.length;
    if (lastTab === 'builder') { renderMine(); const r = $('#myList').querySelector('.my[data-i="' + at + '"]'); if (r) r.classList.add('flash'); }
    toast('已把「' + c.n + '」加入「' + MOD[m].zh + '」');
    return true;
  }
  let cpf = null;   /* 目前表單的模式：add 加入序列、peak 自訂巔峰體式、item 編輯序列中的一個、lib 編輯常用體式 */
  function fillSelects() {
    if ($('#cpCat').options.length) return;
    $('#cpCat').innerHTML = '<option value="">不指定</option>' + Object.keys(CUSTOM_CATS).map(k => '<option value="' + k + '">' + CUSTOM_CATS[k] + '</option>').join('');
    $('#cpRef').innerHTML = '<option value="">不選擇（自行編排）</option>' + Object.keys(CATS).filter(c => !['sun', 'rest'].includes(c)).map(c => '<optgroup label="' + CATS[c] + '">' +
      PEAK_OPTS.filter(p => p.cat === c).map(p => '<option value="' + p.id + '">' + esc(p.zh) + '</option>').join('') + '</optgroup>').join('');
  }
  function openCustomForm(mode, d) {
    fillSelects();
    d = d || {};
    const q = cur();
    let src = { n: d.name || '', cat: own(CUSTOM_CATS, d.cat) ? d.cat : '' };   /* 只在開啟表單時帶入預設值 */
    if (mode === 'item') { const it = q.items[d.i]; if (!isC(it)) return; src = Object.assign({}, it.c, { sec: it.sec, br: it.br }); }
    if (mode === 'lib') { const en = (store.custom || []).find(x => x.id === d.id); if (!en) return; src = en; }
    if (mode === 'peak' && (q.peaks || []).length >= LIMITS.peaks) { toast('巔峰體式最多 ' + LIMITS.peaks + ' 個'); return; }
    /* 表單只有「呼吸次數」。舊資料（或呼吸法）的停留秒數保留在 cpf.sec：只要沒有改呼吸次數，儲存後秒數與總時長都不變 */
    cpf = { mode, i: d.i, id: d.id, sec: (mode === 'item' || mode === 'lib') && src.sec ? src.sec : 0, br0: src.br ? String(src.br) : '', from: src.src };
    $('#cpTitle').textContent = { add: '新增自訂體式', peak: '自訂巔峰體式', item: '編輯這個自訂體式', lib: '編輯常用自訂體式' }[mode];
    $('#cpName').value = src.n || '';
    $('#cpCat').value = src.cat || '';
    $('#cpBr').value = src.br || '';
    const sn = $('#cpSecNote');
    sn.hidden = !cpf.sec;
    if (cpf.sec) sn.textContent = '目前以停留 ' + customTime({ sec: cpf.sec }) + '計時（原本的設定）。修改呼吸次數後，改用呼吸次數計時。';
    $('#cpCue').value = src.cue || '';
    $('#cpRef').value = '';
    $('#cpRefWrap').hidden = mode !== 'peak';
    $('#cpAddWrap').hidden = mode !== 'peak'; $('#cpAdd').checked = true;
    $('#cpSaveWrap').hidden = !(mode === 'add' || mode === 'peak'); $('#cpSave').checked = false;
    $('#cpSubmit').textContent = { add: '加入目前序列', peak: '設為巔峰體式', item: '儲存這個體式（不影響常用體式庫和其他序列）', lib: '儲存常用體式（已建立的序列不受影響）' }[mode];
    $('#cpErr').hidden = true;
    const r = closeLibSheet(false); if (r) cpRet = r;   /* 從手機體式庫面板開啟：先關面板，表單關閉後回到原本的位置 */
    const f = $('#cpForm'); f.hidden = false;
    f.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    $('#cpName').focus({ preventScroll: true });
  }
  let cpRet = null;
  function closeCustomForm() {
    $('#cpForm').hidden = true; cpf = null;
    if (cpRet) { const r = cpRet; cpRet = null; window.scrollTo(0, r.y); }
  }
  $('#cpClose').addEventListener('click', closeCustomForm);
  $('#cpCancel').addEventListener('click', closeCustomForm);
  $('#cpForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!cpf) return;
    const err = m => { $('#cpErr').textContent = m; $('#cpErr').hidden = false; };
    const name = $('#cpName').value.trim();
    if (!name) { err('請輸入體式名稱'); $('#cpName').focus(); return; }
    const brV = $('#cpBr').value.trim();
    if (brV && !(/^\d+$/.test(brV) && +brV >= 1 && +brV <= 60)) { err('呼吸次數請填 1–60 的整數，或留空'); return; }
    /* 沒改呼吸次數：保留原本的秒數（以及原本的呼吸次數）；改了呼吸次數：改用呼吸計時 */
    const keepSec = cpf.sec && brV === cpf.br0 ? cpf.sec : '';
    const src = { n: name, cat: $('#cpCat').value || undefined, sec: keepSec, br: brV, cue: $('#cpCue').value, src: cpf.mode === 'item' ? cpf.from : undefined };
    const q = cur();
    const wantSave = !$('#cpSaveWrap').hidden && $('#cpSave').checked;
    if (wantSave && (store.custom || []).length >= LIMITS.custom) { err('常用體式庫已有 ' + LIMITS.custom + ' 個（上限），請先刪除不需要的，或取消勾選「同時儲存」'); return; }
    const saveLib = () => { if (wantSave) { store.custom = (store.custom || []).concat(sanitizeLibEntry(Object.assign({ id: newCustomId() }, src))); } };
    if (cpf.mode === 'add') {
      if (!addCustomToSeq(src)) { err('無法加入：這份序列已達上限'); return; }
      if (wantSave) { saveLib(); save(); }
    } else if (cpf.mode === 'peak') {
      if ((q.peaks || []).length >= LIMITS.peaks) { err('巔峰體式最多 ' + LIMITS.peaks + ' 個'); return; }
      if ((q.peaks || []).some(p => typeof p === 'object' && p.c === name)) { err('已經有同名的自訂巔峰體式'); return; }
      const ref = $('#cpRef').value;
      const pk = { c: name.slice(0, LIMITS.cname) }; if (own(POSE, ref)) pk.ref = ref;
      if ($('#cpAdd').checked && q.items.length >= LIMITS.items) { err('這份序列已達上限，請取消勾選「同時加入目前序列」'); return; }
      q.peaks = (q.peaks || []).concat(pk);
      saveLib();
      if ($('#cpAdd').checked) addCustomToSeq(src, { mod: pk.ref ? modOf(pk.ref) : undefined }); else { touched(); renderMine(); }
      toast('已設定自訂巔峰體式「' + pk.c + '」');
    } else if (cpf.mode === 'item') {
      const it = q.items[cpf.i]; if (!isC(it)) { closeCustomForm(); return; }
      const old = it.c.n;
      it.c = cleanCustom(src); delete it.sec; delete it.br; cleanTiming(src, it);
      (q.peaks || []).forEach(p => { if (typeof p === 'object' && p.c === old) p.c = it.c.n; });   /* 同名的自訂巔峰體式一起改名 */
      touched(); renderMine(); toast('已更新「' + it.c.n + '」（只改這份序列裡的這一個）');
    } else if (cpf.mode === 'lib') {
      const idx = (store.custom || []).findIndex(x => x.id === cpf.id); if (idx < 0) { closeCustomForm(); return; }
      store.custom[idx] = sanitizeLibEntry(Object.assign({ id: cpf.id }, src));
      save(); toast('已更新常用體式「' + name + '」；已建立的序列不受影響');
    }
    closeCustomForm(); renderLib();
  });

  /* ---------- 體式搜尋：中文、梵文（不分變音符號，Śvānāsana = svanasana）、英文、常見別名 ---------- */
  const normQ = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s\-_'’·・（）()]/g, '');
  const poseKeys = Object.create(null);
  function keysOf(p) {
    return poseKeys[p.id] || (poseKeys[p.id] = { zh: normQ(p.zh), sk: normQ(p.sk), en: normQ(p.en), al: normQ(ALIASES[p.id] || '') });
  }
  /* 回傳相符程度（數字越小越相符），不相符回傳 -1 */
  function poseScore(p, q) {
    if (!q) return 0;
    const k = keysOf(p);
    if (k.zh === q || k.sk === q) return 0;
    if (k.zh.startsWith(q) || k.sk.startsWith(q)) return 1;
    if (k.al.includes(q)) return 2;
    if (k.zh.includes(q) || k.sk.includes(q)) return 3;
    if (k.en.includes(q)) return 4;
    return -1;
  }
  function searchPoses(q, list) {
    const n = normQ(q);
    return (list || POSES).map(p => ({ p, s: poseScore(p, n) })).filter(x => x.s >= 0).sort((a, b) => a.s - b.s || POSES.indexOf(a.p) - POSES.indexOf(b.p)).map(x => x.p);
  }

  /* ---------- 體式庫：每個類別、搜尋結果都先顯示 8 個，每按一次「顯示更多」再多 8 個 ----------
     切換類別或重新搜尋時回到 8 個。只影響顯示，不寫入任何資料。 */
  const LIB_PAGE = 8;
  let libDone = false, libShown = LIB_PAGE, libKey = '';
  const libRow = p => '<div class="lib-row" data-cat="' + p.cat + '"><span class="mini">' + fig(p.id, 'mini') + '</span>' +
    '<button class="nm" type="button" data-open="' + p.id + '"><strong>' + esc(p.zh) + '</strong><span class="sk">' + esc(p.sk) + '</span></button>' +
    '<button class="add" type="button" data-add="' + p.id + '" aria-label="加入' + esc(p.zh) + '">＋</button></div>';
  const libTimeTxt = e => e.sec ? e.sec + ' 秒' : e.br ? e.br + ' 息' : '';
  const libCRow = e => '<div class="lib-row lib-c" data-cid="' + esc(e.id) + '">' + cIcon(e) +
    '<div class="nm"><strong>' + esc(e.n) + '<span class="c-tag">我的</span></strong><span class="sk">' + esc([e.cat ? CUSTOM_CATS[e.cat] : '', libTimeTxt(e)].filter(Boolean).join('・') || '常用自訂體式') + '</span></div>' +
    '<span class="c-acts"><button class="ib" type="button" data-cledit="' + esc(e.id) + '" aria-label="編輯常用體式「' + esc(e.n) + '」">✎</button>' +
    '<button class="ib" type="button" data-cldel="' + esc(e.id) + '" aria-label="從常用體式庫刪除「' + esc(e.n) + '」">✕</button>' +
    '<button class="add" type="button" data-cladd="' + esc(e.id) + '" aria-label="加入' + esc(e.n) + '">＋</button></span></div>';
  function libEntries(q, c) {
    const mine = store.custom || [];
    if (c === 'mine') {
      if (!q) return mine.map(e => ({ e }));
      const n = normQ(q); return mine.filter(e => normQ(e.n).includes(n)).map(e => ({ e }));
    }
    const base = c ? POSES.filter(p => p.cat === c) : POSES;
    const cs = c ? mine.filter(e => e.cat === c) : mine;
    if (q) {
      const n = normQ(q);
      const a = base.map(p => ({ p, s: poseScore(p, n) })).filter(x => x.s >= 0);
      const b = cs.map(e => { const k = normQ(e.n); return { e, s: k === n ? 0 : k.startsWith(n) ? 1 : k.includes(n) ? 3 : -1 }; }).filter(x => x.s >= 0);
      return a.concat(b).sort((x, y) => x.s - y.s || (x.p && y.p ? POSES.indexOf(x.p) - POSES.indexOf(y.p) : x.p ? -1 : y.p ? 1 : 0));
    }
    const order = c ? base : LIB_COMMON.map(id => POSE[id]).concat(POSES.filter(p => !LIB_COMMON.includes(p.id)));
    return order.map(p => ({ p })).concat(cs.map(e => ({ e })));
  }
  function renderLib() {
    if (!libDone) {
      $('#lcat').innerHTML = '<option value="">全部類別</option>' + Object.keys(CATS).map(k => '<option value="' + k + '">' + CATS[k] + '</option>').join('') + '<option value="mine">我的常用體式</option>';
      libDone = true;
    }
    const q = $('#lq').value.trim(), c = $('#lcat').value;
    if (q + '|' + c !== libKey) { libKey = q + '|' + c; libShown = LIB_PAGE; }
    const all = libEntries(q, c), shown = all.slice(0, libShown);
    let foot = '';
    if (all.length > LIB_PAGE) {
      foot += '<div class="lib-more-row">' + (all.length > libShown ? '<button class="btn ghost sm" type="button" data-libmore="more">顯示更多（再 ' + Math.min(LIB_PAGE, all.length - libShown) + ' 個）</button>' : '') +
        (libShown > LIB_PAGE ? '<button class="btn ghost sm" type="button" data-libmore="less">收合</button>' : '') + '</div>';
    }
    if (!all.length) foot += '<p class="lib-empty">' + (q ? '找不到「' + esc(q) + '」。' : (c === 'mine' ? '還沒有常用自訂體式。' : '')) + '</p>';
    foot += '<button class="btn ghost sm lib-new" type="button" data-cpnew="' + esc(q) + '">＋ 新增自訂體式' + (q && !all.length ? '「' + esc(q) + '」' : '') + '</button>';
    $('#libCount').textContent = all.length ? '顯示 ' + shown.length + ' / ' + all.length + ' 個體式' : '';
    $('#libList').innerHTML = shown.map(x => x.p ? libRow(x.p) : libCRow(x.e)).join('') + foot;
  }
  $('#libList').addEventListener('click', e => {
    const b = e.target.closest('[data-libmore]');
    if (b) { libShown = b.dataset.libmore === 'more' ? libShown + LIB_PAGE : LIB_PAGE; renderLib(); const nb = $('#libList [data-libmore]'); if (nb) nb.focus(); return; }
    const nw = e.target.closest('[data-cpnew]');
    if (nw) { const lc = $('#lcat').value; openCustomForm('add', { name: nw.dataset.cpnew, cat: own(CATS, lc) ? lc : '' }); return; }   /* 「全部」「我的常用體式」：不指定類型 */
    const ca = e.target.closest('[data-cladd]');
    if (ca) { const en = (store.custom || []).find(x => x.id === ca.dataset.cladd); if (en) addCustomToSeq(en); return; }
    const ced = e.target.closest('[data-cledit]');
    if (ced) { openCustomForm('lib', { id: ced.dataset.cledit }); return; }
    const cd = e.target.closest('[data-cldel]');
    if (cd) {
      const idx = (store.custom || []).findIndex(x => x.id === cd.dataset.cldel); if (idx < 0) return;
      const row = cd.closest('.lib-row'), en = store.custom[idx];
      if (!row.querySelector('.c-confirm')) {
        row.insertAdjacentHTML('beforeend', '<span class="c-confirm">從常用體式庫刪除「' + esc(en.n) + '」？已建立的序列不受影響。<button class="btn danger sm" type="button" data-cldelyes="' + esc(en.id) + '">刪除</button><button class="btn ghost sm" type="button" data-cldelno>取消</button></span>');
        row.querySelector('[data-cldelno]').focus();
      }
      return;
    }
    if (e.target.closest('[data-cldelno]')) { renderLib(); return; }
    const cy = e.target.closest('[data-cldelyes]');
    if (cy) {
      const idx = (store.custom || []).findIndex(x => x.id === cy.dataset.cldelyes); if (idx < 0) return;
      const [gone] = store.custom.splice(idx, 1); save(); renderLib();
      toastUndo('已從常用體式庫刪除「' + gone.n + '」（序列不受影響）', () => { if (!store.custom.some(x => x.id === gone.id) && store.custom.length < LIMITS.custom) { store.custom.splice(Math.min(idx, store.custom.length), 0, gone); save(); renderLib(); } });
    }
  });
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
    $('#clearConfirm').hidden = true;
    renderTpl();
    updHistBtns();
    renderModBar();
    renderMine();
  }
  /* module target chips + suggestions */
  /* 手機版把「加入到」收成單一按鈕（預設「加入到：自動分類」），需要指定段落時再展開；展開狀態只記在記憶體 */
  let modOpen = false;
  function renderModBar() {
    $('#modBar').classList.toggle('mb-open', modOpen);
    $('#modBar').innerHTML = '<button class="mb-toggle" type="button" id="modToggle" aria-expanded="' + modOpen + '" aria-controls="modChips">加入到：<b>' + esc(tgtName()) + '</b><span class="caret" aria-hidden="true"></span></button>' +
      '<span class="mb-label">加入到</span><span class="mb-chips" id="modChips">' +
      '<button class="chip" type="button" data-target="auto" aria-pressed="' + (store.target === 'auto') + '">自動分類</button>' +
      MODULES.map(m => '<button class="chip" type="button" data-target="' + m.k + '" aria-pressed="' + (store.target === m.k) + '">' + m.zh + '</button>').join('') + '</span>';
    renderTarget();
    const m = MOD[store.target];
    $('#modPanel').hidden = !m;
    if (m) $('#modPanel').innerHTML = '<div class="mp-head"><strong>' + m.zh + '</strong><ul>' + m.tips.map(t => '<li>' + esc(t) + '</li>').join('') + (['open', 'rest'].includes(m.k) ? '<li><a href="#breath">到「呼吸・唱誦」分頁挑呼吸法與唱誦 →</a></li>' : '') + '</ul></div>' +
      '<div class="mp-sugg">' + m.sugg.filter(id => POSE[id]).map(id => '<button class="sg" type="button" data-add="' + id + '" title="加入' + esc(POSE[id].zh) + '"><span class="mini">' + fig(id, 'mini') + '</span><span>' + esc(POSE[id].zh) + '</span><i>＋</i></button>').join('') + '</div>';
  }
  $('#modBar').addEventListener('click', e => {
    if (e.target.closest('#modToggle')) { modOpen = !modOpen; renderModBar(); $('#modToggle').focus({ preventScroll: true }); return; }
    const b = e.target.closest('[data-target]'); if (!b) return;
    store.target = b.dataset.target; save(); renderModBar();
    const nb = $('#modBar [data-target="' + CSS.escape(store.target) + '"]'); if (nb) nb.focus({ preventScroll: true });
  });
  const collapsed = new Set();
  function runs(items) {
    const out = [];
    items.forEach((it, i) => { const last = out[out.length - 1]; if (last && last.mod === it.mod) last.idx.push(i); else out.push({ mod: it.mod, idx: [i] }); });
    return out;
  }
  /* 自訂體式一律用品牌狗掌圖示（和頁尾 .bf-logo 同一個圖形）：只表示「這是你自己建立的體式」，不代表有解剖資料 */
  const IC_PAW = '<svg class="paw" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 12.6c-2.9 0-5.9 3-5.9 5.6 0 1.8 1.3 2.8 2.9 2.8 1.2 0 2-.7 3-.7s1.8.7 3 .7c1.6 0 2.9-1 2.9-2.8 0-2.6-3-5.6-5.9-5.6z"/><ellipse cx="4.9" cy="10.4" rx="1.75" ry="2.25" transform="rotate(-24 4.9 10.4)"/><ellipse cx="9" cy="5.6" rx="1.9" ry="2.45" transform="rotate(-8 9 5.6)"/><ellipse cx="15" cy="5.6" rx="1.9" ry="2.45" transform="rotate(8 15 5.6)"/><ellipse cx="19.1" cy="10.4" rx="1.75" ry="2.25" transform="rotate(24 19.1 10.4)"/></svg>';
  /* 從「呼吸・唱誦」加入的呼吸法不是使用者自建的體式：用簡單的呼吸波紋圖示 */
  const IC_BREATH = '<svg class="brw" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/></svg>';
  const cIcon = c => (c && c.src === 'breath')
    ? '<span class="mini c-ic c-br" aria-hidden="true">' + IC_BREATH + '</span>'
    : '<span class="mini c-ic c-paw" aria-hidden="true" title="自訂體式">' + IC_PAW + '</span>';
  /* 序列中的自訂體式：簡單圖示、名稱、口令摘要、時間；可以編輯這一個（不影響常用體式庫和其他序列） */
  function customRow(q, it, i) {
    const isPeak = (q.peaks || []).some(p => typeof p === 'object' && p.c === it.c.n);
    return '<div class="my my-c' + (isPeak ? ' peak' : '') + '" draggable="' + dragOk(it) + '" data-i="' + i + '"><span class="n" title="拖曳排序">' + (i + 1) + '</span>' +
      cIcon(it.c) +
      '<div class="nm"><strong>' + (isPeak ? '<span class="pk">巔峰</span>' : '') + esc(it.c.n) + '<span class="c-tag">' + (it.c.src === 'breath' ? '呼吸法' : '自訂') + '</span></strong><span>' + esc(it.c.cue || (it.c.cat ? CUSTOM_CATS[it.c.cat] : '自訂體式')) + '</span></div>' +
      '<button class="ib c-edit" type="button" data-cedit="' + i + '" aria-label="編輯自訂體式「' + esc(it.c.n) + '」">✎</button>' +
      /* 時間與內建體式的「− N 息 ＋」同一個框、同字級（自訂體式的時間在表單裡修改） */
      '<div class="ctrl"><span class="brs brs-ro"><span class="c-time">' + customTime(it) + '</span></span>' +
      '<span class="brs"><button type="button" data-rp="-1" data-i="' + i + '" aria-label="減少重複次數">−</button><span>×' + (Number(it.reps) || 1) + '</span><button type="button" data-rp="1" data-i="' + i + '" aria-label="增加重複次數">＋</button></span>' +
      '<button class="ib" type="button" data-mv="-1" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="上移">↑</button>' +
      '<button class="ib" type="button" data-mv="1" data-i="' + i + '"' + (i === q.items.length - 1 ? ' disabled' : '') + ' aria-label="下移">↓</button>' +
      '<button class="ib" type="button" data-rm="' + i + '" aria-label="移除">✕</button></div>' + pnHTML(it, i) + '</div>';
  }
  /* ---------- 備課筆記：每張卡片（序列中的這一個項目）各自一則，純文字 ----------
     沒有筆記：低調的「＋ 筆記」；有筆記：預設顯示前兩行，點一下展開全文，再按「編輯筆記」才進入輸入。
     展開狀態只記在記憶體（以項目物件為鍵，移動卡片時跟著走）；編輯中的草稿也只在記憶體，按「儲存」才寫入。 */
  const pnOpen = new WeakSet();
  let pnEdit = null;   /* { item, draft } */
  const dragOk = it => pnEdit && pnEdit.item === it ? 'false' : 'true';   /* 編輯中的卡片不能拖曳（才能在文字欄裡選取文字） */
  function pnHTML(it, i) {
    if (pnEdit && pnEdit.item === it) {
      return '<div class="pn pn-ed"><label class="pn-lbl" for="pnTa">備課筆記</label>' +
        '<textarea id="pnTa" class="field" rows="3" maxlength="' + LIMITS.pn + '" data-i="' + i + '" placeholder="這堂課在這張卡片的口令、轉場或容易版">' + esc(pnEdit.draft) + '</textarea>' +
        '<div class="pn-act"><button class="btn primary sm" type="button" data-pnsave="' + i + '">儲存</button><button class="btn ghost sm" type="button" data-pncancel="' + i + '">取消</button>' +
        (it.pn ? '<button class="btn ghost danger sm" type="button" data-pnclear="' + i + '">清空筆記</button>' : '') + '</div></div>';
    }
    if (!it.pn) return '<div class="pn"><button class="pn-add" type="button" data-pnadd="' + i + '">＋ 筆記</button></div>';
    const open = pnOpen.has(it);
    return '<div class="pn' + (open ? ' pn-open' : '') + '"><button class="pn-view" type="button" data-pnview="' + i + '" aria-expanded="' + open + '" aria-label="備課筆記：' + (open ? '收合' : '展開全文') + '">' +
      '<span class="pn-lbl">備課筆記</span><span class="pn-txt">' + esc(it.pn) + '</span></button>' +
      (open ? '<button class="btn ghost sm pn-editbtn" type="button" data-pnedit="' + i + '">編輯筆記</button>' : '') + '</div>';
  }
  /* 重新渲染後，讓同一張卡片留在畫面上同樣的位置，焦點放在這張卡片的指定控制項（不跳走） */
  function keepRow(it, focusSel) {
    const rowOf = () => { const k = cur().items.indexOf(it); return k < 0 ? null : $('#myList .my[data-i="' + k + '"]'); };
    const r0 = rowOf(), t0 = r0 ? r0.getBoundingClientRect().top : 0;
    renderMine();
    const r1 = rowOf(); if (!r1) return null;
    const d = r1.getBoundingClientRect().top - t0;
    if (r0 && Math.abs(d) > 1) window.scrollBy(0, d);
    const f = focusSel && r1.querySelector(focusSel);
    if (f) f.focus({ preventScroll: true });
    return r1;
  }
  function startPn(i) {
    const it = cur().items[i]; if (!it) return;
    pnEdit = { item: it, draft: it.pn || '' };
    const r = keepRow(it); if (!r) return;
    const ta = r.querySelector('#pnTa'); if (!ta) return;
    ta.focus({ preventScroll: true });           /* 使用者主動新增或編輯：才進入文字欄 */
    ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.scrollIntoView({ block: 'nearest' });
  }
  function finishPn(kind) {
    if (!pnEdit) return;
    const it = pnEdit.item, ta = $('#pnTa');
    let changed = false, msg = '';
    if (kind === 'save') {
      const t = cleanPnText(ta ? ta.value : pnEdit.draft), nv = t.trim() ? t : '';
      if (nv !== (it.pn || '')) { if (nv) it.pn = nv; else delete it.pn; changed = true; msg = nv ? '已儲存備課筆記' : '已清空備課筆記，可以按撤銷復原'; }
    } else if (kind === 'clear' && it.pn) { delete it.pn; changed = true; msg = '已清空備課筆記，可以按撤銷復原'; }
    pnEdit = null; pnOpen.delete(it);
    if (changed) touched();                      /* 經過 save()：寫入本機、可以撤銷／重做 */
    keepRow(it, it.pn ? '[data-pnview]' : '[data-pnadd]');
    updDock();                                   /* 文字欄被移除時瀏覽器不一定送出 focusout，直接讓底部工具列回來 */
    if (msg) toast(msg);
  }
  function updEmpty() {
    const q = cur();
    $('#emptyHint').hidden = !(q && !q.items.length);
    $('#openLib').hidden = !$('#emptyHint').hidden;   /* 空白序列已經有「＋ 加入第一個體式」 */
  }
  function renderMine() {
    const q = cur();
    if (pnEdit && !q.items.includes(pnEdit.item)) pnEdit = null;   /* 撤銷、切換序列或其他分頁更新後，原本的卡片已不在 */
    const a = document.activeElement, taSel = a && a.id === 'pnTa' ? [a.selectionStart, a.selectionEnd] : null;
    updEmpty();
    $('#exampleFlag').hidden = !q.example;
    $('#memo').hidden = !q.memo;
    if (q.memo) $('#memo').innerHTML = '<summary>課堂筆記・呼吸法與梵唱</summary><div class="memo-text">' + esc(q.memo) + '</div>';
    $('#tabCount').textContent = q.items.length;
    const opt = $('#seqPick').querySelector('option[value="' + CSS.escape(q.id) + '"]');
    if (opt) opt.textContent = q.name + '（' + q.items.length + '）';
    const row = (it, i) => {
      if (isC(it)) return customRow(q, it, i);
      const p = POSE[it.id];
      const isPeak = (q.peaks || []).includes(it.id);
      return '<div class="my' + (isPeak ? ' peak' : '') + '" draggable="' + dragOk(it) + '" data-i="' + i + '"><span class="n" title="拖曳排序">' + (i + 1) + '</span>' +
        '<button class="mini" type="button" data-open="' + it.id + '" style="all:unset;cursor:pointer;background:var(--plate);border-radius:6px" aria-label="查看' + esc(p.zh) + '">' + fig(it.id, 'mini') + '</button>' +
        '<div class="nm"><strong>' + (isPeak ? '<span class="pk">巔峰</span>' : '') + esc(p.zh) + '</strong><span>' + esc(it.note ? it.note : p.sk) + '</span></div>' +
        '<div class="ctrl"><span class="brs"><button type="button" data-br="-1" data-i="' + i + '" aria-label="減少呼吸數">−</button><span>' + (Number(it.br) || 0) + ' 息</span><button type="button" data-br="1" data-i="' + i + '" aria-label="增加呼吸數">＋</button></span>' +
        '<span class="brs"><button type="button" data-rp="-1" data-i="' + i + '" aria-label="減少重複次數">−</button><span>×' + (Number(it.reps) || 1) + '</span><button type="button" data-rp="1" data-i="' + i + '" aria-label="增加重複次數">＋</button></span>' +
        '<button class="ib" type="button" data-mv="-1" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="上移">↑</button>' +
        '<button class="ib" type="button" data-mv="1" data-i="' + i + '"' + (i === q.items.length - 1 ? ' disabled' : '') + ' aria-label="下移">↓</button>' +
        '<button class="ib" type="button" data-rm="' + i + '" aria-label="移除">✕</button></div>' + pnHTML(it, i) + '</div>';
    };
    const seen = {};
    const rs = runs(q.items).map(r => Object.assign(r, { key: r.mod + '#' + (seen[r.mod] = (seen[r.mod] || 0) + 1) }));
    const allClosed = rs.length > 0 && rs.every(r => collapsed.has(r.key));
    $('#myList').innerHTML = q.items.length ? '<div class="mod-tools"><button class="btn ghost sm" type="button" data-foldall="' + (allClosed ? 'open' : 'close') + '">' + (allClosed ? '全部展開' : '全部收合，只看課程架構') + '</button></div>' + rs.map(r => {
      const m = MOD[r.mod] || MOD.stand, key = r.key, closed = collapsed.has(key);
      const sec = r.idx.reduce((s, i) => s + itemDur(q.items[i]), 0);
      return '<div class="mod-sec"><div class="mod-h"><button class="mod-t" type="button" data-collapse="' + key + '" aria-expanded="' + !closed + '"><span class="caret" aria-hidden="true"></span>' + m.zh + '</button>' +
        '<span class="mod-meta">' + r.idx.length + ' 個・' + fmtMin(sec).replace('約 ', '') + '</span><button class="btn ghost sm" type="button" data-target-here="' + r.mod + '">＋ 在這段加入</button></div>' +
        (closed ? '' : '<div class="mod-items">' + r.idx.map(i => row(q.items[i], i)).join('') + '</div>') + '</div>';
    }).join('') : '';   /* 空白序列只顯示上方的起步入口（#emptyHint），不再重複說明 */
    if (taSel) { const t = $('#pnTa'); if (t) { t.focus({ preventScroll: true }); t.setSelectionRange(taSel[0], taSel[1]); } }
    renderPeak(q);
    renderAnalysis(q.items, q.peaks || []);
  }
  $('#myList').addEventListener('input', e => { if (e.target.id === 'pnTa' && pnEdit) pnEdit.draft = e.target.value; });
  $('#myList').addEventListener('keydown', e => {
    if (e.target.id !== 'pnTa') return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finishPn('cancel'); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); finishPn('save'); }
  });
  $('#myList').addEventListener('click', e => {
    const q = cur();
    const pa = e.target.closest('[data-pnadd],[data-pnedit]');
    if (pa) { startPn(+(pa.dataset.pnadd != null ? pa.dataset.pnadd : pa.dataset.pnedit)); return; }
    const pv = e.target.closest('[data-pnview]');
    if (pv) { const it = q.items[+pv.dataset.pnview]; if (!it) return; if (pnOpen.has(it)) pnOpen.delete(it); else pnOpen.add(it); keepRow(it, '[data-pnview]'); return; }   /* 閱讀全文：焦點不進入文字欄 */
    if (e.target.closest('[data-pnsave]')) { finishPn('save'); return; }
    if (e.target.closest('[data-pncancel]')) { finishPn('cancel'); return; }
    if (e.target.closest('[data-pnclear]')) { finishPn('clear'); return; }
    /* 收合只影響顯示（記在記憶體），不呼叫 save()，不改動序列 */
    const c = e.target.closest('[data-collapse]');
    if (c) { const k = c.dataset.collapse; if (collapsed.has(k)) collapsed.delete(k); else collapsed.add(k); renderMine(); const nb = $('#myList').querySelector('[data-collapse="' + CSS.escape(k) + '"]'); if (nb) nb.focus(); return; }
    const fa = e.target.closest('[data-foldall]');
    if (fa) { const close = fa.dataset.foldall === 'close'; $('#myList').querySelectorAll('[data-collapse]').forEach(b => { if (close) collapsed.add(b.dataset.collapse); else collapsed.delete(b.dataset.collapse); }); renderMine(); const nb = $('#myList').querySelector('[data-foldall]'); if (nb) nb.focus(); return; }
    const th = e.target.closest('[data-target-here]');
    if (th) { store.target = th.dataset.targetHere; save(); renderModBar(); $('#modBar').scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); toast('接下來加入的體式會放在「' + MOD[store.target].zh + '」'); return; }
    const ce = e.target.closest('[data-cedit]');
    if (ce) { openCustomForm('item', { i: +ce.dataset.cedit }); return; }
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
  $('#newSeq').addEventListener('click', () => { if (!createSeq('我的序列 ' + (store.list.length + 1), [])) return; renderBuilder(); $('#seqName').focus(); $('#seqName').select(); });
  /* 清空：只清空目前這份序列的體式，先確認，清空後可以按「復原」或上一步（Ctrl+Z） */
  $('#clearSeq').addEventListener('click', () => {
    const q = cur();
    if (!q.items.length) { toast('目前序列沒有體式'); return; }
    const box = $('#clearConfirm');
    box.innerHTML = '<span>清空「' + esc(q.name) + '」的 ' + q.items.length + ' 個體式？其他序列不受影響，清空後可以復原。</span>' +
      '<button class="btn danger sm" type="button" id="clearYes">清空</button><button class="btn ghost sm" type="button" id="clearNo">取消</button>';
    box.hidden = false; $('#clearNo').focus();
  });
  $('#clearConfirm').addEventListener('click', e => {
    const box = $('#clearConfirm');
    if (e.target.closest('#clearNo')) { box.hidden = true; $('#clearSeq').focus(); return; }
    if (!e.target.closest('#clearYes')) return;
    box.hidden = true;
    const q = cur(); if (!q.items.length) return;
    const backup = q.items.slice(); q.items = []; touched(); renderMine();
    toastUndo('已清空「' + q.name + '」', () => { if (q.items.length + backup.length > LIMITS.items) return; q.items = backup.concat(q.items); save(); renderMine(); });
    $('#clearSeq').focus();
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
    updEmpty();
  }
  /* 手機：序列在前、體式庫在後，用按鈕在兩者之間移動 */
  /* 手機版體式庫是全螢幕面板：開啟前記下捲動位置與開啟的按鈕，關閉後回到原本編排的位置。
     開啟時焦點放在面板標題，不放進搜尋欄（不會自動跳出鍵盤）。桌面版體式庫一直顯示在左側。 */
  const mqM = window.matchMedia('(max-width: 860px)');
  let libRet = null;
  const libOpen = () => $('#libPanel').classList.contains('sheet-open');
  function openLibSheet(opener) {
    if (!mqM.matches) { $('#libPanel').scrollIntoView({ block: 'nearest' }); $('#lq').focus({ preventScroll: true }); return; }
    if (!libOpen()) libRet = { y: window.scrollY, opener: opener || null, q: cur(), added: null };
    renderTarget();
    const p = $('#libPanel'); p.classList.add('sheet-open'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-labelledby', 'libTitle');
    document.documentElement.classList.add('lib-lock');
    p.scrollTop = 0;
    $('#libTitle').focus({ preventScroll: true });
    updDock();
  }
  /* restore=false：不捲回（例如改開自訂體式表單），回傳記下的位置讓呼叫的地方之後使用 */
  function closeLibSheet(restore) {
    if (!libOpen()) return null;
    const p = $('#libPanel'); p.classList.remove('sheet-open'); ['role', 'aria-modal', 'aria-labelledby'].forEach(a => p.removeAttribute(a));
    document.documentElement.classList.remove('lib-lock');
    const r = libRet; libRet = null;
    updDock();   /* 先讓工具列回來，焦點才能回到工具列上的按鈕 */
    const at = r && r.added && r.q === cur() ? cur().items.indexOf(r.added) : -1;
    if (r && restore !== false && at >= 0 && r.opener && r.opener.id === 'addFirst') {
      /* 從空白序列的起步入口開始、而且真的加入了體式：讓第一張新卡片出現在畫面內，焦點放在卡片的名稱按鈕 */
      const row = $('#myList .my[data-i="' + at + '"]');
      if (row) {
        const t = row.getBoundingClientRect(), dockH = $('#mDock').hidden ? 0 : $('#mDock').offsetHeight;
        if (t.top < 60 || t.bottom > window.innerHeight - dockH - 8) window.scrollBy(0, t.top - Math.max(80, (window.innerHeight - dockH - t.height) / 2));
        const b = row.querySelector('[data-open], [data-copen], button');
        if (b) b.focus({ preventScroll: true });
      }
    } else if (r && restore !== false) {
      window.scrollTo(0, r.y);
      const o = r.opener && r.opener.isConnected && r.opener.getClientRects().length ? r.opener : ($('#mDock').hidden ? null : $('#dockAdd'));
      if (o) o.focus({ preventScroll: true });
    }
    updDock();
    return r;
  }
  $('#openLib').addEventListener('click', e => openLibSheet(e.currentTarget));
  $('#addFirst').addEventListener('click', e => openLibSheet(e.currentTarget));
  $('#dockAdd').addEventListener('click', e => openLibSheet(e.currentTarget));
  $('#dockUndo').addEventListener('click', undo);
  $('#dockRedo').addEventListener('click', redo);
  $('#toSeq').addEventListener('click', () => closeLibSheet());
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && libOpen() && detail.hidden && $('#shareSheet').hidden) closeLibSheet(); });
  mqM.addEventListener('change', () => { if (!mqM.matches) closeLibSheet(false); updDock(); renderModBar(); });
  /* 「加入到」的目前目標：底部工具列、體式庫面板、模組列都顯示同一個 */
  const tgtName = () => own(MOD, store.target) ? MOD[store.target].zh : '自動分類';
  function renderTarget() {
    const s = $('#libTarget');
    s.innerHTML = '<option value="auto">自動分類</option>' + MODULES.map(m => '<option value="' + m.k + '">' + m.zh + '</option>').join('');
    s.value = own(MOD, store.target) ? store.target : 'auto';
    $('#dockTgt').textContent = '加入到：' + tgtName();
  }
  $('#libTarget').addEventListener('change', e => { store.target = e.target.value; save(); renderModBar(); });
  /* 底部工具列：只在手機版「我的序列」；輸入文字（螢幕鍵盤）、體式庫、體式詳細頁、分享視窗開啟時收起 */
  function typing() {
    const a = document.activeElement, t = a && a.tagName;
    if ((t === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|range|color)$/i.test(a.type)) || t === 'TEXTAREA' || t === 'SELECT' || (a && a.isContentEditable)) return true;
    const vv = window.visualViewport;
    return !!(vv && vv.height < window.innerHeight * 0.7);
  }
  function updDock() {
    const d = $('#mDock'); if (!d) return;
    const on = mqM.matches && lastTab === 'builder';
    document.body.classList.toggle('has-dock', on);
    d.hidden = !on || libOpen() || !detail.hidden || !$('#shareSheet').hidden || typing();
  }
  document.addEventListener('focusin', updDock);
  document.addEventListener('focusout', () => setTimeout(updDock, 0));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', updDock);
  new MutationObserver(updDock).observe(detail, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(updDock).observe($('#shareSheet'), { attributes: true, attributeFilter: ['hidden'] });
  /* 「看公開範例」：展開範例清單並捲到畫面內，讓使用者自己選擇載入（不自動加入）；焦點放在清單標題 */
  $('#toEx').addEventListener('click', () => {
    const d = $('#exPanel'); d.open = true;
    const dockH = $('#mDock').hidden ? 0 : $('#mDock').offsetHeight, t = d.getBoundingClientRect();
    const room = window.innerHeight - dockH;
    window.scrollBy(0, t.height < room - 80 ? t.top - (room - t.height) / 2 : t.top - 60);
    d.querySelector('summary').focus({ preventScroll: true });
  });
  $('#exPanel').addEventListener('click', e => {
    const b = e.target.closest('[data-ex]'); if (!b) return;
    const x = PUBLIC_EXAMPLES.find(t => t.id === b.dataset.ex); if (!x) return;
    if (!store.list.some(q => q.id === x.id)) {
      if (!canCreate(x.items)) return;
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
  $('#saveWarnDl').addEventListener('click', backupAll);
  $('#mergeNoteX').addEventListener('click', () => { $('#mergeNote').hidden = true; });
  const MB = () => Math.round(LIMITS.importBytes / 1048576) + ' MB';
  $('#importFile').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > LIMITS.importBytes) { toast('檔案太大（上限 ' + MB() + '），無法匯入'); e.target.value = ''; return; }
    const r = new FileReader();
    r.onload = () => { $('#ioText').value = String(r.result || ''); $('#importBtn').click(); e.target.value = ''; };
    r.readAsText(f);
  });
  /* 匯入：先在副本上驗證與合併，確認寫入 localStorage 成功後才換掉畫面上的資料；任何一步失敗，原本的序列都不變 */
  $('#importBtn').addEventListener('click', () => {
    let d;
    try {
      const raw = $('#ioText').value;
      if (byteSize(raw) > LIMITS.importBytes) { toast('檔案太大（上限 ' + MB() + '），無法匯入'); return; }
      d = JSON.parse(raw);
      if (!d || typeof d !== 'object') throw new Error('bad');
    } catch (er) { toast('無法匯入：請貼上從這裡匯出的 JSON'); return; }
    let incoming, single = false;
    if (Array.isArray(d.sequences)) incoming = d.sequences;
    else {
      if (!Array.isArray(d.items)) { toast('無法匯入：請貼上從這裡匯出的 JSON'); return; }
      const one = { name: typeof d.name === 'string' && d.name ? d.name : '匯入的序列', items: d.items, peaks: d.peaks, memo: d.memo };
      const bad = checkIncoming([one]);
      if (bad) { toast('無法匯入：' + bad); return; }
      const g = sanitizeSeq(Object.assign(Object.create(null), one), false);
      if (!g.items.length) { toast('無法匯入：請貼上從這裡匯出的 JSON'); return; }
      incoming = [Object.assign({}, one, { id: newSeqId() })]; single = g.items.length;
    }
    const key = storeKey;
    withLock(key, () => key === storeKey ? mergeSeqs(incoming, '（匯入）', { settings: d.settings, custom: d.custom }) : { n: 0, err: '帳號已切換' }).then(r => {
      if (r.err) { toast('無法匯入：' + r.err); return; }
      if (single && r.n) { const q = store.list.find(x => x.id === incoming[0].id) || cur(); store.cur = q.id; persist(); renderBuilder(); toast('已匯入 ' + single + ' 個體式'); return; }
      toast((r.n ? '已匯入 ' + r.n + ' 份序列' : '這些序列都已經在了') + (r.c ? '，以及 ' + r.c + ' 個常用自訂體式' : ''));
    }, () => toast('無法匯入：請稍後再試'));
  });

  /* ---------- peak poses ---------- */
  let peakQText = '';   /* 巔峰體式搜尋字：只記在記憶體，重新渲染後保留 */
  const PEAK_OPTS = POSES.filter(p => !['sun', 'rest'].includes(p.cat) && !PREP_SKIP.has(p.id));
  /* 巔峰體式選擇：沒有輸入時顯示推薦（需要較多準備的體式，依類型分組）；輸入時搜尋所有內建體式。
     巔峰體式的難度取決於課程程度，所以不限制只能選推薦的體式。 */
  function peakOptsHTML(qs, peaks) {
    const opt = p => '<button type="button" class="pk-opt" data-peak="' + p.id + '">' + esc(p.zh) + '<span class="sk">' + esc(p.sk) + '</span></button>';
    if (!qs) return fold('peak:rec', '<span class="pk-ft">推薦巔峰體式</span>', '<div class="pk-groups">' + PEAK_GROUPS.map(g => {
      const ids = g.ids.filter(id => !peaks.includes(id));
      return ids.length ? '<div class="pk-grp"><b>' + esc(g.t) + '</b>' + ids.map(id => opt(POSE[id])).join('') + '</div>' : '';
    }).join('') + '</div><p class="pk-sub">不在推薦裡的體式也可以直接搜尋，例如初學課程可以選半月式或樹式。</p>', true, 'pk-sf') +
      '<button class="btn ghost sm" type="button" data-cppeak="">＋ 自訂巔峰體式</button>';
    const res = searchPoses(qs, PEAK_OPTS).filter(p => !peaks.includes(p.id)).slice(0, 12);
    return (res.length ? '<div class="pk-res">' + res.map(opt).join('') + '</div>' : '<p class="pk-sub">找不到「' + esc(qs) + '」。</p>') +
      '<button class="btn ghost sm" type="button" data-cppeak="' + esc(qs) + '">＋ 以「' + esc(qs) + '」作為自訂巔峰體式</button>';
  }
  function renderPeak(q) {
    const peaks = q.peaks || [], ids = peakIds(peaks);
    const need = peakNeeds(ids);
    const groups = { s: [], c: [], t: [] }; for (const k in need) groups[need[k]].push(k);
    const cands = prepCandidates(ids);
    const noRef = peaks.filter(p => typeof p === 'object' && !p.ref), withRef = peaks.filter(p => typeof p === 'object' && p.ref);
    const inSeq = new Set(q.items.map(it => it.id));
    const byMod = {};
    cands.filter(c => !inSeq.has(c.id)).slice(0, 14).forEach(c => { (byMod[c.mod] = byMod[c.mod] || []).push(c); });
    const pkBody =
      '<p class="pk-sub pk-intro">先選這堂課的重點體式，再找適合的準備動作。</p>' +
      '<div class="pk-row">' + peaks.map(p => typeof p === 'string'
        ? '<span class="pk-chip"><span class="mini">' + fig(p, 'mini') + '</span><button type="button" class="pk-nm" data-open="' + p + '">' + esc(POSE[p].zh) + '</button><button type="button" class="ib" data-unpeak="' + esc(peakKey(p)) + '" aria-label="移除巔峰體式' + esc(POSE[p].zh) + '">✕</button></span>'
        : '<span class="pk-chip pk-c">' + cIcon(null) + '<span class="pk-nm">' + esc(p.c) + '<span class="c-tag">自訂</span>' + (p.ref ? '<span class="pk-ref">參考：' + esc(POSE[p.ref].zh) + '</span>' : '') + '</span><button type="button" class="ib" data-unpeak="' + esc(peakKey(p)) + '" aria-label="移除巔峰體式' + esc(p.c) + '">✕</button></span>').join('') +
      '</div><div id="pkPick">' + (peaks.length < LIMITS.peaks
        ? fold('peak:pick', '<span class="pk-ft">' + (peaks.length ? '選擇／編輯巔峰體式' : '選擇巔峰體式') + '</span><span class="pk-sub">搜尋、推薦或自訂</span>',
          '<div class="pk-pick"><input id="peakQ" class="field search" type="search" placeholder="搜尋巔峰體式中文或梵文名稱" aria-label="搜尋巔峰體式（可以選所有內建體式）" autocomplete="off" value="' + esc(peakQText) + '">' +
          '<div class="pk-opts" id="peakOpts" aria-live="polite">' + peakOptsHTML(peakQText.trim(), peaks) + '</div></div>', false, 'pk-sf')
        : '<p class="pk-sub" style="margin:0">已選 ' + LIMITS.peaks + ' 個巔峰體式（上限）；按 ✕ 移除後可以再選。</p>') + '</div>' +
      (noRef.length ? '<p class="pk-sub pk-note">' + noRef.map(p => '「' + esc(p.c) + '」').join('') + '是自訂巔峰體式、沒有選擇參考體式，網站不提供它的肌肉分析與準備動作，請自行編排。</p>' : '') +
      (withRef.length ? '<p class="pk-sub pk-note">' + withRef.map(p => '「' + esc(p.c) + '」的準備動作是依參考體式「' + esc(POSE[p.ref].zh) + '」建議').join('；') + '，不是自訂體式本身的分析。</p>' : '') +
      (ids.length ? fold('peak:prep', '<span class="pk-ft">準備動作</span><span class="pk-sub">需要準備的肌肉與建議動作</span>', '<div class="pk-need"><div class="pk-lbl">需要準備的肌肉' + (withRef.length ? '（含參考體式）' : '') + '</div>' + ['s', 'c', 't'].filter(r => groups[r].length).map(r =>
        '<div class="mrow"><span><i class="sw ' + r + '"></i>' + ROLE_TXT[r] + '</span><div class="mchips">' + groups[r].map(k => '<span class="mchip ' + r + '">' + MUSCLES[k].zh + '</span>').join('') + '</div></div>').join('') + '</div>' +
        '<div class="pk-prep"><div class="pk-lbl">建議的準備動作（依模組，點「＋」加入對應模組）</div>' +
        (Object.keys(byMod).length ? MODULES.filter(m => byMod[m.k]).map(m => '<div class="pp-mod"><span class="pp-m">' + m.zh + '</span><div class="pp-list">' + byMod[m.k].map(c =>
          '<span class="pp"><button type="button" class="pp-nm" data-open="' + c.id + '" title="練到：' + esc(c.hits.map(k => MUSCLES[k].zh).join('、')) + '">' + esc(POSE[c.id].zh) + '</button><button type="button" class="pp-add" data-addmod="' + c.id + '|' + c.mod + '" aria-label="把' + esc(POSE[c.id].zh) + '加入' + m.zh + '">＋</button></span>').join('') + '</div></div>').join('')
          : '<p class="pk-sub" style="margin:4px 0 0">建議的準備動作都已經在序列裡了。</p>') + '</div>', false, 'pk-sf') +
        '<div class="pk-act"><button class="btn primary" type="button" id="draftBtn">依巔峰體式排出新序列</button><span class="pk-sub">會另存成新序列，不會改動目前這份</span></div>'
        : '');
    /* 整個巔峰體式區塊可以收合（只影響顯示，記在記憶體，切換頁籤時保留）；收合時仍顯示目前的巔峰體式 */
    $('#peakBox').innerHTML = fold('peak:box', '<span class="pk-sumt">巔峰體式</span><span class="pk-sumv">' + (peaks.length ? esc(peaks.map(peakName).join('・')) : '尚未選擇巔峰體式') + '</span>', pkBody, true, 'pk-fold');
  }
  $('#peakBox').addEventListener('input', e => {
    if (e.target.id !== 'peakQ') return;
    peakQText = e.target.value;
    $('#peakOpts').innerHTML = peakOptsHTML(peakQText.trim(), cur().peaks || []);
  });
  /* 選取／移除巔峰體式後整個區塊會重新渲染：
     1. 不把焦點送進搜尋欄（手機上會跳出鍵盤並把欄位捲進畫面），搜尋字保留在 peakQText；
     2. 以點擊所在的區塊（選擇區或整個巔峰區）為錨點補回位移，畫面不跳動（Safari 沒有 scroll anchoring）；
     3. 原按鈕被移除時，焦點留在同區相鄰的按鈕（鍵盤操作可以繼續，按鈕不會叫出螢幕鍵盤）。 */
  function rerenderPeak(sel, idx, fallback, top) {
    const anchor = () => (!top && $('#pkPick')) || $('#peakBox');   /* top：點的是區塊上方的 chip，改以整個區塊頂端為錨點 */
    const t0 = anchor().getBoundingClientRect().top;
    renderMine();
    const d = anchor().getBoundingClientRect().top - t0;
    if (Math.abs(d) > 1) window.scrollBy(0, d);
    const list = [...$('#peakBox').querySelectorAll(sel)].filter(b => b.getClientRects().length);
    const nb = list[Math.min(idx, list.length - 1)] || (fallback && fallback()) || $('#peakBox summary');
    if (nb) nb.focus({ preventScroll: true });
  }
  const lastUnpeak = () => { const a = $('#peakBox').querySelectorAll('[data-unpeak]'); return a[a.length - 1]; };
  $('#peakBox').addEventListener('click', e => {
    const q = cur();
    const idxOf = (b, sel) => [...$('#peakBox').querySelectorAll(sel)].filter(x => x.getClientRects().length).indexOf(b);
    const pk = e.target.closest('[data-peak]');
    if (pk) {
      if ((q.peaks || []).length >= LIMITS.peaks || (q.peaks || []).includes(pk.dataset.peak)) return;
      if (!own(POSE, pk.dataset.peak)) return;
      const i = Math.max(0, idxOf(pk, '[data-peak]'));
      q.peaks = (q.peaks || []).concat(pk.dataset.peak); touched();
      rerenderPeak('[data-peak]', i, lastUnpeak);
      toast('已設定巔峰體式「' + POSE[pk.dataset.peak].zh + '」');
      return;
    }
    const cp = e.target.closest('[data-cppeak]');
    if (cp) { openCustomForm('peak', { name: cp.dataset.cppeak }); return; }
    const u = e.target.closest('[data-unpeak]');
    if (u) {
      const i = Math.max(0, idxOf(u, '[data-unpeak]'));
      q.peaks = q.peaks.filter(p => peakKey(p) !== u.dataset.unpeak); touched();
      rerenderPeak('[data-unpeak]', i, () => $('#pkPick summary'), true);
      return;
    }
    const ad = e.target.closest('[data-addmod]');
    if (ad) {
      const [id, m] = ad.dataset.addmod.split('|'), i = Math.max(0, idxOf(ad, '[data-addmod]'));
      const t0 = ($('#pkPick') || $('#peakBox')).getBoundingClientRect().top;
      addToSeq(id, m);
      const d = ($('#pkPick') || $('#peakBox')).getBoundingClientRect().top - t0; if (Math.abs(d) > 1) window.scrollBy(0, d);
      const list = [...$('#peakBox').querySelectorAll('[data-addmod]')].filter(b => b.getClientRects().length);
      const nb = list[Math.min(i, list.length - 1)] || $('#peakBox [data-fold="peak:prep"] > summary'); if (nb) nb.focus({ preventScroll: true });
      return;
    }
    if (e.target.closest('#draftBtn')) {
      const peaks = JSON.parse(JSON.stringify(q.peaks)), ids = peakIds(peaks);
      if (!ids.length) return;
      const items = draftForPeaks(ids);
      /* 自訂巔峰體式有參考體式時：參考體式只用來建議準備動作，序列中的「巔峰體式」位置換成自訂體式本身 */
      const builtin = new Set(peaks.filter(p => typeof p === 'string'));
      peaks.filter(p => typeof p === 'object' && p.ref).forEach(p => {
        const at = items.findIndex(it => it.id === p.ref && it.note === '巔峰體式');
        const ci = { id: CID, c: { n: p.c }, mod: at >= 0 ? items[at].mod : 'finish' };
        if (at >= 0 && !builtin.has(p.ref)) items.splice(at, 1, ci); else items.splice(at >= 0 ? at + 1 : items.length - 2, 0, ci);
      });
      if (!createSeq('巔峰：' + peaks.map(p => peakName(p).replace(/（.*）/, '')).join('・'), items)) return;
      cur().peaks = peaks; save(); renderBuilder();
      toast(peaks.some(p => typeof p === 'object') ? '已排出新序列；自訂巔峰體式的準備動作是依參考體式建議，請再依實際需要調整' : '已排出新序列，可以再自由調整');
    }
  });

  /* analysis */
  const INV_IDS = ['salamba-sarvangasana', 'sirsasana', 'sirsasana-b', 'pincha-mayurasana', 'mukta-hasta-sirsasana', 'baddha-hasta-sirsasana', 'halasana'];
  function renderAnalysis(allItems, allPeaks) {
    /* 序列分析只涵蓋有內建解剖資料的體式：自訂體式不參與肌肉分析與編排提示（時間仍計入總長度） */
    const items = allItems.filter(it => !isC(it));
    const nC = allItems.length - items.length;
    const peaks = (allPeaks || []).filter(p => typeof p === 'string');
    const w = [];
    const cat = i => POSE[items[i].id].cat;
    const pos = i => allItems.indexOf(items[i]) + 1;   /* 提示中的「第幾個」用畫面上的編號（包含自訂體式） */
    if (items.length) {
      if (!['sun', 'stand'].includes(cat(0)) && !['warm', 'open'].includes(items[0].mod)) w.push('建議以拜日式或站立體式開始，先讓身體暖起來。');
      items.forEach((it, i) => {
        if (cat(i) === 'back' && !['urdhva-mukha'].includes(it.id)) {
          const nx = items[i + 1];
          if (!nx) w.push('序列最後是後彎，建議接前彎、扭轉或休息來中和脊椎。');
          else if (!['back', 'fold', 'twist', 'rest', 'hip', 'inv'].includes(POSE[nx.id].cat) && nx.id !== 'vinyasa') w.push('第 ' + pos(i) + ' 個「' + POSE[it.id].zh + '」是後彎，之後建議接前彎或扭轉來中和。');
        }
        if (cat(i) === 'arm' && !['chaturanga', 'vinyasa', 'nakrasana'].includes(it.id) && i < 3) w.push('「' + POSE[it.id].zh + '」放得很前面，手臂平衡建議在身體暖開之後再做。');
        if (INV_IDS.includes(it.id)) { const nx = items[i + 1]; if (nx && POSE[nx.id].cat === 'stand') w.push('第 ' + pos(i) + ' 個「' + POSE[it.id].zh + '」之後直接站起來，建議先接嬰兒式或坐姿讓血壓回穩。'); }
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
    (allPeaks || []).filter(p => typeof p === 'object' && !allItems.some(it => isC(it) && it.c.n === p.c)).forEach(p => w.push('自訂巔峰體式「' + p.c + '」還沒有放進序列。'));
    const total = allItems.reduce((a, it) => a + itemDur(it), 0);
    const head = (allItems.length ? '<li class="ok">共 ' + allItems.length + ' 個體式，' + fmtMin(total) + '（每息 ' + breathSec() + ' 秒）</li>' : '') +
      (nC ? '<li class="ok">序列分析只涵蓋有內建解剖資料的體式；' + nC + ' 個自訂體式或呼吸法不列入肌肉分析與編排提示（時間有計入）。</li>' : '');
    $('#warns').innerHTML = head + ([...new Set(w)].slice(0, 8).map(x => '<li>' + esc(x) + '</li>').join('') || (allItems.length ? '<li class="ok">序列結構看起來很平衡。</li>' : '<li class="ok">加入體式後，這裡會提示編排上要注意的地方。</li>'));
    const load = {};
    for (const it of items) { const p = POSE[it.id]; for (const k in p.roles) { load[k] = load[k] || { s: 0, c: 0 }; load[k][p.roles[k] === 's' ? 's' : 'c'] += it.br * (it.reps || 1); } }
    const arr = Object.keys(load).map(k => ({ k, s: load[k].s, c: load[k].c, t: load[k].s + load[k].c })).sort((a, b) => b.t - a.t).slice(0, 8);
    const max = arr.length ? arr[0].t : 1;
    $('#bars').innerHTML = arr.length ? arr.map(a =>
      '<div class="bar"><span>' + MUSCLES[a.k].zh + '</span><span class="tr" title="伸展 ' + a.s + ' 息・收縮與穩定 ' + a.c + ' 息"><i class="s" style="width:' + (a.s / max * 100) + '%"></i><i class="c" style="width:' + (a.c / max * 100) + '%"></i></span><span class="v">' + a.t + '</span></div>').join('') +
      '<div class="legend" style="margin-top:4px"><span><i class="sw s"></i>伸展</span><span><i class="sw c"></i>收縮・穩定</span><span>數字＝呼吸數</span></div>'
      : '<p style="color:var(--muted);margin:0;font-size:13px">加入體式後會顯示各肌群的累計負荷。</p>';
  }

  /* ---------- 資料說明（頁尾總體參考資料） ---------- */
  $('#builderNote').textContent = CONTENT_NOTES.builder;
  /* 頁尾：資料說明與參考來源、使用聲明（全站只在這裡出現一次；個別體式與呼吸法的注意事項留在原位） */
  const IC_BOOK = '<svg class="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/></svg>';
  const IC_INFO = '<svg class="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
  $('#footRefs').innerHTML =
    fold('src:footer', IC_BOOK + '資料說明與參考來源',
      [CONTENT_NOTES.anatomy, CONTENT_NOTES.benefits, CONTENT_NOTES.breath, CONTENT_NOTES.ashtanga, CONTENT_NOTES.chant,
        '下列參考資料只支持各自標示「適用於」的內容；沒有列出參考資料的內容（包括大部分肌肉作用、體式名稱與練習方法）尚未經過專業教材查證，會持續核對後更新，無法查證的說法會移除。']
        .map(n => '<p>' + esc(n) + '</p>').join('') + '<p>參考資料：</p><ul>' + Object.keys(REFS).map(refItem).join('') + '</ul>', false, 'note-fold src-fold foot-fold') +
    fold('disc:footer', IC_INFO + '使用聲明',
      '<p>本網站提供瑜伽學習及教學備課參考，內容不構成醫療診斷或個別化的運動建議。</p>' +
      '<p>解剖圖是簡化的教學示意圖，標示的肌肉作用尚未全部經過專業教材查證，實際用到的肌肉會因個人體態與施力方式而不同。</p>' +
      '<p>' + esc(CONTENT_NOTES.caution) + '</p>', false, 'note-fold foot-fold');

  /* ---------- boot ---------- */
  if (storageReadErr) saveFailed(storageReadErr);   /* 連讀取都不允許（隱私設定等）：一開始就提醒 */
  initHist();
  $('#tabCount').textContent = cur().items.length;
  route();
  initShare();
  initCloud();
})();
