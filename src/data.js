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
