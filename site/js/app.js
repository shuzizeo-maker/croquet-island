import { SITE, GRADES, GRADE_NAME, TRACKS, ISLANDS, UNIT6, placeholderIsland, genMath } from './content.js';
import { THEMES, themeById, applyCssVars } from './themes.js';
import { createScene } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (t, a = {}, h = '') => { const e = document.createElement(t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 狀態與儲存 ----------
const defaults = { grade: 6, themeMode: 'random', themeId: 'dawn', name: '', vol: 60, track: 'eve', motion: false, progress: {} };
let store = { ...defaults };
let storageOK = true;
try { Object.assign(store, JSON.parse(localStorage.getItem(SITE.storageKey) || '{}')); } catch { storageOK = false; }
function save() { try { localStorage.setItem(SITE.storageKey, JSON.stringify(store)); } catch { storageOK = false; } }
const pk = (id) => `${store.grade}:${id}`;
const prog = (id) => store.progress[pk(id)] || { read: false, best: 0 };
const COURSES = ISLANDS.filter(i => i.kind !== 'hub');
const doneCount = () => COURSES.filter(i => { const p = prog(i.id); return p.read && p.best >= SITE.passRate; }).length;

// ---------- 內容取得 ----------
function islandData(id) {
  if (store.grade === 6 && UNIT6.islands[id]) return UNIT6.islands[id];
  const p = placeholderIsland(id, store.grade);
  if (id === 'math') { p.quiz = genMath(store.grade, 5); p.generator = true; p.sample = true; }
  if (id === 'hub') return UNIT6.islands.hub;
  return p;
}

// ---------- 配色 ----------
const themeSel = $('#themeSel');
themeSel.innerHTML = `<option value="random">🎲 每次隨機</option>` + THEMES.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
let current;
function pickTheme() {
  current = store.themeMode === 'random' ? THEMES[Math.floor(Math.random() * THEMES.length)] : themeById(store.themeId);
  themeSel.value = store.themeMode === 'random' ? 'random' : store.themeId;
}
function paintTheme() { applyCssVars(current); scene && scene.setTheme(current); }
themeSel.addEventListener('change', () => {
  if (themeSel.value === 'random') { store.themeMode = 'random'; current = THEMES[Math.floor(Math.random() * THEMES.length)]; }
  else { store.themeMode = 'fixed'; store.themeId = themeSel.value; current = themeById(themeSel.value); }
  save(); paintTheme();
});

// ---------- 年級 ----------
const gradeSel = $('#gradeSel');
gradeSel.innerHTML = GRADES.map(g => `<option value="${g}">${GRADE_NAME[g]}年級</option>`).join('');
gradeSel.value = store.grade;
gradeSel.addEventListener('change', () => { store.grade = +gradeSel.value; save(); renderCards(); });

// ---------- 時鐘 ----------
const fmt = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
setInterval(() => { $('#clock').textContent = '🕒 ' + fmt.format(new Date()); }, 1000);
$('#clock').textContent = '🕒 ' + fmt.format(new Date());
$('#verChip').textContent = 'v' + SITE.version; $('#verFoot').textContent = 'v' + SITE.version;

// ---------- 音樂 ----------
const audio = new Audio(); audio.preload = 'none'; audio.loop = false;
const trackSel = $('#trackSel'), musicBtn = $('#musicBtn'), vol = $('#vol');
trackSel.innerHTML = TRACKS.map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join('');
if (!TRACKS.find(t => t.id === store.track)) store.track = TRACKS[0].id;
trackSel.value = store.track; vol.value = store.vol; audio.volume = store.vol / 100;
const trackOf = () => TRACKS.find(t => t.id === trackSel.value);
function setMusicUI(on) { musicBtn.textContent = on ? '♫ 音樂播放中' : '♫ 點擊播放'; musicBtn.setAttribute('aria-pressed', on); }
async function play() { if (!audio.src.endsWith(trackOf().file)) audio.src = trackOf().file; try { await audio.play(); setMusicUI(true); } catch { setMusicUI(false); } }
musicBtn.addEventListener('click', () => { if (audio.paused) play(); else { audio.pause(); setMusicUI(false); } });
trackSel.addEventListener('change', () => { store.track = trackSel.value; save(); audio.src = trackOf().file; if (musicBtn.getAttribute('aria-pressed') === 'true') play(); });
audio.addEventListener('ended', () => { const i = TRACKS.findIndex(t => t.id === trackSel.value); trackSel.value = TRACKS[(i + 1) % TRACKS.length].id; store.track = trackSel.value; audio.src = trackOf().file; play(); });
vol.addEventListener('input', () => { audio.volume = vol.value / 100; store.vol = +vol.value; save(); });

// ---------- 減少動態 ----------
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = store.motion || mq.matches;
function paintMotion() { $('#motionBtn').setAttribute('aria-pressed', reduced); document.documentElement.classList.toggle('reduced', reduced); scene && scene.setReduced(reduced); }
$('#motionBtn').addEventListener('click', () => { reduced = !reduced; store.motion = reduced; save(); paintMotion(); });

// ---------- 場景 ----------
let scene = null;
const stage = $('#stage');
try {
  scene = createScene(stage, { islands: ISLANDS, onPick: (id) => { scene.focus(id); setTimeout(() => openIsland(id), reduced ? 0 : 650); }, emblemUrl: 'img/emblem.png' });
} catch (e) { console.warn('3D 初始化失敗', e); scene = null; }
if (!scene) $('#nogl').hidden = false;

pickTheme(); paintTheme(); paintMotion();

document.querySelectorAll('[data-act=start]').forEach(b => b.addEventListener('click', () => { scene && scene.focus('chinese'); setTimeout(() => openIsland('chinese'), reduced ? 0 : 600); }));
document.querySelectorAll('[data-act=list]').forEach(b => b.addEventListener('click', () => $('#guide').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })));
$('#zIn').addEventListener('click', () => scene && scene.zoom(0.85));
$('#zOut').addEventListener('click', () => scene && scene.zoom(1.18));
$('#zFit').addEventListener('click', () => { scene && scene.overview(); setModeUI('free'); });
$('#backOverview').addEventListener('click', () => { scene && scene.overview(); setModeUI('free'); });
function setModeUI(m) {
  document.querySelectorAll('.modes .chip').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  const cap = $('#caption'); const txt = scene ? scene.captions[m] : '';
  cap.hidden = !txt; $('#capText').textContent = txt; $('#heroCopy').classList.toggle('dim', m !== 'free');
}
document.querySelectorAll('.modes .chip').forEach(b => b.addEventListener('click', () => {
  if (!scene) return; const m = b.classList.contains('on') ? 'free' : b.dataset.mode; scene.setMode(m); setModeUI(m);
}));

