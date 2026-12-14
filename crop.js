// ✂️ 케이스 사진·동영상 올리기 전에 위·아래 잘라내기 (환자정보 띠 가리기)
// window.cropMedia(file) → Promise<File | null>  (null = 이 파일은 올리지 않음)
// 사진: 캔버스로 바로 잘라 JPEG로. 동영상: 잘린 화면을 브라우저 안에서 다시 녹화(MediaRecorder) → mp4(가능하면) / webm.
// 원본은 서버에 올라가지 않는다. 마지막으로 정한 자르기 높이는 이 브라우저에 기억해 둔다.
(function () {
"use strict";
const KEY = "crop.frac.v1";
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.top >= 0 && v.bot >= 0 && v.top + v.bot < 0.9) return v; } catch (_) {} return { top: 0.1, bot: 0 }; };
const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} };
const VID_RE = /\.(mp4|mov|m4v|webm|3gp)$/i;
const isVideo = f => (f.type || "").startsWith("video/") || VID_RE.test(f.name || "");
const isImage = f => (f.type || "").startsWith("image/");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const base = n => (n || "case").replace(/\.[^.]+$/, "");

function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  const c = ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  for (const m of c) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (_) {} }
  return null;
}
const canRecord = () => !!(pickMime() && HTMLCanvasElement.prototype.captureStream);

function ui(file, video, rest) {
  const wrap = document.createElement("div");
  wrap.className = "cropmodal";
  wrap.innerHTML = `<div class="cropsheet" role="dialog" aria-modal="true" aria-labelledby="cropTitle">
    <div class="crophead"><b id="cropTitle">✂️ ${video ? "동영상" : "사진"} 자르고 올리기</b><span class="muted">${esc(file.name || "")}</span></div>
    <div class="cropstage"><div class="cropbox">
      ${video ? `<video class="cropmedia" muted playsinline loop autoplay></video>` : `<img class="cropmedia" alt="자를 사진">`}
      <div class="cropshade top"></div><div class="cropshade bot"></div>
      <div class="cropline top" tabindex="0" aria-label="위쪽 자르는 선"><span>위 ✂️ 끌어서 맞추기</span></div>
      <div class="cropline bot" tabindex="0" aria-label="아래쪽 자르는 선"><span>아래 ✂️</span></div>
    </div></div>
    <div class="cropinfo muted" id="cropInfo"></div>
    <div class="cropprog" hidden><div class="cropbar"><i></i></div><span>잘라서 다시 만드는 중… 창 닫지 마</span></div>
    <div class="cropbtns">
      ${rest ? `<button type="button" class="btn primary cropall" data-c="all">✂️ ${rest + 1}개 전부 이 높이로 자르기</button>` : ""}
      <button type="button" class="btn${rest ? "" : " primary"}" data-c="ok">${rest ? "이 파일만 자르기" : video ? "잘라서 올리기" : "이대로 올리기"}</button>
      <button type="button" class="btn" data-c="raw">자르지 않고 올리기</button>
      <button type="button" class="btn ghost" data-c="skip">이 파일 빼기</button>
    </div>
    ${rest ? `<div class="muted" style="font-size:12px">한 번에 ${rest + 1}개를 골랐어. 첫 파일로 높이를 맞추고 맨 위 버튼을 누르면 나머지도 같은 높이로 잘려.</div>` : ""}
    ${video && !canRecord() ? `<div class="notice">이 브라우저는 동영상 자르기를 지원하지 않아. 크롬이나 사파리 최신 버전에서 해줘. (자르지 않고 올리거나 빼기만 가능)</div>` : ""}
  </div>`;
  document.body.appendChild(wrap);
  return wrap;
}

