// Concept 1: Safe Plus.
(window.CONCEPTS = window.CONCEPTS || []).push({id:'safe-plus', n:1, title:'Safe Plus', mount(root) {
const E = UJ, s = E.s, esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const VAR = [
 ['form','Key shape',[['keys','Keys'],['rect','Rectangles'],['square','Squares'],['pill','Pills'],['dots','Mini dots'],['linear','Linear'],['sep','Separated'],['bubble','Bubbles'],['hex','Hexagons'],['tri','Triangles'],['finger','Fingers']]],
 ['radio','Selected loop (radio)',[['circle','Circle'],['score','Score'],['size','Size'],['group','Group'],['skewer','Skewer'],['skewer2','Skewer II'],['light','Light'],['height','Height']]],
 ['prog','What is playing (progress)',[['drain','Drain'],['pie','Pie on key'],['pieup','Pie above'],['outline','Outline'],['bar','Bar']]],
 ['toggle','Latch key (on / off)',[['switch','Switch'],['fill','Fill'],['power','Power icon'],['text','On / off']]],
 ['readout','Section labels',[['on','On'],['off','Off']]],
 ['route','Internal keys under each key',[['off','Hidden'],['on','Shown']]]
];
const DEF = {form:'rect', radio:'light', prog:'drain', toggle:'fill', readout:'on', route:'off'};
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
   <h3 class="mod">Harmony</h3>
   <div class="row flds">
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
const U = 40, H = 96, CW = 14 * U / 24, WI = {0:0, 2:1, 4:2, 5:3, 7:4, 9:5, 11:6};
const LX0 = 1.4 * U, LW = LX0 + 14 * U + 2, RW = 14 * U + 2;
function place(ext, base, x0) {
  const r = ext - base, pc = E.pcOf(ext), o = Math.floor(r / 12), blk = E.isBlack(ext);
  return {blk, row:blk ? 'b' : 'w', x0, cxc:x0 + (r + .5) * CW, cx:x0 + (blk ? o * 7 + WI[pc - 1] + 1 : o * 7 + WI[pc] + .5) * U};
}
let bi = 0;
const LKEYS = [
  ...E.FN.map(f => ({...f, row:'w', cx:.5 * U, cxc:.5 * U, fn:true})),
  ...E.SLOTS.map(sl => { const p = place(sl.ext, 36, LX0); return {...sl, ...p, bi:p.blk ? bi++ : -1}; })
];
bi = 0;
const RKEYS = [];
for (let m = E.H_LO; m <= E.H_HI; m++) { const p = place(m, E.H_LO, 1); RKEYS.push({id:'h' + m, ext:m, ...p, bi:p.blk ? bi++ : -1}); }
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
  keys:(k, T) => k.row === 'w' ? rr(k.cx - U / 2, T, U, H, 0, 4) : rr(k.cx - .3 * U, T, .6 * U, .6 * H, 0, 3),
  rect:(k, T) => rr(k.cx - .44 * U, k.row === 'w' ? T + .53 * H : T, .88 * U, .47 * H, 3, 3),
  square:(k, T) => { const z = .8 * U; return rr(k.cx - z / 2, k.row === 'w' ? T + H - z : T + H - 2 * z - 8, z, z, 3, 3); },
  pill:(k, T) => rr(k.cx - .34 * U, k.row === 'w' ? T + .53 * H : T, .68 * U, .47 * H, 99, 99),
  dots:(k, T) => circ(k.cx, k.row === 'w' ? T + .74 * H : T + .32 * H, .2 * U),
  linear:(k, T) => k.fn ? rr(k.cx - CW / 2 + 1, T + .15 * H, CW - 2, .8 * H, 2, 2) : rr(k.cxc - CW / 2 + 1, T + .15 * H, CW - 2, .8 * H, 2, 2),
  sep:(k, T) => k.row === 'w' ? rr(k.cx - U / 2, T + .52 * H, U, .48 * H) : rr(k.x0 + .5 * U + k.bi * 1.3 * U, T + .06 * H, 1.3 * U, .4 * H),
  bubble:(k, T) => circ(k.cx, k.row === 'w' ? T + H - .52 * U : T + H - 1.32 * U, (.26 + .22 * (k.int ?? .5)) * U),
  hex:(k, T) => { const R = .54 * U, yw = T + H - R - 2; return hex(k.cx, k.row === 'w' ? yw : yw - 1.5 * R, R); },
  tri:(k, T) => { const h = 1.4 * U, b = T + H; return k.row === 'w' ? poly([[k.cx - U / 2, b], [k.cx + U / 2, b], [k.cx, b - h]]) : poly([[k.cx - U / 2, b - h], [k.cx + U / 2, b - h], [k.cx, b]]); },
  finger:(k, T) => k.row === 'w' ? rr(k.cx - .25 * U, T + .38 * H, .5 * U, .62 * H, 0, .25 * U) : rr(k.cx - .25 * U, T, .5 * U, .62 * H, .25 * U, 0)
};
const RADIO_SECS = ['Verse', 'Chorus', 'Special'];
const TOP_SECS = ['Intro', 'Fill', 'Breakdown'], BOT_SECS = ['Verse', 'Chorus', 'Special'];
const DIM_STYLES = ['score', 'group', 'skewer', 'light', 'height'];
const DEFS = `<defs><pattern id="sp-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="#888" stroke-width="2"/></pattern><pattern id="sp-hatchw" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#444"/><line x1="0" y1="0" x2="0" y2="6" stroke="#bbb" stroke-width="2"/></pattern><pattern id="sp-xh" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><path d="M0 0L8 8M8 0L0 8" stroke="#ccc"/></pattern></defs>`;
const vt = () => { const T = v.readout === 'on' ? 26 : 4; return {T, VH:T + H + 26 + (v.route === 'on' ? 30 : 0)}; };
let geo = {}, curG = null;

function labelPos(k, G) {
  if (v.form === 'keys') return [G.x + G.w / 2, G.y + G.h - 9];
  if (v.form === 'tri') return [G.x + G.w / 2, k.row === 'w' ? G.y + G.h * .78 : G.y + G.h * .32];
  if (v.form === 'finger') return [G.x + G.w / 2, k.row === 'w' ? G.y + G.h - 12 : G.y + 16];
  return [G.x + G.w / 2, G.y + G.h / 2 + 4];
}
function label(k) {
  if (k.id === 'latch') return v.toggle === 'text' ? (s.latch ? 'ON' : 'OFF') : v.toggle === 'power' || v.toggle === 'switch' ? '' : 'Latch';
  return v.readout === 'on' ? (k.id === 'stop' ? 'Stop' : String(k.n)) : k.short;
}
const bounds = list => { const gs = list.map(k => geo[k.id]); const x = Math.min(...gs.map(g => g.x)), y = Math.min(...gs.map(g => g.y));
  return {x, y, w:Math.max(...gs.map(g => g.x + g.w)) - x, h:Math.max(...gs.map(g => g.y + g.h)) - y}; };
const fitSvg = (svg, w, h) => { svg.setAttribute('viewBox', `0 0 ${f1(w)} ${h}`); svg.style.width = f1(w) + 'px'; };

// ---------- left: phrase switches ----------
function renderPh() {
  const {T, VH} = vt();
  geo = Object.fromEntries(LKEYS.map(k => [k.id, FORM[v.form](k, T)]));
  const inf = E.info(), cur = s.cur, sel = s.loop, I = E.inst();
  const actSec = new Set([cur && E.BYID[cur].sec, sel && E.BYID[sel].sec].filter(Boolean));
  let back = '', keys = '', top = '';
  if (v.readout === 'on') {
    for (const sec of [...TOP_SECS, ...BOT_SECS]) {
      const b = bounds(LKEYS.filter(k => k.sec === sec)), y = TOP_SECS.includes(sec) ? 4 : T + H + 6, on = actSec.has(sec);
      top += `<rect x="${f1(b.x)}" y="${y}" width="${f1(b.w)}" height="18" rx="9" fill="${on ? '#111' : '#fff'}" stroke="#111"/><text x="${f1(b.x + b.w / 2)}" y="${y + 13}" text-anchor="middle" font-size="11" fill="${on ? '#fff' : '#111'}">${sec}</text>`;
    }
  }
  for (const sec of RADIO_SECS) {
    const mem = LKEYS.filter(k => k.sec === sec), b = bounds(mem);
    if (v.radio === 'group') back += `<rect x="${f1(b.x - 5)}" y="${f1(b.y - 5)}" width="${f1(b.w + 10)}" height="${f1(b.h + 10)}" fill="url(#sp-xh)" stroke="#111"/>`;
    if (v.radio === 'skewer') { const y = f1(b.y + b.h / 2); back += `<line x1="${f1(b.x - 4)}" x2="${f1(b.x + b.w + 4)}" y1="${y}" y2="${y}" stroke="#111" stroke-width="2"/>`; }
    if (v.radio === 'score') { const y = T + H + 3; back += `<path d="M${f1(b.x + 2)} ${y - 4}V${y}H${f1(b.x + b.w - 2)}V${y - 4}" fill="none" stroke="#111" stroke-width="1.5"/>`; }
    if (v.radio === 'skewer2') {
      const cy = k => { const g = geo[k.id]; return g.y + g.h / 2; };
      top += `<line x1="${f1(b.x + 6)}" x2="${f1(b.x + b.w - 6)}" y1="${f1(cy(mem[0]))}" y2="${f1(cy(mem[0]))}" stroke="#111" stroke-width="1.5"/>`;
      top += mem.map(k => { const g = geo[k.id], on = k.id === sel; return `<circle cx="${f1(g.x + g.w / 2)}" cy="${f1(cy(k))}" r="${on ? 8 : 4}" fill="${on ? '#fff' : 'url(#sp-hatch)'}" stroke="#111" stroke-width="${on ? 3 : 1}" pointer-events="none"/>`; }).join('');
    }
  }
  for (const k of sortDraw(LKEYS)) {
    const G = geo[k.id], mem = k.kind === 'loop', isSel = mem && k.id === sel, dn = s.down.has(k.ext);
    const cx = G.x + G.w / 2, cy = G.y + G.h / 2;
    let fill = '#fff', sw = 1, tc = '#111', tf = '', extra = '', dash = '';
    if (mem && sel && DIM_STYLES.includes(v.radio)) fill = isSel ? '#fff' : 'url(#sp-hatch)';
    if (isSel) sw = 3;
    if (k.id === 'latch' && s.latch && v.toggle !== 'switch') { fill = '#111'; tc = '#fff'; }
    if (k.id === cur) { sw = 3; if (inf.waiting) dash = ' stroke-dasharray="5 4"'; }
    if (dn) { fill = '#8a8a8a'; tc = '#fff'; }
    if (v.radio === 'size' && mem && !isSel) tf = ` transform="translate(${f1(cx)} ${f1(cy)}) scale(.72) translate(${f1(-cx)} ${f1(-cy)})"`;
    if (v.radio === 'height' && isSel) tf = ' transform="translate(0 -10)"';
    if (v.radio === 'circle' && mem) { const y = v.form === 'dots' ? G.y - 8 : G.y + 9; extra += `<circle cx="${f1(cx)}" cy="${f1(y)}" r="4.5" fill="${isSel ? '#111' : '#fff'}" stroke="#111" stroke-width="1.5"/>`; }
    if (k.id === 'latch') {
      if (v.toggle === 'switch') { const x = cx - 6, y = cy - 16; extra += `<rect x="${f1(x)}" y="${f1(y)}" width="12" height="32" rx="6" fill="#fff" stroke="#111"/><circle cx="${f1(cx)}" cy="${f1(s.latch ? y + 7 : y + 25)}" r="5" fill="#111"/>`; }
      if (v.toggle === 'power') { const r = 8, c = s.latch ? '#fff' : '#111'; extra += `<path d="M${f1(cx - 5.7)} ${f1(cy - 5.7)}A${r} ${r} 0 1 0 ${f1(cx + 5.7)} ${f1(cy - 5.7)}M${f1(cx)} ${f1(cy - 10)}V${f1(cy)}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`; }
    }
    const lab = v.form === 'dots' ? '' : label(k);
    const [lx, ly] = labelPos(k, G), fs = Math.min(12, Math.max(9, G.w * .3));
    const text = lab ? `<text x="${f1(lx)}" y="${f1(ly)}" text-anchor="middle" font-size="${f1(fs)}" fill="${tc}" pointer-events="none">${esc(lab)}</text>` : '';
    const rt = v.route === 'on' ? routeText(k, k.fn ? '·' : (I.map[k.id] || ['—'])[0], T) : '';
    keys += `<g data-x="${k.ext}"${tf}><title>${esc(k.label)} · ${E.nm(k.ext)}</title><path d="${G.d}" fill="${fill}" stroke="#111" stroke-width="${sw}"${dash}/>${extra}${text}</g>${rt}`;
  }
  curG = null; let prog = '';
  if (cur && !inf.waiting) {
    const k = LKEYS.find(x => x.id === cur), G0 = geo[cur];
    const G = (v.radio === 'height' && k.id === sel) ? {...G0, y:G0.y - 10, d:G0.d} : G0;
    curG = G;
    const tr = (v.radio === 'height' && k.id === sel) ? ' transform="translate(0 -10)"' : '';
    if (v.prog === 'drain') prog = `<clipPath id="sp-cp"><path d="${G0.d}"${tr}/></clipPath><rect id="sp-pp" clip-path="url(#sp-cp)" x="${f1(G.x)}" y="${f1(G.y)}" width="${f1(G.w)}" height="${f1(G.h)}" fill="#111" fill-opacity=".45" pointer-events="none"/>`;
    if (v.prog === 'pie' || v.prog === 'pieup') { const pc = curG.pc = {x:G.x + G.w / 2, y:v.prog === 'pie' ? G.y + G.h / 2 : G.y - 13}; prog = `<circle cx="${f1(pc.x)}" cy="${f1(pc.y)}" r="9" fill="#fff" stroke="#111" stroke-width="1.5" pointer-events="none"/><path id="sp-pp" fill="#111" pointer-events="none"/>`; }
    if (v.prog === 'outline') prog = `<path id="sp-pp" d="${G0.d}"${tr} fill="none" stroke="#111" stroke-width="5" pathLength="100" stroke-dasharray="0 100" pointer-events="none"/>`;
    if (v.prog === 'bar') prog = `<rect x="${f1(G.x)}" y="${f1(G.y + G.h + 3)}" width="${f1(G.w)}" height="5" fill="#fff" stroke="#111" stroke-width=".75"/><rect id="sp-pp" x="${f1(G.x)}" y="${f1(G.y + G.h + 3)}" width="0" height="5" fill="#111"/>`;
  }
  fitSvg(ph, WX + LW, VH);
  ph.innerHTML = DEFS + wheels(T) + `<g transform="translate(${WX} 0)">` + back + keys + prog + top + '</g>';
}
// Pitch and mod wheels, left of the latch key.
const WX = 46, WH = 56;
const wheelY = T => T + H - WH;
function wheels(T) {
  const y = wheelY(T);
  return [['x', s.modX], ['y', s.modY]].map(([ax, val], j) => { const x = 4 + j * 20;
    return `<g data-wheel="${ax}"><title>${ax === 'x' ? 'Pitch wheel' : 'Mod wheel'}</title><rect x="${x}" y="${y}" width="12" height="${WH}" rx="6" fill="#fff" stroke="#111"/><circle cx="${x + 6}" cy="${f1(y + 50 - val * 44)}" r="4.5" fill="#111"/></g>`; }).join('');
}
function routeText(k, m, T) {
  const yb = T + H + 26;
  return `<text x="${f1(k.fn ? k.cx : (v.form === 'linear' ? k.cxc : k.cx))}" y="${yb + (k.row === 'b' && v.form !== 'linear' ? 24 : 12)}" text-anchor="middle" font-size="9" fill="#555">${esc(m)}</text>`;
}
function updProg(p) {
  const el = ph.querySelector('#sp-pp'); if (!el || !curG) return;
  const G = curG;
  if (v.prog === 'drain') el.setAttribute('height', f1(G.h * (1 - p)));
  if (v.prog === 'outline') el.setAttribute('stroke-dasharray', f1(p * 100) + ' 100');
  if (v.prog === 'bar') el.setAttribute('width', f1(G.w * p));
  if (v.prog === 'pie' || v.prog === 'pieup') {
    const {x, y} = G.pc, r = 9, a = 2 * Math.PI * Math.min(p, .999);
    el.setAttribute('d', p <= .001 ? '' : `M${x} ${y}L${x} ${y - r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${f1(x + r * Math.sin(a))} ${f1(y - r * Math.cos(a))}Z`);
  }
}

// ---------- right: chord keys, same shapes laid out as a keyboard ----------
function renderHm() {
  const {T, VH} = vt(), I = E.inst(), c = E.chordAt(), pcs = c ? c.pcs : [], cr = c ? c.root : -1;
  let out = '';
  for (const k of sortDraw(RKEYS)) {
    const G = FORM[v.form](k, T), m = k.ext, held = s.held.has(m), lat = s.ckeys.has(m) && !held, pc = E.pcOf(m), blk = k.row === 'b';
    const fill = held ? '#8a8a8a' : lat ? (blk ? 'url(#sp-hatchw)' : 'url(#sp-hatch)') : blk ? '#444' : '#fff';
    const [lx, ly] = labelPos(k, G), mark = pcs.includes(pc) ? (pc === cr ? 'root' : 'tone') : '';
    const mc = blk && !held ? '#fff' : '#111';
    const dot = mark ? `<circle cx="${f1(lx)}" cy="${f1(v.form === 'dots' ? G.y + G.h / 2 : ly - 4)}" r="${v.form === 'dots' ? 3.5 : 5}" fill="${mark === 'root' ? mc : 'none'}" stroke="${mc}" stroke-width="1.5" pointer-events="none"/>` : '';
    const lab = pc === 0 ? `<text x="${f1(v.form === 'linear' ? k.cxc : k.cx)}" y="${T + H + 18}" text-anchor="middle" font-size="11" fill="#555">${E.nm(m)}</text>` : '';
    const rt = v.route === 'on' ? routeText(k, I.off == null ? '—' : E.nm(m + I.off), T) : '';
    out += `<g data-x="${m}"><title>${E.nm(m)}</title><path d="${G.d}" fill="${fill}" stroke="#111"/>${dot}</g>${lab}${rt}`;
  }
  fitSvg(hm, RW, VH);
  hm.innerHTML = DEFS + out;
  hm.style.opacity = I.pitched ? '' : '.3';
  hm.style.pointerEvents = I.pitched ? '' : 'none';
  $('sp-chord').textContent = !I.pitched ? 'Not used' : c ? c.name : 'None';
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
    E.set(ax === 'x' ? 'modX' : 'modY', Math.max(0, Math.min(1, (wheelY(vt().T) + 50 - q.y) / 44))); };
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