// ---------- 島嶼卡片 ----------
function renderCards() {
  const wrap = $('#cards'); wrap.innerHTML = '';
  ISLANDS.forEach(isl => {
    const p = prog(isl.id), ok = p.read && p.best >= SITE.passRate;
    const d = islandData(isl.id);
    const b = el('button', { class: 'card' + (ok ? ' done' : ''), type: 'button', 'data-id': isl.id },
      `<div class="card-art" data-k="${isl.kind}"><span class="no">${String(isl.no).padStart(2, '0')} / ${isl.subject}</span><span class="ico">${isl.icon}</span></div>
       <div class="card-b"><h3>${isl.name}</h3><p>${esc(d.goal)}</p>
       <div class="st">${isl.kind === 'hub' ? '護照與證書' : ok ? '✓ 已完成' : p.read ? `已讀 · 最高 ${Math.round(p.best * 100)}%` : '待探索'}${d.sample ? ' <i>示意</i>' : ''}</div></div>`);
    b.addEventListener('click', () => { scene && scene.focus(isl.id); openIsland(isl.id); });
    wrap.appendChild(b);
  });
  $('#progChip').textContent = `學習進度 ${doneCount()} / ${COURSES.length} ›`;
}

// ---------- 對話框 ----------
const dlg = $('#dlg'), dlgBody = $('#dlgBody');
function openDlg(kicker, node) {
  $('#dlgK').textContent = kicker; dlgBody.innerHTML = ''; dlgBody.appendChild(node);
  if (!dlg.open) dlg.showModal(); dlgBody.scrollTop = 0;
}
$('#dlgX').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { renderCards(); });
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => {
  const w = b.dataset.open; if (w === 'passport') openPassport(); else if (w === 'about') openAbout(); else { $('#hero').scrollIntoView({ behavior: 'smooth' }); scene && scene.overview(); }
}));