window.cropMedia = function (file, opts) {
  opts = opts || {}; window.cropMedia.applyAll = null;
  if (!file || !(isImage(file) || isVideo(file)) || /gif|svg/.test(file.type || "")) return Promise.resolve(file);
  const video = isVideo(file);
  return new Promise(resolve => {
    const frac = load();
    const el = ui(file, video, opts.rest || 0), media = el.querySelector(".cropmedia"), box = el.querySelector(".cropbox");
    const url = URL.createObjectURL(file);
    media.src = url;
    const finish = out => { try { media.pause && media.pause(); } catch (_) {} URL.revokeObjectURL(url); el.remove(); document.removeEventListener("keydown", onKey); resolve(out); };
    const onKey = e => { if (e.key === "Escape") finish(null); };
    document.addEventListener("keydown", onKey);

    function draw() {
      el.querySelector(".cropshade.top").style.height = frac.top * 100 + "%";
      el.querySelector(".cropshade.bot").style.height = frac.bot * 100 + "%";
      el.querySelector(".cropline.top").style.top = frac.top * 100 + "%";
      el.querySelector(".cropline.bot").style.top = (1 - frac.bot) * 100 + "%";
      const w = media.naturalWidth || media.videoWidth, h = media.naturalHeight || media.videoHeight;
      el.querySelector("#cropInfo").textContent = w ? `위 ${Math.round(frac.top * 100)}% · 아래 ${Math.round(frac.bot * 100)}% 잘라냄 → ${w} × ${Math.round(h * (1 - frac.top - frac.bot))}` : "불러오는 중…";
    }
    const drag = which => e => {
      e.preventDefault();
      const r = box.getBoundingClientRect();
      const move = ev => {
        const y = Math.min(1, Math.max(0, ((ev.touches ? ev.touches[0].clientY : ev.clientY) - r.top) / r.height));
        if (which === "top") frac.top = Math.min(y, 0.9 - frac.bot); else frac.bot = Math.min(1 - y, 0.9 - frac.top);
        frac.top = Math.max(0, frac.top); frac.bot = Math.max(0, frac.bot); draw();
      };
      const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
      move(e);
    };
    ["top", "bot"].forEach(w => {
      const line = el.querySelector(".cropline." + w);
      line.addEventListener("pointerdown", drag(w));
      line.addEventListener("keydown", e => {
        const d = e.key === "ArrowUp" ? -0.01 : e.key === "ArrowDown" ? 0.01 : 0; if (!d) return; e.preventDefault();
        if (w === "top") frac.top = Math.min(0.9 - frac.bot, Math.max(0, frac.top + d)); else frac.bot = Math.min(0.9 - frac.top, Math.max(0, frac.bot - d));
        draw();
      });
    });
    media.addEventListener(video ? "loadedmetadata" : "load", draw);
    media.addEventListener("error", () => { el.querySelector("#cropInfo").textContent = "이 파일은 미리보기를 못 해. '자르지 않고 올리기'나 '빼기'를 골라줘."; el.querySelector('[data-c="ok"]').disabled = true; });
    draw();

    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-c]"); if (!b) return;
      const c = b.dataset.c;
      if (c === "skip") return finish(null);
      if (c === "raw") return finish(file);
      if (c === "all") window.cropMedia.applyAll = { top: frac.top, bot: frac.bot };
      if (frac.top + frac.bot < 0.005) return finish(file);
      save({ top: frac.top, bot: frac.bot });
      el.querySelectorAll("button").forEach(x => { x.disabled = true; });
      try {
        const out = video ? await cropVideo(media, frac, file, p => { el.querySelector(".cropprog").hidden = false; el.querySelector(".cropbar i").style.width = Math.round(p * 100) + "%"; }) : await cropImage(media, frac, file);
        finish(out);
      } catch (err) {
        el.querySelectorAll("button").forEach(x => { x.disabled = false; });
        el.querySelector(".cropprog").hidden = true;
        el.querySelector("#cropInfo").textContent = "자르지 못했어: " + (err && err.message || err) + " · 다시 하거나 '자르지 않고 올리기'를 골라줘.";
      }
    });
  });
};

