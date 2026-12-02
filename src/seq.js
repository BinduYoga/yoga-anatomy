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