function quizNode(id, quiz, countable) {
  const box = el('section', { class: 'quiz' });
  box.innerHTML = `<h3>自編練習題${countable ? '' : '（不計分）'}</h3>`;
  const form = el('form');
  quiz.forEach((q, i) => {
    const f = el('fieldset');
    const order = q.o.map((_, j) => j).sort(() => Math.random() - 0.5);
    f.innerHTML = `<legend>${i + 1}. ${esc(q.q)}</legend>` + order.map(j => `<label><input type="radio" name="q${i}" value="${j}"> <span>${esc(q.o[j])}</span></label>`).join('') + `<p class="exp" hidden></p>`;
    form.appendChild(f);
  });
  const btn = el('button', { class: 'btn primary', type: 'submit' }, '送出答案'); form.appendChild(btn);
  const res = el('div', { class: 'result', role: 'status' }); form.appendChild(res);
  form.addEventListener('submit', (e) => {
    e.preventDefault(); let ok = 0;
    quiz.forEach((q, i) => {
      const f = form.children[i]; const v = form.elements['q' + i].value; const right = v !== '' && +v === q.a; if (right) ok++;
      f.classList.toggle('right', right); f.classList.toggle('wrong', !right);
      const ex = f.querySelector('.exp'); ex.hidden = false; ex.textContent = (right ? '✓ 答對了。' : '✗ 再想想。') + (q.e ? ' ' + q.e : '');
    });
    const pct = ok / quiz.length; res.textContent = `答對 ${ok} / ${quiz.length}（${Math.round(pct * 100)}%）` + (countable ? (pct >= SITE.passRate ? '，達標！' : `，需 ${Math.round(SITE.passRate * 100)}% 才算達標，可再試一次。`) : '');
    if (countable) { const p = prog(id); p.best = Math.max(p.best, pct); store.progress[pk(id)] = p; save(); }
  });
  box.appendChild(form); return box;
}

