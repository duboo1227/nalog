// 🩺 케이스 같이 보기 — 데모 모드 (/share?demo)
// 로그인 없이 둘러보는 용도. 진짜 서버 대신 브라우저 안의 가짜 데이터로 동작하고, 아무것도 저장하지 않는다.
// 이미지는 실제 환자 영상이 아니라 캔버스로 그린 '초음파 느낌' 그림.
(function () {
"use strict";
const ME = "demo-me", EJ = "demo-ej", DH = "demo-dh", SJ = "demo-sj";
const ago = (d, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString();
const day = d => new Date(Date.now() - d * 864e5 + 9 * 36e5).toISOString().slice(0, 10);

/* ---------- 가짜 초음파 그림 ---------- */
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function usImage(seed, kind) {
  const W = 640, H = 480, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), r = rng(seed);
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  const cx = W / 2, top = 40, R = 420, a0 = -0.62, a1 = 0.62;
  const linear = kind === "thyroid" || kind === "breast" || kind === "carotid";
  // 부채꼴(복부) 또는 직사각형(선형 탐촉자) 모양으로 스펙클 뿌리기
  const inside = (x, y) => linear ? (x > 70 && x < W - 70 && y > top && y < top + 400)
    : (() => { const dx = x - cx, dy = y - top; const d = Math.hypot(dx, dy), a = Math.atan2(dx, dy); return d > 30 && d < R && a > a0 && a < a1; })();
  const img = g.getImageData(0, 0, W, H), px = img.data;
  const shapes = [];
  if (kind === "thyroid") { shapes.push({ x: 300, y: 220, rx: 52, ry: 66, v: 0.28 }); }
  if (kind === "breast") { shapes.push({ x: 330, y: 200, rx: 78, ry: 40, v: 0.22 }); }
  if (kind === "gb") { shapes.push({ x: 330, y: 240, rx: 120, ry: 60, v: 0.03 }); }
  if (kind === "liver") { shapes.push({ x: 260, y: 260, rx: 40, ry: 36, v: 1.5 }); }
  if (kind === "carotid") { shapes.push({ x: 320, y: 230, rx: 260, ry: 42, v: 0.04 }); }
  if (kind === "kidney") { shapes.push({ x: 320, y: 250, rx: 150, ry: 70, v: 0.8 }, { x: 320, y: 250, rx: 70, ry: 26, v: 1.6 }); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    let base = 0.55 - (y - top) / 1400;
    if (linear && y < top + 40) base = 0.75;                                   // 피부·피하층
    for (const s of shapes) { const q = ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2; if (q < 1) base = base * s.v + (s.v > 1 ? 0 : 0.02); }
    if (kind === "gb") { const q = ((x - 350) / 26) ** 2 + ((y - 268) / 22) ** 2; if (q < 1) base = 1.5; if (x > 326 && x < 374 && y > 290) base *= 0.15; }   // 담석+후방음영
    if (kind === "carotid" && y > 255 && y < 268 && x > 260 && x < 380) base = 1.1;                                             // 플라크
    const v = Math.max(0, Math.min(255, 255 * base * (0.35 + r() * 1.1)));
    const i = (y * W + x) * 4; px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (kind === "thyroid") { g.fillStyle = "#fff"; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(280 + r() * 45, 195 + r() * 55, 2 + r() * 1.5, 0, 7); g.fill(); } }
  // 화면 글씨 (환자정보 대신 'DEMO')
  g.fillStyle = "rgba(255,255,255,.85)"; g.font = "bold 18px sans-serif"; g.fillText("DEMO · 예시 그림", 16, 26);
  g.font = "14px sans-serif"; g.fillText({ thyroid: "THY  Rt  L15", breast: "BR  Lt 2H  L12", gb: "ABD  GB  C5", liver: "ABD  LIVER  C5", carotid: "CA  Lt  L9", kidney: "ABD  Rt KID  C5" }[kind] || "", W - 170, 26);
  g.strokeStyle = "#ffd84a"; g.lineWidth = 2; g.setLineDash([4, 4]);
  if (kind === "thyroid") { g.beginPath(); g.moveTo(248, 220); g.lineTo(352, 220); g.moveTo(300, 154); g.lineTo(300, 286); g.stroke(); g.setLineDash([]); g.fillStyle = "#ffd84a"; g.fillText("D1 1.04cm  D2 1.32cm", 20, H - 20); }
  if (kind === "breast") { g.beginPath(); g.moveTo(252, 200); g.lineTo(408, 200); g.stroke(); g.setLineDash([]); g.fillStyle = "#ffd84a"; g.fillText("D1 1.56cm", 20, H - 20); }
  return c.toDataURL("image/jpeg", 0.82);
}
const IMGS = {};
const img = (key, seed, kind) => { const p = `demo/${key}.jpg`; IMGS[p] = () => usImage(seed, kind); return p; };

/* ---------- 가짜 데이터 ---------- */
const db = {
  share_members: [
    { user_id: ME, nickname: "구경꾼" }, { user_id: EJ, nickname: "은정쌤" }, { user_id: DH, nickname: "다혜쌤" }, { user_id: SJ, nickname: "수지초음파" }
  ],
  cases: [
    { id: "dc1", user_id: EJ, date: day(0), region: "갑상선", cls: "K-TIRADS 5", title: "우엽 결절, 미세석회화 + taller-than-wide", shared: true,
      findings: "Rt. lobe mid, 1.0 × 1.3 cm solid marked hypoechoic nodule\ntaller-than-wide(+), irregular margin, microcalcifications(+)\nNo suspicious LN.\n\nRt. thyroid nodule, K-TIRADS 5 → FNA recommended",
      memo: "K-TIRADS 2023 개정판 다시 봄\n- 고위험 소견: microcalcification, taller-than-wide(비평행), spiculated/microlobulated margin\n- 1cm 이상이면 FNA 권고\n원장님: 석회화는 줌인해서 한 장 더 남기기", tags: ["석회화", "FNA"],
      images: [img("thy1", 11, "thyroid"), img("thy2", 12, "thyroid")] },
    { id: "dc2", user_id: DH, date: day(1), region: "유방", cls: "BI-RADS 3", title: "좌측 2시 oval circumscribed mass", shared: true,
      findings: "Lt. 2H, 3cm FN, 1.6 × 0.8 cm oval, parallel, circumscribed hypoechoic mass\nNo posterior feature, no vascularity\n\nProbably fibroadenoma, BI-RADS 3 → 6개월 f/u",
      memo: "BI-RADS 3 조건 정리\n- oval + parallel + circumscribed + (posterior 변화 없음)\n- 6-6-12개월 f/u\n감별: complicated cyst → 도플러·압박으로 확인", tags: ["섬유선종", "f/u"],
      images: [img("br1", 21, "breast")] },
    { id: "dc3", user_id: ME, date: day(2), region: "상복부", cls: "", title: "GB stone, 후방음영 뚜렷", shared: true,
      findings: "GB: 2.0 cm echogenic stone with posterior acoustic shadowing, mobile\nGB wall 2 mm, no pericholecystic fluid\n\nGallstone, no evidence of acute cholecystitis",
      memo: "WES sign vs 일반 담석 구분해서 다시 정리하기\nSonographic Murphy sign 같이 확인하는 습관", tags: ["담석"],
      images: [img("gb1", 31, "gb")] },
    { id: "dc4", user_id: SJ, date: day(3), region: "경동맥", cls: "", title: "좌측 CCA bifurcation 플라크", shared: true,
      findings: "Lt. CCA bulb: 2.1 mm heterogeneous plaque, < 50% stenosis\nIMT 0.9 mm\n\nLt. carotid plaque, mild",
      memo: "IMT 측정 위치: far wall, bulb 1cm 아래\n플라크 정의(국내 실무 vs 교과서) 정리 필요", tags: ["IMT"],
      images: [img("ca1", 41, "carotid")] },
    { id: "dc5", user_id: EJ, date: day(5), region: "상복부", cls: "", title: "간 hyperechoic nodule (hemangioma 의심)", shared: true,
      findings: "Liver S6, 1.1 cm well-defined homogeneous hyperechoic nodule\n\nProbable hemangioma → 비교 영상 or 추적",
      memo: "전형적 혈관종: 경계 명확, 균질 고에코, 후방 증강\n간경변 환자면 HCC 감별 필요 → 다른 검사 권고", tags: ["혈관종"],
      images: [img("lv1", 51, "liver")] },
    { id: "dc6", user_id: DH, date: day(7), region: "하복부", cls: "", title: "우측 신장 정상 해부 (교육용)", shared: true,
      findings: "Rt. kidney 10.8 cm, normal cortical echo, no hydronephrosis, no stone",
      memo: "신장 길이 정상 범위, 피질 두께 재는 위치 같이 보기", tags: ["정상"],
      images: [img("kd1", 61, "kidney")] }
  ],
  case_comments: [
    { id: "cm1", case_id: "dc1", user_id: DH, body: "석회화 진짜 선명하다… 줌인 사진 좋다", created_at: ago(0, 3) },
    { id: "cm2", case_id: "dc1", user_id: ME, body: "::sticker:fire::", created_at: ago(0, 2) },
    { id: "cm3", case_id: "dc1", user_id: SJ, body: "LN도 레벨 VI까지 봤어? 나는 이런 케이스면 중앙경부 꼭 확인함", created_at: ago(0, 1) },
    { id: "cm4", case_id: "dc2", user_id: EJ, body: "posterior enhancement 살짝 있는 것 같기도? 도플러는 정말 없었어?", created_at: ago(1, 2) },
    { id: "cm5", case_id: "dc2", user_id: DH, body: "응 혈류 없었어! 압박하면 모양도 살짝 변했음", created_at: ago(1, 1) },
    { id: "cm6", case_id: "dc3", user_id: EJ, body: "::sticker:100::", created_at: ago(2, 1) },
    { id: "cm7", case_id: "dc4", user_id: ME, body: "::sticker:study::", created_at: ago(3, 1) }
  ],
  share_reactions: [
    { target_id: "dc1", kind: "case", user_id: DH, emoji: "❤️" }, { target_id: "dc1", kind: "case", user_id: SJ, emoji: "🔥" }, { target_id: "dc1", kind: "case", user_id: ME, emoji: "❤️" },
    { target_id: "dc2", kind: "case", user_id: EJ, emoji: "👍" }, { target_id: "dc3", kind: "case", user_id: SJ, emoji: "🤯" },
    { target_id: "cm1", kind: "comment", user_id: EJ, emoji: "😂" }, { target_id: "cm3", kind: "comment", user_id: EJ, emoji: "🙏" }, { target_id: "cm5", kind: "comment", user_id: EJ, emoji: "👍" }
  ]
};
let seq = 100;

/* ---------- 가짜 Supabase (쓰는 기능만) ---------- */
function query(table) {
  const st = { op: "select", filters: [], order: null, limit: null, single: false, payload: null, ret: false };
  const q = {
    select() { if (st.op !== "select") st.ret = true; return q; },
    eq(k, v) { st.filters.push(r => r[k] === v); return q; },
    in(k, vs) { st.filters.push(r => vs.includes(r[k])); return q; },
    match(o) { st.filters.push(r => Object.keys(o).every(k => r[k] === o[k])); return q; },
    order(k, o) { st.order = [k, o && o.ascending === false ? -1 : 1]; return q; },
    limit(n) { st.limit = n; return q; },
    single() { st.single = true; return q; },
    insert(p) { st.op = "insert"; st.payload = p; return q; },
    upsert(p) { st.op = "upsert"; st.payload = p; return q; },
    update(p) { st.op = "update"; st.payload = p; return q; },
    delete() { st.op = "delete"; return q; },
    then(res, rej) { return Promise.resolve(run()).then(res, rej); }
  };
  function run() {
    const rows = db[table] || (db[table] = []);
    const pass = r => st.filters.every(f => f(r));
    if (st.op === "insert") {
      const list = [].concat(st.payload).map(p => Object.assign({ id: "dx" + (++seq), user_id: ME, created_at: new Date().toISOString() }, p));
      rows.push(...list); return { data: st.single ? list[0] : list, error: null };
    }
    if (st.op === "upsert") {
      const p = Object.assign({}, st.payload); const i = rows.findIndex(r => r.id === p.id);
      if (i >= 0) rows[i] = Object.assign(rows[i], p); else rows.push(p);
      return { data: st.single ? p : [p], error: null };
    }
    if (st.op === "update") { rows.filter(pass).forEach(r => Object.assign(r, st.payload)); return { data: null, error: null }; }
    if (st.op === "delete") { for (let i = rows.length - 1; i >= 0; i--) if (pass(rows[i])) rows.splice(i, 1); return { data: null, error: null }; }
    let out = rows.filter(pass).map(r => Object.assign({}, r));
    if (st.order) { const [k, d] = st.order; out.sort((a, b) => String(a[k] ?? "").localeCompare(String(b[k] ?? "")) * d); }
    if (st.limit) out = out.slice(0, st.limit);
    return { data: st.single ? out[0] || null : out, error: null };
  }
  return q;
}
const blobs = {};
window.makeShareDemo = function () {
  const session = { user: { id: ME, email: "demo@example.com" } };
  return {
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null }),
      signInWithPassword: async () => ({ error: null }),
      signInWithOtp: async () => ({ error: null }),
      updateUser: async () => ({ error: { message: "데모에서는 비밀번호를 바꿀 수 없어" } })
    },
    rpc: async (fn, args) => { if (fn === "join_share") { db.share_members[0].nickname = (args.p_nick || "").trim() || db.share_members[0].nickname; return { data: true, error: null }; } return { data: null, error: null }; },
    from: query,
    storage: {
      from: () => ({
        createSignedUrls: async paths => ({ data: paths.map(p => ({ path: p, signedUrl: blobs[p] || (IMGS[p] ? (blobs[p] = IMGS[p]()) : "") })), error: null }),
        upload: async (path, file) => { blobs[path] = URL.createObjectURL(file); return { data: { path }, error: null }; },
        remove: async () => ({ data: null, error: null })
      })
    }
  };
};
})();