// 같은 높이로 바로 자르기 (화면 없이, 동영상이면 진행 막대만)
window.cropApply = async function (file, frac, label) {
  if (!file || !(isImage(file) || isVideo(file)) || /gif|svg/.test(file.type || "") || frac.top + frac.bot < 0.005) return file;
  const url = URL.createObjectURL(file);
  let ov = null;
  try {
    if (isVideo(file)) {
      ov = document.createElement("div"); ov.className = "cropmodal";
      ov.innerHTML = `<div class="cropsheet"><b>✂️ ${esc(label || "동영상 자르는 중")}</b><span class="muted" style="font-size:12px">${esc(file.name || "")}</span><div class="cropbar"><i></i></div><span class="muted" style="font-size:12.5px">영상 길이만큼 걸려. 창 닫지 마</span></div>`;
      document.body.appendChild(ov);
      const v = document.createElement("video"); v.src = url;
      return await cropVideo(v, frac, file, p => { ov.querySelector(".cropbar i").style.width = Math.round(p * 100) + "%"; });
    }
    const img = new Image(); img.src = url;
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("이미지를 읽지 못했어")); });
    return await cropImage(img, frac, file);
  } finally { URL.revokeObjectURL(url); if (ov) ov.remove(); }
};

function cropImage(img, frac, file) {
  const w = img.naturalWidth, h = img.naturalHeight, sy = Math.round(h * frac.top), sh = Math.round(h * (1 - frac.top - frac.bot));
  const c = document.createElement("canvas"); c.width = w; c.height = sh;
  c.getContext("2d").drawImage(img, 0, sy, w, sh, 0, 0, w, sh);
  return new Promise((res, rej) => c.toBlob(b => b ? res(new File([b], base(file.name) + "-crop.jpg", { type: "image/jpeg" })) : rej(new Error("이미지 변환 실패")), "image/jpeg", 0.92));
}

async function cropVideo(src, frac, file, onProgress) {
  const mime = pickMime();
  if (!mime || !HTMLCanvasElement.prototype.captureStream) throw new Error("이 브라우저는 동영상 자르기를 지원하지 않아");
  // 녹화용 영상은 따로 (미리보기와 섞이지 않게)
  const v = document.createElement("video");
  v.muted = true; v.playsInline = true; v.src = src.src; v.preload = "auto";
  await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error("영상을 읽지 못했어")); });
  const W = v.videoWidth, H = v.videoHeight, sy = Math.round(H * frac.top), sh = Math.round(H * (1 - frac.top - frac.bot));
  const scale = Math.min(1, 1280 / W);                        // 너무 크면 1280px 폭으로
  const cw = Math.round(W * scale / 2) * 2, ch = Math.round(sh * scale / 2) * 2;   // 코덱 때문에 짝수
  const c = document.createElement("canvas"); c.width = cw; c.height = ch;
  const g = c.getContext("2d");
  const stream = c.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000 });
  const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = res; });
  const paint = () => g.drawImage(v, 0, sy, W, sh, 0, 0, cw, ch);
  v.currentTime = 0;
  await new Promise(res => { v.onseeked = res; setTimeout(res, 400); });
  paint(); rec.start(250);
  let stop = false;
  const loop = () => {
    if (stop) return; paint();
    if (v.duration) onProgress(Math.min(1, v.currentTime / v.duration));
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(loop); else requestAnimationFrame(loop);
  };
  await v.play();
  loop();
  await new Promise(res => { v.onended = res; });
  stop = true; paint(); onProgress(1);
  await new Promise(r => setTimeout(r, 150));
  rec.stop(); await done;
  stream.getTracks().forEach(t => t.stop());
  const type = mime.split(";")[0], ext = type === "video/mp4" ? "mp4" : "webm";
  const blob = new Blob(chunks, { type });
  if (!blob.size) throw new Error("녹화 결과가 비었어");
  return new File([blob], base(file.name) + "-crop." + ext, { type });
}
})();