function openIsland(id) {
  const isl = ISLANDS.find(i => i.id === id);
  if (isl.kind === 'hub') return openPassport();
  const d = islandData(id), root = el('div', { class: 'isl' });
  root.innerHTML = `<small class="k">${isl.subject} · ${store.grade === 6 ? UNIT6.title : GRADE_NAME[store.grade] + '年級（示意）'}</small>
    <h2 id="dlgT">${isl.name}${d.sample ? ' <i class="tag">示意</i>' : ''}</h2><p class="goal">🎯 ${esc(d.goal)}</p>`;
  const grid = el('div', { class: 'info' });
  d.cards.forEach(c => grid.appendChild(el('article', {}, `<h4>${esc(c.t)}</h4><p>${esc(c.b)}</p>`)));
  root.appendChild(grid);
  if (d.chars) {
    const s = el('section', { class: 'chars' }, '<h3>生字閃卡（點一下翻面）</h3>'); const g = el('div', { class: 'cgrid' });
    d.chars.forEach(([c, z, w]) => { const b = el('button', { class: 'flip', type: 'button', 'aria-label': `${c} ${z} ${w}` }, `<span class="f">${c}</span><span class="b"><b>${z}</b><small>${esc(w)}</small></span>`); b.addEventListener('click', () => b.classList.toggle('on')); g.appendChild(b); });
    s.appendChild(g); root.appendChild(s);
  }
  if (d.writing) {
    const key = `write:${store.grade}`; const s = el('section', { class: 'writing' }, `<h3>${esc(d.writing.title)}</h3><ol>${d.writing.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`);
    const ta = el('textarea', { rows: 6, placeholder: '在這裡寫下你的短文（只存在這個瀏覽器）', 'aria-label': '寫作區' }); ta.value = (store.progress[key] || '');
    ta.addEventListener('input', () => { store.progress[key] = ta.value; save(); }); s.appendChild(ta); root.appendChild(s);
  }
  if (d.generator) {
    const s = el('section', { class: 'gen' }, `<h3>隨堂小挑戰（${GRADE_NAME[store.grade]}年級，每次出新題）</h3>`); const slot = el('div');
    const b = el('button', { class: 'btn ghost', type: 'button' }, '出 5 題新的');
    b.addEventListener('click', () => { slot.innerHTML = ''; slot.appendChild(quizNode(id, genMath(store.grade, 5), false)); }); s.append(b, slot); root.appendChild(s);
  }
  if (d.quiz && d.quiz.length) root.appendChild(quizNode(id, d.quiz, true));
  const p = prog(id);
  const done = el('button', { class: 'btn primary', type: 'button' }, p.read ? '✓ 已標記讀完' : '我讀完了');
  done.addEventListener('click', () => { const q = prog(id); q.read = true; store.progress[pk(id)] = q; save(); done.textContent = '✓ 已標記讀完'; });
  const next = el('div', { class: 'foot-actions' }); next.append(done);
  const i = COURSES.findIndex(x => x.id === id); const nx = COURSES[(i + 1) % COURSES.length];
  const nb = el('button', { class: 'btn ghost', type: 'button' }, `下一座：${nx.name} →`); nb.addEventListener('click', () => { scene && scene.focus(nx.id); openIsland(nx.id); }); next.append(nb);
  root.appendChild(next);
  openDlg(`島 ${String(isl.no).padStart(2, '0')}`, root);
}

// ---------- 護照與證書 ----------
function openPassport() {
  const root = el('div', { class: 'pass' });
  const n = doneCount(), total = COURSES.length;
  root.innerHTML = `<small class="k">萬城多學 · 護照</small><h2 id="dlgT">我的學習護照（${GRADE_NAME[store.grade]}年級）</h2>
    <p class="goal">每座島：讀完並且練習題最高分達 ${Math.round(SITE.passRate * 100)}%，就能蓋章。</p>
    <div class="meter"><b>${n}</b><span> / ${total}</span><i style="--w:${n / total * 100}%"></i></div>`;
  const ul = el('ul', { class: 'stamps' });
  COURSES.forEach(isl => {
    const p = prog(isl.id), ok = p.read && p.best >= SITE.passRate;
    const li = el('li', { class: ok ? 'ok' : '' }, `<span>${isl.icon}</span><div><small>${ok ? '已蓋章' : p.read ? '已讀，尚未達標' : '待探索'}</small><b>${isl.name}</b></div><em>${Math.round(p.best * 100)}%</em>`);
    li.addEventListener('click', () => { scene && scene.focus(isl.id); openIsland(isl.id); }); ul.appendChild(li);
  });
  root.appendChild(ul);
  const cert = el('section', { class: 'cert' }, `<h3>紀念證書</h3><p>發證者：${SITE.author}。此為網站內的學習紀念，非教育部或任何官方學歷認證。</p>`);
  const name = el('input', { type: 'text', maxlength: 12, placeholder: '輸入暱稱（不會上傳）', 'aria-label': '暱稱' }); name.value = store.name;
  name.addEventListener('input', () => { store.name = name.value; save(); });
  const dl = el('button', { class: 'btn primary', type: 'button' }, n === total ? '下載 PNG 證書' : `再完成 ${total - n} 座島即可領取`);
  dl.disabled = n !== total; dl.addEventListener('click', () => makeCert(name.value.trim() || '學習小旅人'));
  const pr = el('button', { class: 'btn ghost', type: 'button' }, '列印'); pr.disabled = n !== total; pr.addEventListener('click', () => makeCert(name.value.trim() || '學習小旅人', true));
  cert.append(name, dl, pr); root.appendChild(cert);
  const io = el('section', { class: 'io' }, '<h3>進度備份</h3>');
  const ex = el('button', { class: 'btn ghost', type: 'button' }, '匯出 JSON');
  ex.addEventListener('click', () => { const b = new Blob([JSON.stringify({ site: SITE.storageKey, version: SITE.version, progress: store.progress }, null, 1)], { type: 'application/json' }); const a = el('a', { href: URL.createObjectURL(b), download: 'wcds-progress.json' }); document.body.appendChild(a); a.click(); a.remove(); });
  const im = el('input', { type: 'file', accept: 'application/json', 'aria-label': '匯入進度 JSON' });
  const msg = el('p', { role: 'status' });
  im.addEventListener('change', async () => {
    try {
      const j = JSON.parse(await im.files[0].text()); if (j.site !== SITE.storageKey || typeof j.progress !== 'object') throw 0;
      Object.entries(j.progress).forEach(([k, v]) => { if (typeof v === 'object' && v) { const o = store.progress[k] || { read: false, best: 0 }; store.progress[k] = { read: !!(o.read || v.read), best: Math.max(o.best || 0, +v.best || 0) }; } else if (typeof v === 'string') store.progress[k] = v; });
      save(); msg.textContent = '已合併匯入。'; renderCards();
    } catch { msg.textContent = '這不是本站的進度檔，已拒絕匯入。'; }
  });
  io.append(ex, im, msg); if (!storageOK) io.appendChild(el('p', {}, '⚠ 此瀏覽器無法儲存進度，請用匯出備份。')); root.appendChild(io);
  openDlg('護照', root);
}

