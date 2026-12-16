// Concept 1: Safe Plus.
(window.CONCEPTS = window.CONCEPTS || []).push({id:'safe-plus', n:1, title:'Safe Plus', mount(root) {
const E = UJ, s = E.s, esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const VAR = [
 ['form','Key shape',[['keys','Keys'],['rect','Rectangles'],['square','Squares'],['pill','Pills'],['dots','Mini dots'],['hex','Hexagons'],['bubble','Bubbles']]],
 ['radio','Selected phrase (radio)',[['circle','Circle'],['score','Score'],['skewer','Skewer'],['skewer2','Skewer II'],['light','Light']]],
 ['prog','What is playing (progress)',[['drain','Drain'],['pie','Pie on key'],['bar','Bar']]],
 ['readout','Section labels',[['on','On'],['off','Off']]],
 ['klabel','Key labels',[['on','On'],['off','Off']]]
];
const DEF = {form:'rect', radio:'light', prog:'drain', readout:'on', klabel:'on'};
let v = {...DEF};
try { const saved = JSON.parse(localStorage.getItem('uj-safe-plus') || '{}'); for (const k in DEF) if (saved[k] && VAR.find(x => x[0] === k)[2].some(o => o[0] === saved[k])) v[k] = saved[k]; } catch (e) {}
const save = () => { try { localStorage.setItem('uj-safe-plus', JSON.stringify(v)); } catch (e) {} };


root.innerHTML = `
<div class="plug">
 <div class="ptitle"></div>
 <div class="pspace"></div>
 <div class="split">
  <div class="side ph">
   <h3 class="mod">Rhythm</h3>
   <div class="row flds">
    <div class="fld"><span class="cap">Style</span><select class="bank" aria-label="Style"></select></div>
    <div class="fld"><span class="cap">Active phrase</span><b class="w-ph" id="sp-act"></b></div>
   </div>
   <svg class="kb left" id="sp-ph" role="group" aria-label="Phrase keys"></svg>
  </div>
  <div class="side hm">
   <h3 class="mod" id="sp-hhead">Harmony</h3>
   <div class="row flds" id="sp-hflds">
    <div class="fld"><span class="cap">Active chord</span><b class="w-ch" id="sp-chord"></b></div>
    <div class="fld"><span class="cap">Key lock</span><select class="key" aria-label="Key lock"></select></div>
    <div class="fld"><span class="cap">DAW chords</span><label class="chk"><input id="sp-daw" type="checkbox"> Follow song</label></div>
   </div>
   <svg class="kb right" id="sp-hm" role="group" aria-label="Chord keys"></svg>
  </div>
 </div>
</div>
<div class="vars" id="sp-vars">${VAR.map(([k, t, opts]) => `<fieldset><legend>${t}</legend>${opts.map(([val, lab]) => `<label><input type="radio" name="sp-${k}" value="${val}"${v[k] === val ? ' checked' : ''}> ${lab}</label>`).join('')}</fieldset>`).join('')}</div>`;

const $ = id => root.querySelector('#' + id);
const ph = $('sp-ph'), hm = $('sp-hm');
const f1 = n => Math.round(n * 10) / 10;

// ---------- shared key geometry: both halves use the same shapes on the same line ----------
const U = 40, H = 96, WI = {0:0, 2:1, 4:2, 5:3, 7:4, 9:5, 11:6};
const LX0 = 1.4 * U, LW = LX0 + 14 * U + 2, RW = 14 * U + 2;
function place(ext, base, x0) {
  const r = ext - base, pc = E.pcOf(ext), o = Math.floor(r / 12), blk = E.isBlack(ext);
  return {row:blk ? 'b' : 'w', cx:x0 + (blk ? o * 7 + WI[pc - 1] + 1 : o * 7 + WI[pc] + .5) * U};
}
const LKEYS = [
  ...E.FN.map(f => ({...f, row:'w', cx:.5 * U, fn:true})),
  ...E.SLOTS.map(sl => ({...sl, ...place(sl.ext, 36, LX0)}))
];
const RKEYS = [];
for (let m = E.H_LO; m <= E.H_HI; m++) RKEYS.push({id:'h' + m, ext:m, ...place(m, E.H_LO, 1)});
const sortDraw = list => [...list].sort((a, b) => (a.row === 'b') - (b.row === 'b'));

function rr(x, y, w, h, rt = 0, rb = 0) {
  rt = Math.min(rt, w / 2, h / 2); rb = Math.min(rb, w / 2, h / 2);
  const a = (r, ex, ey) => r ? `A${f1(r)} ${f1(r)} 0 0 1 ${f1(ex)} ${f1(ey)}` : '';
  return {x, y, w, h, d:`M${f1(x + rt)} ${f1(y)}H${f1(x + w - rt)}${a(rt, x + w, y + rt)}V${f1(y + h - rb)}${a(rb, x + w - rb, y + h)}H${f1(x + rb)}${a(rb, x, y + h - rb)}V${f1(y + rt)}${a(rt, x + rt, y)}Z`};
}
const circ = (cx, cy, r) => ({x:cx - r, y:cy - r, w:2 * r, h:2 * r, d:`M${f1(cx - r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`});
function poly(pts) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys);
  return {x, y, w:Math.max(...xs) - x, h:Math.max(...ys) - y, d:'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z'}; }
const hex = (cx, cy, R) => poly([0,1,2,3,4,5].map(i => { const a = Math.PI / 180 * (60 * i - 90); return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; }));
const FORM = {
  // Same-size rounded keys; the upper row rises above the lower one and overlaps it a little.
  keys:(k, T) => { const w = .88 * U, h = .58 * H; return rr(k.cx - w / 2, k.row === 'w' ? T + H - h : T, w, h, 5, 5); },
  rect:(k, T) => rr(k.cx - .44 * U, k.row === 'w' ? T + .53 * H : T, .88 * U, .47 * H, 3, 3),
  square:(k, T) => { const z = .8 * U; return rr(k.cx - z / 2, k.row === 'w' ? T + H - z : T + H - 2 * z - 8, z, z, 3, 3); },
  pill:(k, T) => rr(k.cx - .34 * U, k.row === 'w' ? T + .53 * H : T, .68 * U, .47 * H, 99, 99),
  dots:(k, T) => circ(k.cx, k.row === 'w' ? T + .74 * H : T + .32 * H, .2 * U),
  hex:(k, T) => { const R = .54 * U, yw = T + H - R - 2; return hex(k.cx, k.row === 'w' ? yw : yw - 1.5 * R, R); },
  bubble:(k, T) => {
    const r = (.12 + .62 * (k.id === 'stop' ? .3 : k.int ?? .4)) * U, drift = Math.max(0, H / 2 - 2 * r) * bob(k.ext);
    return circ(k.cx, k.row === 'w' ? T + H - r - drift : T + r + drift, r);
  }
};
function bob(n) { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }
// Two radio groups: the looping phrases on the lower row, the one-shots on the upper row.
const TOP_SECS = ['Intro', 'Fill', 'Breakdown'], BOT_SECS = ['Verse', 'Chorus', 'Special'];
const SHOT_KINDS = ['intro', 'fill', 'brk'];
const DIM_STYLES = ['score', 'skewer', 'light'];
let lastShot = null;
const selOf = k => k.kind === 'loop' ? s.loop : SHOT_KINDS.includes(k.kind) ? lastShot : null;
const vt = () => { const T = v.readout === 'on' ? 34 : 10; return {T, VH:T + H + 30}; };
let geo = {}, curG = null;

const LED = k => v.form !== 'dots' && v.form !== 'bubble' && (k.kind === 'loop' || SHOT_KINDS.includes(k.kind));
function labelPos(k, G) {
  if (v.form === 'keys' && k.row === 'w') return [G.x + G.w / 2, G.y + G.h / 2 + 9];
  if (v.form === 'keys') return [G.x + G.w / 2, G.y + G.h / 2 - 2];
  return [G.x + G.w / 2, G.y + G.h / 2 + 4];
}
function label(k) {
  if (k.id === 'latch') return '';
  if (v.klabel === 'off') return '';
  return v.readout === 'on' ? (k.id === 'stop' ? 'Stop' : String(k.n)) : k.short;
}
const bounds = list => { const gs = list.map(k => geo[k.id]); const x = Math.min(...gs.map(g => g.x)), y = Math.min(...gs.map(g => g.y));
  return {x, y, w:Math.max(...gs.map(g => g.x + g.w)) - x, h:Math.max(...gs.map(g => g.y + g.h)) - y}; };
const fitSvg = (svg, w, h) => { svg.setAttribute('viewBox', `0 0 ${f1(w)} ${h}`); svg.style.width = f1(w) + 'px'; };

// ---------- left: phrase switches ----------
function renderPh() {
  const {T, VH} = vt();
  geo = Object.fromEntries(LKEYS.map(k => [k.id, FORM[v.form](k, T)]));
  const inf = E.info(), cur = s.cur, sel = s.loop;
  if (cur && SHOT_KINDS.includes(E.BYID[cur].kind)) lastShot = cur;
  const actSec = new Set([cur && E.BYID[cur].sec, sel && E.BYID[sel].sec].filter(Boolean));
  let back = '', keys = '', top = '';
  if (v.readout === 'on') {
    for (const sec of [...TOP_SECS, ...BOT_SECS]) {
      const b = bounds(LKEYS.filter(k => k.sec === sec)), y = TOP_SECS.includes(sec) ? 4 : T + H + 10, on = actSec.has(sec);
      top += `<rect x="${f1(b.x)}" y="${y}" width="${f1(b.w)}" height="18" rx="9" fill="${on ? '#111' : '#fff'}" stroke="#111"/><text x="${f1(b.x + b.w / 2)}" y="${y + 13}" text-anchor="middle" font-size="11" fill="${on ? '#fff' : '#111'}">${sec}</text>`;
    }
  }
  for (const sec of [...TOP_SECS, ...BOT_SECS]) {
    const mem = LKEYS.filter(k => k.sec === sec), b = bounds(mem), up = TOP_SECS.includes(sec), sel = selOf(mem[0]);
    if (v.radio === 'skewer') { const y = f1(b.y + b.h / 2); back += `<line x1="${f1(b.x - 4)}" x2="${f1(b.x + b.w + 4)}" y1="${y}" y2="${y}" stroke="#111" stroke-width="2"/>`; }
    if (v.radio === 'score') { const y = up ? b.y - 5 : b.y + b.h + 5, d = up ? 5 : -5; back += `<path d="M${f1(b.x + 2)} ${f1(y + d)}V${f1(y)}H${f1(b.x + b.w - 2)}V${f1(y + d)}" fill="none" stroke="#111" stroke-width="1.5"/>`; }
    if (v.radio === 'skewer2') {
      const cy = k => { const g = geo[k.id]; return g.y + g.h / 2; };
      top += `<line x1="${f1(b.x + 6)}" x2="${f1(b.x + b.w - 6)}" y1="${f1(cy(mem[0]))}" y2="${f1(cy(mem[0]))}" stroke="#111" stroke-width="1.5" pointer-events="none"/>`;
      top += mem.map(k => { const g = geo[k.id], on = k.id === sel; return `<circle cx="${f1(g.x + g.w / 2)}" cy="${f1(cy(k))}" r="${on ? 8 : 4}" fill="${on ? '#fff' : '#aaa'}" stroke="#111" stroke-width="${on ? 3 : 1}" pointer-events="none"/>`; }).join('');
    }
  }
  curG = null; let prog = '';
  if (cur && !inf.waiting) {
    const G = curG = geo[cur];
    if (v.prog === 'drain') prog = `<clipPath id="sp-cp"><path d="${G.d}"/></clipPath><rect id="sp-pp" clip-path="url(#sp-cp)" x="${f1(G.x)}" y="${f1(G.y)}" width="${f1(G.w)}" height="${f1(G.h)}" fill="#111" fill-opacity=".45" pointer-events="none"/>`;
    if (v.prog === 'pie') { const pc = G.pc = {x:G.x + G.w / 2, y:G.y + G.h / 2}; prog = `<circle cx="${f1(pc.x)}" cy="${f1(pc.y)}" r="9" fill="#fff" stroke="#111" stroke-width="1.5" pointer-events="none"/><path id="sp-pp" fill="#111" pointer-events="none"/>`; }
    if (v.prog === 'bar') prog = `<rect x="${f1(G.x)}" y="${f1(G.y + G.h + 3)}" width="${f1(G.w)}" height="5" fill="#fff" stroke="#111" stroke-width=".75"/><rect id="sp-pp" x="${f1(G.x)}" y="${f1(G.y + G.h + 3)}" width="0" height="5" fill="#111"/>`;
  }
  const rank = k => (v.form === 'keys' && k.row === 'b' ? 1 : 0) + (v.form === 'bubble' ? 1 - (k.int ?? .4) : 0);
  for (const k of [...LKEYS].sort((a, b) => rank(a) - rank(b))) {
    const G = geo[k.id], sel = selOf(k), isSel = sel != null && k.id === sel, dn = s.down.has(k.ext);
    const cx = G.x + G.w / 2;
    let fill = '#fff', sw = 1, tc = '#111', extra = '', dash = '';
    if ((k.kind === 'loop' || SHOT_KINDS.includes(k.kind)) && DIM_STYLES.includes(v.radio)) fill = isSel ? '#fff' : '#aaa';
    if (isSel) sw = 3;
    if (k.id === 'latch' && s.latch) { fill = '#111'; tc = '#fff'; }
    if (k.id === cur) { sw = 3; if (inf.waiting) dash = ' stroke-dasharray="5 4"'; }
    if (dn) { fill = '#666'; tc = '#fff'; }
    if (v.radio === 'circle' && (k.kind === 'loop' || SHOT_KINDS.includes(k.kind))) {
      // TR-808 style: the light sits at the bottom edge of every key, top row and bottom row alike.
      const y = v.form === 'dots' || v.form === 'bubble' ? G.y - 8 : G.y + G.h - 9;
      extra += `<circle cx="${f1(cx)}" cy="${f1(y)}" r="4.5" fill="${isSel ? '#111' : '#fff'}" stroke="#111" stroke-width="1.5"/>`;
    }
    const lab = v.form === 'dots' ? '' : label(k);
    const [lx, ly0] = labelPos(k, G), ly = ly0 - (v.radio === 'circle' && LED(k) ? 6 : 0), fs = Math.min(12, Math.max(9, G.w * .3));
    const text = lab ? `<text x="${f1(lx)}" y="${f1(ly)}" text-anchor="middle" font-size="${f1(fs)}" fill="${tc}" pointer-events="none">${esc(lab)}</text>` : '';
    if (k.id === 'latch') extra += E.lock(cx, v.form === 'dots' ? G.y + G.h / 2 : ly0 - 4, v.form === 'dots' ? Math.min(10, G.w * .45) : 14, tc);
    keys += `<g data-x="${k.ext}"><title>${esc(k.label)} · ${E.nm(k.ext)}</title><path d="${G.d}" fill="${fill}" stroke="#111" stroke-width="${sw}"${dash}/>${extra}${text}</g>`;
    if (k.id === cur) keys += prog;
  }
  fitSvg(ph, WX + LW, VH);
  ph.innerHTML = wheels() + `<g transform="translate(${WX} 0)">` + back + keys + top + '</g>';
}
// Pitch and mod wheels, as tall as the keys beside them.
const WX = 46;
let WG = {y:0, h:56};
function wheels() {
  const b = bounds(LKEYS); WG = {y:b.y, h:b.h};
  return [['x', s.modX], ['y', s.modY]].map(([ax, val], j) => { const x = 4 + j * 20;
    return `<g data-wheel="${ax}"><title>${ax === 'x' ? 'Pitch wheel' : 'Mod wheel'}</title><rect x="${x}" y="${f1(b.y)}" width="12" height="${f1(b.h)}" rx="6" fill="#fff" stroke="#111"/><circle cx="${x + 6}" cy="${f1(b.y + b.h - 6 - val * (b.h - 12))}" r="4.5" fill="#111"/></g>`; }).join('');
}
function updProg(p) {
  const el = ph.querySelector('#sp-pp'); if (!el || !curG) return;
  const G = curG;
  if (v.prog === 'drain') el.setAttribute('height', f1(G.h * (1 - p)));
  if (v.prog === 'bar') el.setAttribute('width', f1(G.w * p));
  if (v.prog === 'pie') {
    const {x, y} = G.pc, r = 9, a = 2 * Math.PI * Math.min(p, .999);
    el.setAttribute('d', p <= .001 ? '' : `M${x} ${y}L${x} ${y - r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${f1(x + r * Math.sin(a))} ${f1(y - r * Math.cos(a))}Z`);
  }
}

// ---------- right: chord keys, same shapes laid out as a keyboard ----------
function renderHm() {
  const {T, VH} = vt(), I = E.inst(), c = E.chordAt(), pcs = c ? c.pcs : [], cr = c ? c.root : -1;
  let out = '';
  const drums = !I.pitched;
  for (const k of sortDraw(RKEYS)) {
    const m = k.ext, pad = E.DRUM_KEYS[m];
    if (drums && !pad) continue;
    const G = FORM[v.form](k, T), pc = E.pcOf(m), blk = k.row === 'b';
    const held = drums ? s.down.has(m) : s.held.has(m), lat = !drums && s.ckeys.has(m) && !held;
    const fill = held ? '#777' : lat ? '#aaa' : blk ? '#444' : '#fff';
    const [lx, ly] = labelPos(k, G), mark = pcs.includes(pc) ? (pc === cr ? 'root' : 'tone') : '';
    const mc = blk && !held ? '#fff' : '#111';
    const dot = mark ? `<circle cx="${f1(lx)}" cy="${f1(v.form === 'dots' ? G.y + G.h / 2 : ly - 4)}" r="${v.form === 'dots' ? 3.5 : 5}" fill="${mark === 'root' ? mc : 'none'}" stroke="${mc}" stroke-width="1.5" pointer-events="none"/>` : '';
    const lab = pc === 0 ? `<text x="${f1(k.cx)}" y="${T + H + 20}" text-anchor="middle" font-size="11" fill="#555">${E.nm(m)}</text>` : '';
    const [px, py] = labelPos(k, G), dn = drums && v.form !== 'dots' ? `<text x="${f1(px)}" y="${f1(py)}" text-anchor="middle" font-size="9" fill="${blk || held ? '#fff' : '#111'}" pointer-events="none">${E.DRUM_NAMES[pad].replace('Open hat', 'Open')}</text>` : '';
    out += `<g data-x="${m}"><title>${E.nm(m)}${drums ? ' · ' + E.DRUM_NAMES[pad] : ''}</title><path d="${G.d}" fill="${fill}" stroke="#111"/>${drums ? dn : dot}</g>${lab}`;
  }
  fitSvg(hm, RW, VH);
  hm.innerHTML = out;
  $('sp-chord').textContent = c ? c.name : 'None';
  $('sp-hhead').textContent = drums ? 'Drums' : 'Harmony'; $('sp-hflds').hidden = drums;
}

// ---------- readouts ----------
function renderActive() {
  const i = E.info(), id = s.cur || s.loop;
  $('sp-act').textContent = id ? E.BYID[id].label : 'None';
  updProg(i.p || 0);
  return i;
}
function syncControls() { $('sp-daw').checked = s.daw; }
function render() { renderPh(); renderHm(); renderActive(); syncControls(); }

// ---------- events ----------
function pointerKeys(svg) {
  const ptr = new Map();
  const wheelAt = (e, ax) => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    E.set(ax === 'x' ? 'modX' : 'modY', Math.max(0, Math.min(1, (WG.y + WG.h - 6 - q.y) / (WG.h - 12)))); };
  svg.addEventListener('pointerdown', e => {
    const w = e.target.closest('[data-wheel]'), g = e.target.closest('[data-x]'); if (!w && !g) return;
    e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    if (w) { ptr.set(e.pointerId, w.dataset.wheel); wheelAt(e, w.dataset.wheel); return; }
    const x = +g.dataset.x; ptr.set(e.pointerId, x); E.press(x, 'ui');
  });
  svg.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (typeof p === 'string') wheelAt(e, p); });
  const up = e => { const x = ptr.get(e.pointerId); if (x == null) return; ptr.delete(e.pointerId); if (typeof x === 'number') E.release(x); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
}
pointerKeys(ph); pointerKeys(hm);
$('sp-daw').addEventListener('change', e => E.set('daw', e.target.checked));
$('sp-vars').addEventListener('change', e => { const n = e.target.name; if (!n || !n.startsWith('sp-')) return; v[n.slice(3)] = e.target.value; save(); render(); });

const off = E.on('change', render);
let raf = 0, lastCur = null, lastWait = null;
const loop = () => { const i = renderActive(); if (i.cur !== lastCur || !!i.waiting !== lastWait) { lastCur = i.cur; lastWait = !!i.waiting; renderPh(); } raf = requestAnimationFrame(loop); };
render(); raf = requestAnimationFrame(loop);
return () => { off(); cancelAnimationFrame(raf); };
}});
