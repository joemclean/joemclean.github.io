// Concept 2: Instrumentalist. What you press and what the instrument does are shown apart:
// small input dots at the bottom show the literal keys, the views above show the result.
(window.CONCEPTS = window.CONCEPTS || []).push({id:'instrumentalist', n:2, title:'Instrumentalist', mount(root) {
const E = UJ, s = E.s;
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f1 = n => Math.round(n * 10) / 10;

const VAR = [
 ['rv','Rhythm module: picking the phrase','Rhythm module pages',[['play','Play buttons'],['library','Library'],['seq','Sequence grid'],['performer','Performer grid'],['bank','Bank + pool'],['dial','Dial + icons']]],
 ['hv','Harmony module: what the engine does','Harmony module pages',[['series','Series-specific'],['universal','Universal'],['piano','Piano'],['guitar','Guitar fretboard'],['bass','Bass fretboard'],['score','Score'],['roll','Piano roll']]]
];
const DEF = {rv:'play', hv:'series'};
let v = {...DEF};
try { const sv = JSON.parse(localStorage.getItem('uj-instrumentalist') || '{}'); for (const k in DEF) if (VAR.find(x => x[0] === k)[3].some(o => o[0] === sv[k])) v[k] = sv[k]; } catch (e) {}
const save = () => { try { localStorage.setItem('uj-instrumentalist', JSON.stringify(v)); } catch (e) {} };
const KEYOPTS = [];
['maj','min'].forEach(mo => E.NN.forEach((n, i) => KEYOPTS.push([i + '-' + mo, n + (mo === 'maj' ? ' major' : ' minor')])));

const ORDER = ['i1','i2','v1','v2','v3','v4','v5','c1','c2','c3','c4','c5','s1','s2','s3','b1','b2','b3','f1','f2','f3','stop'];
const GROUPS = []; ORDER.forEach(id => { const sl = E.BYID[id], g = GROUPS[GROUPS.length - 1]; if (g && g.sec === sl.sec) g.ids.push(id); else GROUPS.push({sec:sl.sec, ids:[id]}); });
const LOOPS = ['v1','v2','v3','v4','v5','c1','c2','c3','c4','c5','s1','s2','s3'];
const WI = {0:0, 2:1, 4:2, 5:3, 7:4, 9:5, 11:6};
const kpos = (ext, base) => { const r = ext - base, pc = E.pcOf(ext), o = Math.floor(r / 12), blk = E.isBlack(ext); return {blk, x:blk ? o * 7 + WI[pc - 1] + 1 : o * 7 + WI[pc] + .5}; };

root.innerHTML = `
<div class="plug">
 <div class="ptitle"></div>
 <div class="pspace"></div>
 <div class="split">
  <div class="side ph">
   <h3 class="mod">Rhythm</h3>
   <div class="row">
    <select class="bank" id="in-bank" aria-label="Pattern bank"></select>
    <div class="readout"><span class="cap">Active phrase</span><b id="in-act"></b></div>
   </div>
   <div class="rbody">
    <div class="xy"><svg id="in-xy" viewBox="0 0 150 150" tabindex="0" role="slider" aria-label="Mod and pitch wheel pad"></svg></div>
    <div class="rview" id="in-rv"></div>
   </div>
   <svg class="dots left" id="in-rdots" role="group" aria-label="Input: rhythm zone keys and wheels"></svg>
  </div>
  <div class="side hm">
   <h3 class="mod">Harmony</h3>
   <div class="row">
    <div class="readout"><span class="cap">Active chord</span><b id="in-chord">None</b><span class="sub" id="in-csrc"></span></div>
   </div>
   <div class="row">
    <label class="chk"><input id="in-daw" type="checkbox"> Follow song</label>
    <label class="chk"><input id="in-lock" type="checkbox"> Lock to</label>
    <select id="in-key" aria-label="Key">${KEYOPTS.map(([val, t]) => `<option value="${val}">${t}</option>`).join('')}</select>
   </div>
   <div class="hview" id="in-hv"></div>
   <svg class="dots right" id="in-hdots" role="group" aria-label="Input: harmony zone keys"></svg>
  </div>
 </div>
</div>
<div class="vars" id="in-vars">${VAR.map(([k, t, src, opts]) => `<fieldset><legend>${t}</legend>${opts.map(([val, lab]) => `<label><input type="radio" name="in-${k}" value="${val}"${v[k] === val ? ' checked' : ''}> ${lab}</label>`).join('')}</fieldset>`).join('')}</div>`;
const $ = id => root.querySelector('#' + id);
const DEFS = `<defs><pattern id="in-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="#888" stroke-width="2"/></pattern><pattern id="in-hatchw" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#111"/><line x1="0" y1="0" x2="0" y2="6" stroke="#bbb" stroke-width="2"/></pattern></defs>`;

// ---------- what the part is playing ----------
const hist = [];
const offPart = E.on('part', e => {
  if (e.fx) return;
  hist.push({t0:e.t, t1:e.t + Math.max(.1, (e.d || 1) * E.stepDur() * .95), k:e.k, notes:e.notes || [], drum:e.drum, d:e.d || 1});
  if (hist.length > 300) hist.splice(0, hist.length - 300);
});
const sounding = () => { const n = E.now(), out = new Set(); for (const h of hist) if (h.t0 <= n && n < h.t1) h.notes.forEach(x => out.add(x)); return out; };
const drumAge = () => { const n = E.now(), out = {}; for (const h of hist) if (h.drum && h.t0 <= n) out[h.drum] = n - h.t0; return out; };

// ---------- rhythm views ----------
let rvFrame = () => {};
const RW = 600;
function pill(x, y, w, sec, on) { return `<rect x="${f1(x)}" y="${y}" width="${f1(w)}" height="16" rx="8" fill="${on ? '#111' : '#fff'}" stroke="#111"/><text x="${f1(x + w / 2)}" y="${y + 12}" text-anchor="middle" font-size="10" fill="${on ? '#fff' : '#111'}">${sec}</text>`; }
const actSecs = () => new Set([s.cur && E.BYID[s.cur].sec, s.loop && E.BYID[s.loop].sec].filter(Boolean));
function ring(cx, cy, r) { return `<circle id="in-pp" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="none" stroke="#111" stroke-width="4" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 ${f1(cx)} ${f1(cy)})" pointer-events="none"/>`; }
const ringFrame = p => { const el = $('in-pp'); if (el) el.setAttribute('stroke-dasharray', f1(p * 100) + ' 100'); };
function glyphFor(sec, cx, cy, on) {
  const c = on ? '#fff' : '#111', st = `fill="none" stroke="${c}" stroke-width="2"`;
  switch (sec) {
    case 'Intro': return `<path d="M${cx - 8} ${cy}a8 8 0 0 1 16 0Z" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="8" ${st}/>`;
    case 'Fill': return `<path d="M${cx - 10} ${cy + 4}l5 -8l5 8l5 -8l5 8" ${st}/>`;
    case 'Breakdown': return `<path d="M${cx - 8} ${cy - 6}h16l-8 13Z" ${st}/>`;
    case 'Stop': return `<rect x="${cx - 7}" y="${cy - 7}" width="14" height="14" fill="${c}"/>`;
    default: return `<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="18" fill="${c}">↷</text>`;
  }
}

function viewPlay() {
  const U = 36, X0 = 2.4 * U, cyB = 40, cyW = 76, r = .38 * U, H = 118, as = actSecs();
  const pos = id => { const k = E.BYID[id]; if (id === 'latch') return [.5 * U, cyW]; const p = kpos(k.ext, 36); return [X0 + p.x * U, p.blk ? cyB : cyW]; };
  let out = '', pills = '', prog = '';
  for (const [sec, lane] of [['Intro',0],['Fill',0],['Breakdown',0],['Verse',1],['Chorus',1],['Special',1]]) {
    const xs = E.SLOTS.filter(k => k.sec === sec).map(k => pos(k.id)[0]);
    pills += pill(Math.min(...xs) - r, lane ? cyW + r + 6 : 4, Math.max(...xs) - Math.min(...xs) + 2 * r, sec, as.has(sec));
  }
  for (const k of [...E.FN, ...E.SLOTS]) {
    const [cx, cy] = pos(k.id), play = k.id === s.cur, sel = k.id === s.loop, dn = s.down.has(k.ext);
    const on = k.id === 'latch' && s.latch;
    const fill = dn ? '#888' : on ? '#111' : '#fff', ic = on ? '#fff' : '#111';
    let icon;
    if (k.fn) icon = `<text x="${f1(cx)}" y="${f1(cy + 4)}" text-anchor="middle" font-size="10" fill="${ic}">Latch</text>`;
    else if (k.id === 'stop') icon = `<rect x="${f1(cx - 5)}" y="${f1(cy - 5)}" width="10" height="10" fill="#111"/>`;
    else if (play) icon = `<rect x="${f1(cx - 4.5)}" y="${f1(cy - 5)}" width="3" height="10" fill="#111"/><rect x="${f1(cx + 1.5)}" y="${f1(cy - 5)}" width="3" height="10" fill="#111"/>`;
    else icon = `<path d="M${f1(cx - 3.5)} ${f1(cy - 6)}L${f1(cx + 6)} ${f1(cy)}L${f1(cx - 3.5)} ${f1(cy + 6)}Z" fill="${sel ? '#111' : '#fff'}" stroke="#111" stroke-width="1.5"/>`;
    out += `<g data-x="${k.ext}"><title>${esc(k.label)} · ${E.nm(k.ext)}</title><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${fill}" stroke="#111" stroke-width="${sel || play ? 3 : 1.5}"/>${icon}</g>`;
    if (play && !E.info().waiting) prog = ring(cx, cy, r + 5);
  }
  rvFrame = i => ringFrame(i.p || 0);
  return `<svg viewBox="0 0 ${f1(X0 + 14 * U + 4)} ${H}">${pills}${out}${prog}</svg>`;
}

function viewLibrary() {
  const n = ORDER.length, cw = RW / n, y = 18, h = 112;
  let out = '', prog = null;
  ORDER.forEach((id, i) => {
    const k = E.BYID[id], x = i * cw, play = id === s.cur, sel = id === s.loop, dn = s.down.has(k.ext);
    out += `<g data-x="${k.ext}"><title>${esc(k.label)} · key ${E.nm(k.ext)}</title><rect x="${f1(x + 1)}" y="${y}" width="${f1(cw - 2)}" height="${h}" fill="${dn ? '#bbb' : '#fff'}" stroke="#111" stroke-width="${sel || play ? 3 : 1}"/>` +
      `<text transform="translate(${f1(x + cw / 2 + 4)} ${y + h - 8}) rotate(-90)" font-size="11" fill="#111">${esc(k.label)}</text>` +
      `<text x="${f1(x + cw / 2)}" y="12" text-anchor="middle" font-size="8" fill="#777">${E.nm(k.ext)}</text></g>`;
    if (play && !E.info().waiting) prog = {x:x + 1, w:cw - 2};
  });
  let gx = 0;
  for (const g of GROUPS) { const w = g.ids.length * cw; out += `<path d="M${f1(gx + 3)} ${y + h + 5}v4H${f1(gx + w - 3)}v-4" fill="none" stroke="#111"/><text x="${f1(gx + w / 2)}" y="${y + h + 21}" text-anchor="middle" font-size="10">${g.sec === 'Breakdown' ? 'Break' : g.sec}</text>`; gx += w; }
  const pr = prog ? `<rect id="in-pp" x="${f1(prog.x)}" y="${y + h}" width="${f1(prog.w)}" height="0" fill="#111" fill-opacity=".4" pointer-events="none"/>` : '';
  rvFrame = i => { const el = $('in-pp'); if (el) { const hh = h * (i.p || 0); el.setAttribute('y', f1(y + h - hh)); el.setAttribute('height', f1(hh)); } };
  return `<svg viewBox="0 -2 ${RW} ${y + h + 28}">${out}${pr}</svg>`;
}

const DRUM_ROWS = [['crash','Crash'],['ohat','Open hat'],['hat','Hat'],['clap','Clap'],['snare','Snare'],['tom','Tom'],['kick','Kick']];
const ROLE_ROWS = [['arp','Arpeggio'],['chord','Chord'],['oct','Bass octave'],['fifth','Bass fifth'],['root','Root / bass']];
function viewSeq() {
  const id = s.cur || s.loop;
  if (!id || id === 'stop') { rvFrame = () => {}; return `<svg viewBox="0 0 ${RW} 150"><rect x="1" y="1" width="${RW - 2}" height="148" fill="#fff" stroke="#999" stroke-dasharray="4 4"/><text x="${RW / 2}" y="80" text-anchor="middle" font-size="13" fill="#555">No phrase</text></svg>`; }
  const sl = E.BYID[id], I = E.inst(), pat = E.pattern(sl), L = sl.len * 16, evs = Object.values(pat).flat();
  const rows = (I.pitched ? ROLE_ROWS.filter(([r]) => evs.some(e => e.role === r)) : DRUM_ROWS.filter(([r]) => evs.some(e => e.v === r)));
  const lx = 78, top = 22, rh = Math.min(20, 120 / Math.max(rows.length, 1)), cw = (RW - lx - 2) / L;
  let out = `<text x="0" y="14" font-size="13" font-weight="600">${esc(sl.label)}</text>`;
  rows.forEach(([r, lab], ri) => {
    const y = top + ri * rh;
    out += `<text x="${lx - 6}" y="${f1(y + rh * .7)}" text-anchor="end" font-size="10">${lab}</text><rect x="${lx}" y="${f1(y)}" width="${f1(L * cw)}" height="${f1(rh)}" fill="#fff" stroke="#ddd"/>`;
    for (const e of evs) if ((I.pitched ? e.role : e.v) === r) out += `<rect x="${f1(lx + e.s * cw + 1)}" y="${f1(y + 2)}" width="${f1(Math.max(1, I.pitched ? e.d : 1) * cw - 2)}" height="${f1(rh - 4)}" fill="#111" fill-opacity="${f1(.35 + .65 * Math.min(1, e.g))}"/>`;
  });
  const gh = rows.length * rh;
  for (let i = 0; i <= L; i += 4) out += `<line x1="${f1(lx + i * cw)}" x2="${f1(lx + i * cw)}" y1="${top}" y2="${f1(top + gh)}" stroke="#111" stroke-width="${i % 16 ? .4 : 1.5}"/>`;
  out += `<rect id="in-pp" x="${lx}" y="${top - 4}" width="${f1(cw)}" height="${f1(gh + 8)}" fill="none" stroke="#111" stroke-width="2" pointer-events="none" visibility="hidden"/>`;
  rvFrame = i => { const el = $('in-pp'); if (!el) return; if (i.cur !== id || i.waiting) { el.setAttribute('visibility', 'hidden'); return; } el.setAttribute('visibility', 'visible'); el.setAttribute('x', f1(lx + Math.floor((i.p || 0) * L) * cw)); };
  return `<svg viewBox="0 0 ${RW} ${f1(top + gh + 12)}">${out}</svg>`;
}

function figure(cx, cy, on) { const st = `fill="${on ? '#111' : '#fff'}" stroke="#111" stroke-width="2"`; return `<circle cx="${cx}" cy="${cy - 18}" r="11" ${st}/><path d="M${cx - 20} ${cy + 22}a20 20 0 0 1 40 0Z" ${st}/>`; }
function viewPerformer() {
  let out = '', prog = '';
  E.inst().banks.forEach((p, i) => { const cx = 30 + i * 56, on = s.bank === i; out += `<g data-bank="${i}"><title>${esc(p)}</title><rect x="${cx - 26}" y="30" width="52" height="96" fill="#fff" stroke="#111" stroke-width="${on ? 3 : 1}"/>${figure(cx, 74, on)}<text x="${cx}" y="112" text-anchor="middle" font-size="9" font-weight="${on ? 700 : 400}">${esc(p.split(' ')[0])}</text><text x="${cx}" y="122" text-anchor="middle" font-size="9" font-weight="${on ? 700 : 400}">${esc(p.split(' ').slice(1).join(' '))}</text></g>`; });
  const colW = (RW - 200) / GROUPS.length;
  GROUPS.forEach((g, gi) => {
    const cx = 200 + (gi + .5) * colW;
    g.ids.forEach((id, j) => {
      const k = E.BYID[id], r = id === 'stop' ? 9 : 7 + 9 * k.int, cy = 34 + j * 34, play = id === s.cur, sel = id === s.loop, dn = s.down.has(k.ext);
      out += `<g data-x="${k.ext}"><title>${esc(k.label)}</title><circle cx="${f1(cx)}" cy="${cy}" r="${f1(r)}" fill="${dn ? '#888' : sel ? '#111' : '#fff'}" stroke="#111" stroke-width="${play ? 3 : 1.5}"/>${id === 'stop' ? `<rect x="${f1(cx - 4)}" y="${cy - 4}" width="8" height="8" fill="#111"/>` : `<text x="${f1(cx)}" y="${cy + 4}" text-anchor="middle" font-size="10" fill="${sel ? '#fff' : '#111'}">${k.n}</text>`}</g>`;
      if (play && !E.info().waiting) prog = ring(cx, cy, r + 5);
    });
    out += `<text x="${f1(cx)}" y="208" text-anchor="middle" font-size="10">${g.sec === 'Breakdown' ? 'Break' : g.sec}</text>`;
  });
  rvFrame = i => ringFrame(i.p || 0);
  return `<svg viewBox="0 0 ${RW} 214">${out}${prog}</svg>`;
}

function viewBank() {
  let out = '', prog = '';
  E.inst().banks.forEach((p, i) => { const on = s.bank === i; out += `<g data-bank="${i}"><rect x="0" y="${20 + i * 40}" width="130" height="34" fill="${on ? '#111' : '#fff'}" stroke="#111"/><text x="10" y="${42 + i * 40}" font-size="12" fill="${on ? '#fff' : '#111'}">${esc(p)}</text></g>`; });
  GROUPS.forEach((g, gi) => {
    const y = 20 + gi * 25;
    out += `<text x="150" y="${y + 14}" font-size="10">${g.sec === 'Breakdown' ? 'Break' : g.sec}</text>`;
    g.ids.forEach((id, j) => {
      const k = E.BYID[id], x = 218 + j * 72, play = id === s.cur, sel = id === s.loop, dn = s.down.has(k.ext);
      out += `<g data-x="${k.ext}"><rect x="${x}" y="${y}" width="66" height="19" rx="9.5" fill="${dn ? '#bbb' : '#fff'}" stroke="#111" stroke-width="${sel || play ? 3 : 1}"/><text x="${x + 33}" y="${y + 13}" text-anchor="middle" font-size="10">${esc(k.label)}</text></g>`;
      if (play && !E.info().waiting) prog = `<clipPath id="in-pc"><rect x="${x}" y="${y}" width="66" height="19" rx="9.5"/></clipPath><rect id="in-pp" clip-path="url(#in-pc)" x="${x}" y="${y}" width="0" height="19" fill="#111" fill-opacity=".4" pointer-events="none"/>`;
    });
  });
  rvFrame = i => { const el = $('in-pp'); if (el) el.setAttribute('width', f1(66 * (i.p || 0))); };
  return `<svg viewBox="0 0 ${RW} ${20 + GROUPS.length * 25}">${out}${prog}</svg>`;
}

const DIAL = {cx:96, cy:104, R:74, a0:-135, a1:135};
const dialAng = i => DIAL.a0 + (DIAL.a1 - DIAL.a0) * i / (LOOPS.length - 1);
function viewDial() {
  const {cx, cy, R} = DIAL, sel = LOOPS.indexOf(s.loop);
  let out = `<g data-dial="1"><circle cx="${cx}" cy="${cy}" r="${R + 14}" fill="#fff" stroke="#111" stroke-width="1.5"/>`;
  LOOPS.forEach((id, i) => {
    const a = dialAng(i) * Math.PI / 180, k = E.BYID[id], rr = 2 + 4 * k.int;
    out += `<circle cx="${f1(cx + R * Math.sin(a))}" cy="${f1(cy - R * Math.cos(a))}" r="${f1(rr)}" fill="${i === sel ? '#111' : '#fff'}" stroke="#111"/>`;
  });
  if (sel >= 0) { const a = dialAng(sel) * Math.PI / 180; out += `<line x1="${cx}" y1="${cy}" x2="${f1(cx + (R - 14) * Math.sin(a))}" y2="${f1(cy - (R - 14) * Math.cos(a))}" stroke="#111" stroke-width="4" stroke-linecap="round"/>`; }
  out += `<circle cx="${cx}" cy="${cy}" r="30" fill="#fff" stroke="#111" stroke-width="2"/>`;
  if (s.loop) { const k = E.BYID[s.loop]; out += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="16" font-weight="700">${'○●✦'[['Verse','Chorus','Special'].indexOf(k.sec)]}${'·'.repeat(k.n)}</text>`; }
  out += `</g>`;
  const playLoop = s.cur && LOOPS.includes(s.cur) && !E.info().waiting;
  const prog = playLoop ? ring(cx, cy, 34) : '';
  const grid = [['i1','i2','stop'],['f1','f2','f3'],['b1','b2','b3']];
  let icons = '', iprog = '';
  grid.forEach((row, ri) => row.forEach((id, ci) => {
    const k = E.BYID[id], x = 230 + ci * 92, y = 22 + ri * 64, play = id === s.cur, dn = s.down.has(k.ext), on = dn || play;
    icons += `<g data-x="${k.ext}"><title>${esc(k.label)}</title><rect x="${x}" y="${y}" width="80" height="54" rx="6" fill="${on ? '#111' : '#fff'}" stroke="#111"/>${glyphFor(k.sec, x + 40, y + 22, on)}${k.n ? `<g>${Array.from({length:k.n}, (_, j) => `<circle cx="${x + 40 + (j - (k.n - 1) / 2) * 9}" cy="${y + 42}" r="2.5" fill="${on ? '#fff' : '#111'}"/>`).join('')}</g>` : ''}</g>`;
    if (play && !E.info().waiting) iprog = `<rect id="in-pq" x="${x}" y="${y + 56}" width="0" height="4" fill="#111"/>`;
  }));
  rvFrame = i => { ringFrame(LOOPS.includes(i.cur) ? i.p || 0 : 0); const q = $('in-pq'); if (q) q.setAttribute('width', f1(80 * (i.p || 0))); };
  return `<svg viewBox="0 0 ${RW} 216">${out}${prog}${icons}${iprog}</svg>`;
}
const RV = {play:viewPlay, library:viewLibrary, seq:viewSeq, performer:viewPerformer, bank:viewBank, dial:viewDial};
function renderRV() { $('in-rv').innerHTML = RV[v.rv](); }

// ---------- X/Y pad ----------
function renderXY() {
  const I = E.inst(), x = s.modX * 150, y = (1 - s.modY) * 150;
  $('in-xy').innerHTML = `<rect x="1" y="1" width="148" height="148" fill="#fff" stroke="#111" stroke-width="1.5"/>` +
    [1,2,3].map(i => `<line x1="${i * 37.5}" y1="1" x2="${i * 37.5}" y2="149" stroke="#ddd"/><line x1="1" y1="${i * 37.5}" x2="149" y2="${i * 37.5}" stroke="#ddd"/>`).join('') +
    `<line x1="${f1(x)}" y1="1" x2="${f1(x)}" y2="149" stroke="#111" stroke-dasharray="3 3"/><line x1="1" y1="${f1(y)}" x2="149" y2="${f1(y)}" stroke="#111" stroke-dasharray="3 3"/><circle cx="${f1(x)}" cy="${f1(y)}" r="9" fill="#111"/>`;
  $('in-xy').setAttribute('aria-valuetext', `${I.wx} ${Math.round(s.modX * 100)}, ${I.wy} ${Math.round(s.modY * 100)}`);
}
function xyFrom(e) { const r = $('in-xy').getBoundingClientRect(); s.modX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); s.modY = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)); renderXY(); renderDots(); }
$('in-xy').addEventListener('pointerdown', e => { e.preventDefault(); try { $('in-xy').setPointerCapture(e.pointerId); } catch (_) {} xyFrom(e); });
$('in-xy').addEventListener('pointermove', e => { if (e.buttons) xyFrom(e); });
$('in-xy').addEventListener('keydown', e => {
  const d = {ArrowLeft:[-.05,0], ArrowRight:[.05,0], ArrowUp:[0,.05], ArrowDown:[0,-.05]}[e.key]; if (!d) return;
  e.preventDefault(); s.modX = Math.max(0, Math.min(1, s.modX + d[0])); s.modY = Math.max(0, Math.min(1, s.modY + d[1])); renderXY(); renderDots();
});

// ---------- input dots ----------
function dotsSVG(keys, base, wheels) {
  const S = 20, X0 = wheels ? 92 : 0, yW = 34, yB = 16;
  let out = '';
  if (wheels) {
    const col = (x, lab, val, center) => {
      let o = `<text x="${x}" y="52" text-anchor="middle" font-size="8" fill="#555">${lab}</text>`;
      for (let i = 0; i < 5; i++) { const y = 40 - i * 8, lit = center ? i === Math.round(val * 4) : i < Math.round(val * 5); o += `<circle cx="${x}" cy="${y}" r="3" fill="${lit ? '#111' : '#fff'}" stroke="#111" stroke-width=".8"/>`; }
      return o;
    };
    out += col(12, 'PB', s.modX, true) + col(30, 'MW', s.modY, false);
  }
  for (const k of keys) {
    const ext = typeof k === 'object' ? k.ext : k, p = kpos(ext, base), cx = X0 + (p.x + (wheels ? 2.4 : 0)) * S, cy = p.blk ? yB : yW;
    if (k === null || (wheels && typeof k !== 'object')) { out += `<circle cx="${f1(cx)}" cy="${cy}" r="5" fill="#fff" stroke="#bbb" stroke-width="1"/>`; continue; }
    const held = s.down.has(ext), lat = s.ckeys.has(ext) && !held;
    const status = v.rv === 'seq' && wheels && typeof k === 'object' && (k.id === s.cur || k.id === s.loop);
    const on = typeof k === 'object' && k.id === 'latch' && s.latch;
    out += `<g data-x="${ext}"><title>${E.nm(ext)}${typeof k === 'object' ? ' · ' + esc(k.label) : ''}</title><circle cx="${f1(cx)}" cy="${cy}" r="9" fill="transparent"/>` +
      `<circle cx="${f1(cx)}" cy="${cy}" r="5" fill="${held ? '#111' : lat ? '#888' : on ? '#555' : '#fff'}" stroke="#111" stroke-width="1"/>` +
      (status ? `<circle cx="${f1(cx)}" cy="${cy}" r="8.5" fill="none" stroke="#111" stroke-width="${k.id === s.cur ? 2 : 1}"${k.id === s.cur ? '' : ' stroke-dasharray="2 2"'}/>` : '') + '</g>';
  }
  return {out, w:X0 + (wheels ? 16.4 : 14) * S};
}
function renderDots() {
  const lk = []; for (let m = 34; m < E.H_LO; m++) lk.push(E.BYEXT[m] || m);
  const r = dotsSVG(lk, 36, true);
  $('in-rdots').setAttribute('viewBox', `0 0 ${f1(r.w)} 56`); $('in-rdots').style.width = f1(r.w * 1.3) + 'px'; $('in-rdots').innerHTML = r.out;
  const hk = []; for (let m = E.H_LO; m <= E.H_HI; m++) hk.push(m);
  const h = dotsSVG(hk, E.H_LO, false);
  $('in-hdots').setAttribute('viewBox', `0 0 ${f1(h.w)} 56`); $('in-hdots').style.width = f1(h.w * 1.3) + 'px'; $('in-hdots').innerHTML = h.out;
  $('in-hdots').style.opacity = E.inst().pitched ? '' : '.35';
}

// ---------- harmony views ----------
const HW = 620;
function pianoView(mode) {
  const lo = 36, hi = 83, KW = (HW - 2) / 28, T = 18, KH = 96, snd = sounding(), c = E.chordAt(), pcs = c ? c.pcs : [];
  let wk = '', bk = '', mk = '', wi = 0;
  for (let m = lo; m <= hi; m++) {
    const blk = E.isBlack(m), act = snd.has(m), av = pcs.includes(E.pcOf(m));
    const inp = s.down.has(m) && m >= E.H_LO, lat = s.ckeys.has(m) && !s.down.has(m);
    let fill;
    if (mode === 'universal') fill = act ? '#fff' : av ? (blk ? 'url(#in-hatch)' : 'url(#in-hatch)') : (blk ? '#555' : '#c4c4c4');
    else fill = act ? (blk ? '#999' : '#666') : av ? (blk ? 'url(#in-hatchw)' : 'url(#in-hatch)') : (blk ? '#111' : '#fff');
    const sw = act && mode === 'universal' ? 3 : 1, dx = m >= E.H_LO && m <= E.H_HI ? ` data-x="${m}"` : '';
    let x;
    if (!blk) { x = 1 + wi * KW; wk += `<g${dx}><title>${E.nm(m)}</title><rect x="${f1(x)}" y="${T}" width="${f1(KW)}" height="${KH}" fill="${fill}" stroke="#111" stroke-width="${sw}"/>${E.pcOf(m) === 0 ? `<text x="${f1(x + KW / 2)}" y="${T + KH - 6}" text-anchor="middle" font-size="9" fill="${act && mode !== 'universal' ? '#fff' : '#111'}" pointer-events="none">${E.nm(m)}</text>` : ''}</g>`; x += KW / 2; wi++; }
    else { x = 1 + wi * KW - KW * .3; bk += `<g${dx}><title>${E.nm(m)}</title><rect x="${f1(x)}" y="${T}" width="${f1(KW * .6)}" height="${KH * .62}" fill="${fill}" stroke="#111" stroke-width="${sw}"/></g>`; x += KW * .3; }
    if (mode === 'universal') {
      if (act) mk += `<path d="M${f1(x - 5)} 4h10l-5 8Z" fill="#111"/>`;
      if (inp || lat) mk += `<path d="M${f1(x - 5)} ${T + KH + 14}h10l-5 -8Z" fill="${inp ? '#111' : '#fff'}" stroke="#111"/>`;
    }
  }
  return `<svg viewBox="0 0 ${HW} ${T + KH + (mode === 'universal' ? 18 : 4)}">${DEFS}${wk}${bk}${mk}</svg>`;
}
function placeOnNeck(notes, open) {
  // Try each hand position; notes go low to high across strings, fretted within four frets or open.
  const ns = [...notes].sort((a, b) => a - b); let best = null;
  for (let a = 1; a <= 9; a++) {
    const out = []; let si = 0;
    for (const n of ns) {
      for (let j = si; j < open.length; j++) { const f = n - open[j]; if (f === 0 || (f >= a && f <= a + 3)) { out.push({si:j, f}); si = j + 1; break; } }
    }
    const sc = (ns.length - out.length) * 10 + a * .1;
    if (!best || sc < best.sc) best = {sc, out};
  }
  return best ? best.out : [];
}
function neckView(open, name) {
  const N = open.length, F = 12, X0 = 40, FW = (HW - X0 - 12) / F, top = 16, sp = N > 4 ? 22 : 28, H = top + (N - 1) * sp + 34;
  const c = E.chordAt(), pcs = c ? c.pcs : [], snd = sounding();
  const y = si => top + (N - 1 - si) * sp, fx = f => f === 0 ? X0 - 16 : X0 + (f - .5) * FW;
  const pos = placeOnNeck([...snd].filter(n => n >= open[0] && n <= open[N - 1] + 12), open), sStr = new Set(pos.map(p => p.si));
  let out = `<rect x="${X0}" y="${top}" width="${f1(F * FW)}" height="${(N - 1) * sp}" fill="#fff" stroke="none"/>`;
  [3,5,7,9].forEach(f => out += `<circle cx="${f1(X0 + (f - .5) * FW)}" cy="${f1(top + (N - 1) * sp / 2)}" r="4" fill="#ddd"/>`);
  out += `<circle cx="${f1(X0 + 11.5 * FW)}" cy="${f1(top + sp * .5)}" r="4" fill="#ddd"/><circle cx="${f1(X0 + 11.5 * FW)}" cy="${f1(top + (N - 1.5) * sp)}" r="4" fill="#ddd"/>`;
  for (let f = 1; f <= F; f++) out += `<line x1="${f1(X0 + f * FW)}" x2="${f1(X0 + f * FW)}" y1="${top}" y2="${top + (N - 1) * sp}" stroke="#111"/>`;
  out += `<line x1="${X0}" x2="${X0}" y1="${top - 1}" y2="${top + (N - 1) * sp + 1}" stroke="#111" stroke-width="5"/>`;
  open.forEach((o, si) => { out += `<line x1="${X0 - 26}" x2="${f1(X0 + F * FW)}" y1="${y(si)}" y2="${y(si)}" stroke="#111" stroke-width="${sStr.has(si) ? 3 : 1}"/><text x="4" y="${y(si) + 4}" font-size="10" fill="#555">${E.NN[E.pcOf(o)]}</text>`; });
  open.forEach((o, si) => { for (let f = 0; f <= F; f++) if (pcs.includes(E.pcOf(o + f))) out += `<circle cx="${f1(fx(f))}" cy="${y(si)}" r="5" fill="${E.pcOf(o + f) === c.root ? '#bbb' : '#fff'}" stroke="#111"/>`; });
  pos.forEach(p => out += `<circle cx="${f1(fx(p.f))}" cy="${y(p.si)}" r="9" fill="#111"/><text x="${f1(fx(p.f))}" y="${y(p.si) + 3.5}" text-anchor="middle" font-size="9" fill="#fff">${E.NN[E.pcOf(open[p.si] + p.f)]}</text>`);
  [3,5,7,9,12].forEach(f => out += `<text x="${f1(X0 + (f - .5) * FW)}" y="${top + (N - 1) * sp + 18}" text-anchor="middle" font-size="10" fill="#555">${f}</text>`);
  return `<svg viewBox="0 0 ${HW} ${H}">${out}</svg>`;
}
const LET = [0,0,1,1,2,3,3,4,4,5,5,6];
const stepOf = m => Math.floor(m / 12) * 7 + LET[E.pcOf(m)];
function scoreView() {
  const H = 176, ym = 88, hs = 4.5, yy = st => ym - (st - 35) * hs, X0 = 118, BW = HW - X0 - 10;
  const c = E.chordAt(), inf = E.info(), step = inf.step ?? 0, bar = Math.floor(step / 16);
  let out = '';
  for (const st of [37,39,41,43,45,25,27,29,31,33]) out += `<line x1="40" x2="${HW - 6}" y1="${f1(yy(st))}" y2="${f1(yy(st))}" stroke="#111"/>`;
  out += `<line x1="40" x2="40" y1="${f1(yy(45))}" y2="${f1(yy(25))}" stroke="#111" stroke-width="2"/><line x1="${HW - 6}" x2="${HW - 6}" y1="${f1(yy(45))}" y2="${f1(yy(25))}" stroke="#111"/>`;
  out += `<text x="4" y="${f1(yy(41) + 4)}" font-size="10" fill="#555">Treble</text><text x="4" y="${f1(yy(29) + 4)}" font-size="10" fill="#555">Bass</text>`;
  const head = (x, m, fill) => {
    const st = stepOf(m), y = yy(st); let o = '';
    for (let l = 35; l === 35 && st === 35; l++) o += `<line x1="${f1(x - 9)}" x2="${f1(x + 9)}" y1="${f1(y)}" y2="${f1(y)}" stroke="#111"/>`;
    for (let l = 47; l <= st; l += 2) o += `<line x1="${f1(x - 9)}" x2="${f1(x + 9)}" y1="${f1(yy(l))}" y2="${f1(yy(l))}" stroke="#111"/>`;
    for (let l = 23; l >= st; l -= 2) o += `<line x1="${f1(x - 9)}" x2="${f1(x + 9)}" y1="${f1(yy(l))}" y2="${f1(yy(l))}" stroke="#111"/>`;
    if (E.isBlack(m)) o += `<text x="${f1(x - 14)}" y="${f1(y + 4)}" font-size="11" text-anchor="middle">♯</text>`;
    return o + `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="5.5" ry="4" transform="rotate(-20 ${f1(x)} ${f1(y)})" fill="${fill ? '#111' : '#fff'}" stroke="#111" stroke-width="1.5"/>`;
  };
  if (c) { const ch = []; let m = 60 + c.root; c.pcs.forEach(p => { while (E.pcOf(m) !== p) m++; ch.push(m); }); ch.forEach(m => out += head(72, m, false)); }
  out += `<line x1="${X0 - 12}" x2="${X0 - 12}" y1="${f1(yy(45))}" y2="${f1(yy(25))}" stroke="#111"/>`;
  const n = E.now();
  for (const h of hist) if (!h.drum && Math.floor(h.k / 16) === bar && h.t0 <= n) { const x = X0 + ((h.k % 16) + .5) * BW / 16; h.notes.forEach(m => out += head(x, m, true)); }
  if (inf.cur && !inf.waiting) out += `<line x1="${f1(X0 + (step % 16) * BW / 16)}" x2="${f1(X0 + (step % 16) * BW / 16)}" y1="${f1(yy(47))}" y2="${f1(yy(23))}" stroke="#111" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  return `<svg viewBox="0 0 ${HW} ${H}">${out}</svg>`;
}
function rollView() {
  const H = 150, lo = 36, hi = 83, X0 = 34, rh = (H - 8) / (hi - lo + 1), inf = E.info(), step = inf.step ?? 0, w0 = Math.floor(step / 32) * 32, cw = (HW - X0 - 4) / 32;
  const c = E.chordAt(), pcs = c ? c.pcs : [], yOf = m => 4 + (hi - m) * rh;
  let out = '';
  for (let m = lo; m <= hi; m++) {
    if (pcs.includes(E.pcOf(m))) out += `<rect x="${X0}" y="${f1(yOf(m))}" width="${f1(32 * cw)}" height="${f1(rh)}" fill="url(#in-hatch)"/>`;
    if (E.pcOf(m) === 0) out += `<text x="${X0 - 4}" y="${f1(yOf(m) + rh)}" text-anchor="end" font-size="9" fill="#555">${E.nm(m)}</text><line x1="${X0}" x2="${f1(X0 + 32 * cw)}" y1="${f1(yOf(m) + rh)}" y2="${f1(yOf(m) + rh)}" stroke="#ccc"/>`;
  }
  for (let i = 0; i <= 32; i += 4) out += `<line x1="${f1(X0 + i * cw)}" x2="${f1(X0 + i * cw)}" y1="4" y2="${f1(4 + (hi - lo + 1) * rh)}" stroke="#111" stroke-width="${i % 16 ? .4 : 1.5}"/>`;
  const n = E.now();
  for (const h of hist) if (!h.drum && h.k >= w0 && h.k < w0 + 32 && h.t0 <= n) h.notes.forEach(m => { if (m >= lo && m <= hi) out += `<rect x="${f1(X0 + (h.k - w0) * cw + .5)}" y="${f1(yOf(m))}" width="${f1(Math.max(1, h.d) * cw - 1)}" height="${f1(rh)}" fill="#111"/>`; });
  if (inf.cur && !inf.waiting) out += `<line x1="${f1(X0 + (step - w0) * cw)}" x2="${f1(X0 + (step - w0) * cw)}" y1="2" y2="${f1(6 + (hi - lo + 1) * rh)}" stroke="#111" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  return `<svg viewBox="0 0 ${HW} ${H}">${DEFS}${out}</svg>`;
}
const PADS = [['kick','Kick'],['snare','Snare'],['clap','Clap'],['tom','Tom'],['hat','Hat'],['ohat','Open hat'],['crash','Crash'],['perc','Perc']];
function padsView() {
  const age = drumAge(), pw = (HW - 30) / 4;
  return `<svg viewBox="0 0 ${HW} 172">` + PADS.map(([id, lab], i) => {
    const a = age[id], x = 2 + (i % 4) * (pw + 8), y = 2 + Math.floor(i / 4) * 84, hot = a != null && a < .14, warm = a != null && a < .4;
    return `<rect x="${f1(x)}" y="${y}" width="${f1(pw)}" height="76" rx="6" fill="${hot ? '#111' : warm ? '#bbb' : '#fff'}" stroke="#111" stroke-width="1.5"/><text x="${f1(x + pw / 2)}" y="${y + 43}" text-anchor="middle" font-size="13" fill="${hot ? '#fff' : '#111'}">${lab}</text>`;
  }).join('') + '</svg>';
}
function hvMode() {
  const I = E.inst();
  if (!I.pitched) return 'pads';
  if (v.hv === 'series') return {gtr:'guitar', bass:'bass', keys:'piano', strings:'score'}[I.voice] || 'piano';
  return v.hv;
}
let hvSig = '';
function renderHV(force) {
  const mode = hvMode(), inf = E.info(), snd = [...sounding()].join(','), ag = mode === 'pads' ? Object.entries(drumAge()).map(([k, a]) => k + (a < .14 ? 2 : a < .4 ? 1 : 0)).join() : '';
  const c = E.chordAt();
  const sig = [mode, snd, ag, c ? c.name : '', [...s.down].join(), [...s.ckeys].join(), (mode === 'score' || mode === 'roll') ? Math.floor(inf.step ?? -1) : ''].join('|');
  if (!force && sig === hvSig) return; hvSig = sig;
  $('in-hv').innerHTML = mode === 'pads' ? padsView() : mode === 'guitar' ? neckView([40,45,50,55,59,64], 'Guitar, standard tuning') : mode === 'bass' ? neckView([28,33,38,43], 'Bass, four strings') : mode === 'score' ? scoreView() : mode === 'roll' ? rollView() : pianoView(mode);
}

// ---------- readouts ----------
function renderHeader() {
  const I = E.inst(), c = E.chordAt();
  $('in-chord').textContent = !I.pitched ? 'Not used' : c ? c.name : 'None';
  $('in-csrc').textContent = !I.pitched || !c ? '' : c.how === 'DAW chord track' ? 'from the song' : (s.held.size ? 'held' : 'latched');
  $('in-key').value = s.tonic + '-' + s.mode; $('in-lock').checked = s.keyLock; $('in-daw').checked = s.daw;
}
function renderActive(i) { const id = i.cur || s.loop; $('in-act').textContent = id ? E.BYID[id].label : 'None'; }
function render() { renderRV(); renderXY(); renderDots(); renderHeader(); renderHV(true); }

// ---------- events ----------
function pointerKeys(el) {
  const ptr = new Map();
  el.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-bank]'); if (b) { E.set('bank', +b.dataset.bank); return; }
    const d = e.target.closest('[data-dial]'); if (d) { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} ptr.set(e.pointerId, 'dial'); dialAt(e); return; }
    const g = e.target.closest('[data-x]'); if (!g) return;
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {}
    const x = +g.dataset.x; ptr.set(e.pointerId, x); E.press(x, 'ui');
  });
  el.addEventListener('pointermove', e => { if (ptr.get(e.pointerId) === 'dial') dialAt(e); });
  const up = e => { const x = ptr.get(e.pointerId); if (x == null) return; ptr.delete(e.pointerId); if (x !== 'dial') E.release(x); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function dialAt(e) {
  const svg = $('in-rv').querySelector('svg'); if (!svg) return;
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  let a = Math.atan2(p.x - DIAL.cx, DIAL.cy - p.y) * 180 / Math.PI; a = Math.max(DIAL.a0, Math.min(DIAL.a1, a));
  const id = LOOPS[Math.round((a - DIAL.a0) / (DIAL.a1 - DIAL.a0) * (LOOPS.length - 1))];
  if (id !== s.loop || !s.cur) { const ext = E.BYID[id].ext; E.press(ext, 'ui'); E.release(ext); }
}
pointerKeys($('in-rv')); pointerKeys($('in-rdots')); pointerKeys($('in-hdots')); pointerKeys($('in-hv'));
$('in-key').addEventListener('change', e => { const [t, m] = e.target.value.split('-'); s.tonic = +t; E.set('mode', m); });
$('in-lock').addEventListener('change', e => E.set('keyLock', e.target.checked));
$('in-daw').addEventListener('change', e => E.set('daw', e.target.checked));
$('in-vars').addEventListener('change', e => { const n = e.target.name; if (!n || !n.startsWith('in-')) return; v[n.slice(3)] = e.target.value; save(); render(); });

const offChange = E.on('change', render);
let raf = 0, lastCur = null, lastWait = null;
const loop = () => {
  const i = E.info();
  renderActive(i);
  if (i.cur !== lastCur || !!i.waiting !== lastWait) { lastCur = i.cur; lastWait = !!i.waiting; renderRV(); renderDots(); }
  rvFrame(i); renderHV(false);
  raf = requestAnimationFrame(loop);
};
render(); raf = requestAnimationFrame(loop);
return () => { offChange(); offPart(); cancelAnimationFrame(raf); };
}});