function makeCert(who, print = false) {
  const W = 1600, H = 1130, c = el('canvas', { width: W, height: H }), x = c.getContext('2d');
  const t = current, ink = t.ink, pri = t.primary;
  x.fillStyle = t.bg; x.fillRect(0, 0, W, H);
  const frame = (m, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.strokeRect(m, m, W - 2 * m, H - 2 * m); };
  frame(30, 10, pri); frame(52, 3, ink); frame(64, 2, pri);
  // 巴洛克風角飾
  [[64, 64, 0], [W - 64, 64, 1], [W - 64, H - 64, 2], [64, H - 64, 3]].forEach(([cx, cy, q]) => {
    x.strokeStyle = pri; x.lineWidth = 4;
    const a0 = q * Math.PI / 2, sx = (q === 0 || q === 3) ? 1 : -1, sy = (q === 0 || q === 1) ? 1 : -1;
    for (let r = 20; r <= 70; r += 16) { x.beginPath(); x.arc(cx, cy, r, a0, a0 + Math.PI / 2); x.stroke(); }
    x.beginPath(); x.arc(cx + sx * 36, cy + sy * 36, 8, 0, 7); x.fillStyle = t.accent; x.fill();
  });
  x.textAlign = 'center'; x.fillStyle = ink; x.font = '700 40px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  x.fillText('萬城多學　跨領域學習島', W / 2, 190);
  x.font = '900 96px "Noto Serif TC","Noto Sans TC","PingFang TC",serif'; x.fillStyle = pri; x.fillText('學習紀念證書', W / 2, 330);
  x.fillStyle = ink; x.font = '500 38px "Noto Sans TC","PingFang TC",sans-serif'; x.fillText('茲證明', W / 2, 430);
  x.font = '900 84px "Noto Sans TC","PingFang TC",sans-serif'; x.fillText(who, W / 2, 540);
  x.fillStyle = pri; x.fillRect(W / 2 - 280, 565, 560, 4);
  x.fillStyle = ink; x.font = '500 38px "Noto Sans TC","PingFang TC",sans-serif';
  x.fillText(`完成 ${GRADE_NAME[store.grade]}年級 國語・數學・自然・社會・藝術 五座學習島`, W / 2, 650);
  x.fillText(`且各島練習題最高分均達 ${Math.round(SITE.passRate * 100)}% 以上`, W / 2, 705);
  const date = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date());
  x.font = '500 34px "Noto Sans TC","PingFang TC",sans-serif'; x.textAlign = 'left'; x.fillText(`日期：${date}`, 150, 960); x.fillText(`發證者：${SITE.author}`, 150, 1010);
  x.font = '400 24px "Noto Sans TC","PingFang TC",sans-serif'; x.globalAlpha = .75; x.fillText(`版本 v${SITE.version} · ${SITE.license.name} · 非官方學歷或教育部認證`, 150, 1060); x.globalAlpha = 1;
  const img = new Image(); img.onload = () => {
    x.save(); x.beginPath(); x.arc(W - 270, 930, 130, 0, 7); x.fillStyle = '#fffdf7'; x.fill(); x.lineWidth = 8; x.strokeStyle = pri; x.stroke(); x.restore();
    x.drawImage(img, W - 270 - 108, 930 - 108, 216, 216);
    x.save(); x.beginPath(); x.arc(W - 270, 930, 146, 0, 7); x.setLineDash([6, 8]); x.lineWidth = 3; x.strokeStyle = ink; x.stroke(); x.restore();
    const emb = new Image(); emb.onload = () => { x.globalAlpha = .08; x.drawImage(emb, W / 2 - 260, 470, 520, 520); x.globalAlpha = 1; fin(); }; emb.src = 'img/emblem.png';
  };
  img.src = 'img/emblem.png';
  function fin() {
    if (print) { const w = window.open(''); if (w) { w.document.write(`<img src="${c.toDataURL()}" style="width:100%" onload="print()">`); w.document.close(); } return; }
    c.toBlob(b => { const a = el('a', { href: URL.createObjectURL(b), download: 'wcds-certificate.png' }); document.body.appendChild(a); a.click(); a.remove(); });
  }
}

