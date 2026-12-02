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