// ---------- 關於 ----------
function openAbout() {
  const root = el('div', { class: 'about' });
  root.innerHTML = `<small class="k">萬城多學 · 關於</small><h2 id="dlgT">關於${SITE.name}</h2><p class="goal">${SITE.tagline}</p>
  <h3>這是什麼？</h3><p>一座把國小各科串在一起的 3D 數位群島。目前收錄六年級上學期國語第十一課「來一碗溫暖的羹湯」的跨領域單元，之後會依教材陸續加入一至六年級內容。</p>
  <h3>版本</h3><p>v${SITE.version}（${SITE.versionDate}）。初步版本：國語第十一課為自編導讀與練習；其他年級與科目為示意。</p>
  <h3>創作者與授權</h3>
  <p>創作者：<b>${SITE.author}</b>。<br>${SITE.inspiration}。<br>本站原創內容採 <a href="${SITE.license.url}" target="_blank" rel="license noopener">${SITE.license.name}</a>（姓名標示－非商業性－相同方式分享）。請標示「萬城多學」，不得商用，改作後須以相同方式分享。教科書文字與圖片之著作權屬原出版者，本站僅提供自編導讀與練習，不轉載課文原文。</p>
  <h3>認證說明</h3><p>證書發證者為「萬城多學」，是網站內的學習紀念，非教育部或官方學歷認證。</p>
  <h3>致謝與技術</h3><p>3D 使用 Three.js（MIT 授權）。背景音樂為付費 AI 音樂服務生成，由萬城多學提供。徽章為萬城多學提供之官方標誌。進度只儲存在你的瀏覽器，不蒐集個資。</p>
  <h3>操作</h3><p>拖曳旋轉、滾輪縮放、點島嶼或島名進入；鍵盤聚焦地圖後可用左右鍵旋轉、＋／−縮放。可在頂端切換年級、配色（14 套＋隨機）、音樂與「減少動態」。</p>`;
  openDlg('關於', root);
}

renderCards();
if (matchMedia('(max-width:700px)').matches && !scene) $('#nogl').hidden = false;
window.__app = { get scene() { return scene; }, store, openIsland, openPassport, THEMES };
