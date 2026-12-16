// Concept 3: Composer. The part the engine composes is the hero. Inputs shrink to the mini dots.
(window.CONCEPTS = window.CONCEPTS || []).push({id:'composer', n:3, title:'Composer', mount(root) {
const E = UJ, s = E.s;
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f1 = n => Math.round(n * 10) / 10;

const VAR = [
 ['part','The part','Composer page',[['roll','Piano roll'],['notation','Notation']]],
 ['art','Articulations and samples','Composer page',[['both','On the notes + sample lanes'],['marks','On the notes'],['lanes','Sample lanes only'],['off','Hidden']]],
 ['time','Time','Composer page',[['scroll','Scrolling'],['page','Fixed']]],
 ['ahead','Composed ahead','Composer page',[['ghost','Everything'],['hide','Only what has played']]]
];
const DEF = {part:'roll', art:'both', time:'scroll', ahead:'ghost'};
let v = {...DEF};
try { const sv = JSON.parse(localStorage.getItem('uj-composer') || '{}'); for (const k in DEF) if (VAR.find(x => x[0] === k)[3].some(o => o[0] === sv[k])) v[k] = sv[k]; } catch (e) {}
const save = () => { try { localStorage.setItem('uj-composer', JSON.stringify(v)); } catch (e) {} };

root.innerHTML = `
<div class="plug">
 <div class="ptitle"></div>
 <div class="pspace"></div>
 <div class="hero"><svg id="co-hero" viewBox="0 0 1000 300" role="img" aria-label="The composed part"></svg></div>
 <div class="row flds crow">
  <div class="fld"><span class="cap">Style</span><select class="bank" aria-label="Style"></select></div>
  <div class="fld"><span class="cap">Latch</span><label class="chk"><input id="co-latch" type="checkbox"> Hold chords</label></div>
  <div class="fld"><span class="cap">Key lock</span><select class="key" aria-label="Key lock"></select></div>
  <div class="fld"><span class="cap">DAW chords</span><label class="chk"><input id="co-daw" type="checkbox"> Follow song</label></div>
 </div>
 <div class="dotrow">
  <div class="dhalf l"><svg class="dots" id="co-rd" role="group" aria-label="Input: rhythm zone keys and wheels"></svg></div>
  <div class="dhalf r"><svg class="dots" id="co-hd" role="group" aria-label="Input: harmony zone keys"></svg></div>
 </div>
</div>
<div class="vars" id="co-vars">${VAR.map(([k, t, src, opts]) => `<fieldset><legend>${t}</legend>${opts.map(([val, lab]) => `<label><input type="radio" name="co-${k}" value="${val}"${v[k] === val ? ' checked' : ''}> ${lab}</label>`).join('')}</fieldset>`).join('')}</div>`;
const $ = id => root.querySelector('#' + id);

// ---------- what was played (history) ----------
let hist = [], steps = new Map(), maxK = -1, lastInst = s.inst, frozen = null;
const reset = () => { hist = []; steps = new Map(); maxK = -1; };
const seen = k => { if (k < maxK) reset(); maxK = Math.max(maxK, k); };
const offPart = E.on('part', e => { seen(e.k); hist.push(e); if (hist.length > 600) hist = hist.filter(h => h.k >= maxK - 120); });
const offStep = E.on('step', e => { seen(e.k); steps.set(e.k, e); if (steps.size > 200) for (const k of steps.keys()) { if (k < maxK - 120) steps.delete(k); else break; } });

// ---------- geometry ----------
const HW = 1000, G = 96, N = 48, CW = (HW - G - 8) / N, NOTE_T = 40, NOTE_H = 112;
const RANGE = {gtr:[50,82], bass:[33,60], keys:[43,81], strings:[43,81]};
const DRUMS = [['crash','Crash'],['ohat','Open hat'],['hat','Hat'],['clap','Clap'],['tom','Tom'],['snare','Snare'],['kick','Kick']];
const LANES = {
  gtr:[['strum','Strum direction'],['fret','Fret noise'],['mute','Palm mute']],
  bass:[['tp','Thumb / pop'],['ghost','Ghost notes'],['slide','Slides'],['fret','Fret noise']],
  keys:[['pedal','Sustain pedal'],['pnoise','Pedal noise']],
  strings:[['bow','Bow direction'],['style','Spiccato / legato']],
  drums:[['dghost','Ghost notes'],['accent','Accents'],['roll','Rolls']]
};
const kind = () => E.inst().pitched ? E.inst().voice : 'drums';

const sq = (cx, cy, dn, col) => dn ? `<path d="M${f1(cx - 4)} ${f1(cy + 3)}V${f1(cy - 3)}H${f1(cx + 4)}V${f1(cy + 3)}" fill="none" stroke="${col}" stroke-width="1.5"/>` : `<path d="M${f1(cx - 4)} ${f1(cy - 3)}L${f1(cx)} ${f1(cy + 3)}L${f1(cx + 4)} ${f1(cy - 3)}" fill="none" stroke="${col}" stroke-width="1.5"/>`;
const squig = (cx, cy, col) => `<path d="M${f1(cx - 6)} ${f1(cy)}l2 -3l2 6l2 -6l2 6l2 -6l2 3" fill="none" stroke="${col}" stroke-width="1.2"/>`;
const txt = (x, y, t, col, sz = 10, extra = '') => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" font-size="${sz}" fill="${col}"${extra}>${t}</text>`;
const accent = (cx, cy, col) => `<path d="M${f1(cx - 4)} ${f1(cy - 3)}L${f1(cx + 4)} ${f1(cy)}L${f1(cx - 4)} ${f1(cy + 3)}" fill="none" stroke="${col}" stroke-width="1.3"/>`;

// ---------- hero ----------
function renderHero() {
  const I = E.inst(), K = kind(), i = E.info();
  let stepF;
  if (i.cur && !i.waiting) { stepF = i.step; frozen = stepF; } else stepF = frozen;
  const live = i.cur && !i.waiting;
  const w0 = stepF == null ? 0 : v.time === 'scroll' ? stepF - 12 : Math.floor(stepF / N) * N;
  const X = k => G + (k - w0) * CW, inWin = (k, d = 1) => k + d >= w0 && k <= w0 + N;
  const lanes = v.art === 'both' || v.art === 'lanes' ? LANES[K] : [], marks = v.art === 'both' || v.art === 'marks';
  const LT = NOTE_T + NOTE_H + 4, LH = 12, H = LT + lanes.length * LH + 16;
  $('co-hero').setAttribute('viewBox', `0 0 ${HW} ${H}`);

  // collect events: played (history) and composed ahead (plan)
  const pl = live && v.ahead === 'ghost' ? E.plan(Math.floor(stepF), Math.ceil(w0 + N + 1)) : {evs:[], steps:[]};
  const evs = hist.filter(e => inWin(e.k, e.d || 1) && (v.ahead === 'ghost' || e.k <= stepF)).concat(pl.evs.filter(e => inWin(e.k, e.d || 1)));
  const allSteps = new Map(steps); pl.steps.forEach(st => allSteps.set(st.k, st));
  const fut = k => stepF == null || k > stepF;

  let bg = '', grid = '', ctx = '', labs = '', notes = '', mk = '', ln = '', ov = '';
  // background: played vs ahead
  if (stepF != null) {
    const xp = Math.max(G, Math.min(HW - 8, X(stepF)));
    bg += `<rect x="${G}" y="${NOTE_T}" width="${f1(xp - G)}" height="${NOTE_H}" fill="#f2f2f2"/>`;
  }
  // rows
  let yOf, rh;
  if (K === 'drums') {
    rh = NOTE_H / DRUMS.length; yOf = d => NOTE_T + DRUMS.findIndex(x => x[0] === d) * rh;
    DRUMS.forEach(([id, lab], r) => grid += `<text x="${G - 6}" y="${f1(NOTE_T + r * rh + rh * .65)}" text-anchor="end" font-size="10">${lab}</text><line x1="${G}" x2="${HW - 8}" y1="${f1(NOTE_T + (r + 1) * rh)}" y2="${f1(NOTE_T + (r + 1) * rh)}" stroke="#e2e2e2"/>`);
  } else if (v.part === 'roll') {
    const [lo, hi] = RANGE[K]; rh = NOTE_H / (hi - lo + 1); yOf = m => NOTE_T + (hi - Math.max(lo, Math.min(hi, m))) * rh;
    const c = E.chordAt(stepF == null ? 0 : Math.floor(stepF)), pcs = c ? c.pcs : [];
    for (let m = lo; m <= hi; m++) {
      if (E.isBlack(m)) grid += `<rect x="${G}" y="${f1(yOf(m))}" width="${HW - 8 - G}" height="${f1(rh)}" fill="#000" fill-opacity=".045"/>`;
      if (E.pcOf(m) === 0) grid += `<text x="${G - 6}" y="${f1(yOf(m) + rh * .85)}" text-anchor="end" font-size="10">${E.nm(m)}</text><line x1="${G}" x2="${HW - 8}" y1="${f1(yOf(m) + rh)}" y2="${f1(yOf(m) + rh)}" stroke="#ccc"/>`;
    }
  }
  // bar lines
  for (let k = Math.ceil(w0 / 4) * 4; k <= w0 + N; k += 4) {
    const x = X(k); if (x < G) continue;
    grid += `<line x1="${f1(x)}" x2="${f1(x)}" y1="3" y2="${LT + lanes.length * LH}" stroke="${k % 16 ? '#ddd' : '#111'}" stroke-width="${k % 16 ? 1 : 1}"/>`;
    if (k % 16 === 0) grid += `<text x="${f1(x + 3)}" y="${H - 4}" font-size="10" fill="#555">bar ${k / 16 + 1}</text>`;
  }

  // context lanes: what the engine read
  {
    labs += `<text x="${G - 6}" y="14" text-anchor="end" font-size="10">Phrase</text><text x="${G - 6}" y="32" text-anchor="end" font-size="10">Chord</text>`;
    const runs = key => {
      const ks = [...allSteps.keys()].filter(k => inWin(k)).sort((a, b) => a - b), out = [];
      for (const k of ks) { const val = allSteps.get(k)[key], r = out[out.length - 1]; if (r && r.val === val && k === r.k1 + 1) r.k1 = k; else out.push({val, k0:k, k1:k}); }
      return out;
    };
    for (const r of runs('sl')) {
      const x0 = Math.max(G, X(r.k0)), x1 = Math.min(HW - 8, X(r.k1 + 1)); if (x1 - x0 < 2) continue;
      const f = fut(r.k0), cur = stepF != null && r.k0 <= stepF && stepF < r.k1 + 1, xp = cur ? Math.min(x1, X(stepF)) : x1;
      if (cur && x1 > xp + 2) ctx += `<rect x="${f1(xp)}" y="3" width="${f1(x1 - xp - 1)}" height="15" fill="#fff" stroke="#111" stroke-dasharray="3 2"/>`;
      ctx += `<rect x="${f1(x0 + 1)}" y="3" width="${f1(Math.max(0, xp - x0 - 1))}" height="15" fill="${cur ? '#111' : '#fff'}" stroke="#111" stroke-width="1"${f ? ' stroke-dasharray="3 2"' : ''}/>` +
        (x1 - x0 > 40 ? `<text x="${f1(x0 + 6)}" y="14" font-size="10" fill="${cur && xp - x0 > 60 ? '#fff' : '#111'}">${esc(E.BYID[r.val].label)}</text>` : '');
    }
    if (K === 'drums') ctx += `<text x="${G + 6}" y="32" font-size="10" fill="#777">Drums ignore chords</text>`;
    else for (const r of runs('chord')) {
      if (!r.val) continue;
      const x0 = Math.max(G, X(r.k0)), x1 = Math.min(HW - 8, X(r.k1 + 1)); if (x1 - x0 < 2) continue;
      const f = fut(r.k0);
      ctx += `<rect x="${f1(x0 + 1)}" y="21" width="${f1(x1 - x0 - 2)}" height="15" fill="#fff" stroke="#111"${f ? ' stroke-dasharray="3 2"' : ''}/>` + (x1 - x0 > 24 ? `<text x="${f1(x0 + 6)}" y="32" font-size="10" font-weight="600">${esc(r.val)}</text>` : '');
    }
  }

  // notes
  const pitched = evs.filter(e => e.notes).sort((a, b) => a.k - b.k);
  if (K === 'drums') {
    for (const e of evs) if (e.drum) {
      const f = fut(e.k), y = yOf(e.drum); if (y == null || isNaN(y)) continue;
      const ghost = e.art.includes('ghost'), hh = rh * (ghost ? .35 : .5 + .3 * Math.min(1, e.g)), x = X(e.k);
      const on = stepF != null && e.k <= stepF && stepF < e.k + 1;
      notes += `<rect x="${f1(x + 1)}" y="${f1(y + (rh - hh) / 2)}" width="${f1(CW - 2)}" height="${f1(hh)}" fill="${f ? '#fff' : '#111'}" fill-opacity="${f ? 1 : .45 + .55 * Math.min(1, e.g)}" stroke="#111" stroke-width="${on ? 2.5 : 1}"${f ? ' stroke-dasharray="2 2"' : ''}/>`;
      if (marks) {
        const col = f ? '#888' : '#111';
        if (ghost) mk += txt(x - 2, y + rh * .65, '(', col, 11) + txt(x + CW + 2, y + rh * .65, ')', col, 11);
        if (e.art.includes('accent')) mk += accent(x + CW / 2, y - 1, col);
        if (e.art.includes('roll')) mk += `<path d="M${f1(x + 2)} ${f1(y + 4)}l4 -3M${f1(x + 2)} ${f1(y + 7)}l4 -3M${f1(x + 2)} ${f1(y + 10)}l4 -3" stroke="${col}"/>`;
      }
    }
  } else if (v.part === 'roll') {
    let prev = null;
    for (const e of pitched) {
      const f = fut(e.k), x = X(e.k), w = Math.max(2, e.d * CW - 3), col = f ? '#888' : '#111';
      const on = stepF != null && e.k <= stepF && stepF < e.k + e.d, ghost = e.art.includes('ghost');
      for (const m of e.notes) {
        const y = yOf(m);
        if (ghost) notes += `<path d="M${f1(x)} ${f1(y)}l${f1(rh)} ${f1(rh)}M${f1(x)} ${f1(y + rh)}l${f1(rh)} ${f1(-rh)}" stroke="${col}" stroke-width="1.5"/>`;
        else notes += `<rect x="${f1(x)}" y="${f1(y + .5)}" width="${f1(w)}" height="${f1(Math.max(2, rh - 1))}" fill="${f ? '#fff' : '#111'}" fill-opacity="${f ? 1 : .4 + .6 * Math.min(1, e.g)}" stroke="#111" stroke-width="${on ? 2.5 : f ? 1 : .5}"${f ? ' stroke-dasharray="3 2"' : ''}/>`;
      }
      if (e.art.includes('slide') && prev) {
        const a = prev.notes[0], b = e.notes[0];
        notes += `<line x1="${f1(X(prev.k + prev.d))}" y1="${f1(yOf(a) + rh / 2)}" x2="${f1(x)}" y2="${f1(yOf(b) + rh / 2)}" stroke="${col}" stroke-width="1.5"${f ? ' stroke-dasharray="3 2"' : ''}/>`;
      }
      if (!ghost) prev = e;
      if (marks) mk += noteMarks(e, x, Math.min(...e.notes.map(yOf)) - 6, w, col);
    }
  } else {
    notes += notation(pitched, X, fut, stepF, marks);
    const ym = NOTE_T + NOTE_H / 2 + 2;
    labs += `<text x="${G - 6}" y="${f1(ym - 6 * 3.6 + 4)}" text-anchor="end" font-size="10">Treble</text><text x="${G - 6}" y="${f1(ym + 6 * 3.6 + 4)}" text-anchor="end" font-size="10">Bass</text>`;
  }

  // sample lanes
  lanes.forEach(([id, lab], li) => {
    const y = LT + li * LH, cy = y + LH / 2;
    labs += `<text x="${G - 6}" y="${f1(cy + 3)}" text-anchor="end" font-size="9">${lab}</text>`;
    ln += `<line x1="${G}" x2="${HW - 8}" y1="${y + LH}" y2="${y + LH}" stroke="#e2e2e2"/>`;
    for (const e of evs) {
      const f = fut(e.k), x = X(e.k), cx = x + CW / 2, col = f ? '#999' : '#111', a = e.art || [];
      if (x < G - CW) continue;
      if (id === 'strum' && (a.includes('down') || a.includes('up'))) ln += sq(cx, cy, a.includes('down'), col);
      if (id === 'mute' && a.includes('mute')) ln += `<rect x="${f1(x)}" y="${f1(cy - 2)}" width="${f1(Math.max(3, e.d * CW - 1))}" height="4" fill="${col}"/>`;
      if ((id === 'fret' && e.fx === 'fret') || (id === 'pnoise' && (e.fx === 'pedal' || e.fx === 'pedalup'))) ln += squig(x + CW * (e.fx === 'fret' ? 1 : .5), cy, col);
      if (id === 'tp' && (a.includes('thumb') || a.includes('pop'))) ln += txt(cx, cy + 4, a.includes('thumb') ? 'T' : 'P', col, 11, ' font-weight="700"');
      if (id === 'ghost' && a.includes('ghost')) ln += txt(cx, cy + 4, '×', col, 12);
      if (id === 'slide' && a.includes('slide')) ln += `<line x1="${f1(cx - 5)}" y1="${f1(cy + 4)}" x2="${f1(cx + 5)}" y2="${f1(cy - 4)}" stroke="${col}" stroke-width="1.5"/>`;
      if (id === 'bow' && (a.includes('downbow') || a.includes('upbow'))) ln += sq(cx, cy, a.includes('downbow'), col);
      if (id === 'style' && a.includes('spicc')) ln += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="2" fill="${col}"/>`;
      if (id === 'style' && a.includes('legato')) ln += `<path d="M${f1(x + 2)} ${f1(cy + 4)}Q${f1(x + e.d * CW / 2)} ${f1(cy - 8)} ${f1(x + e.d * CW - 2)} ${f1(cy + 4)}" fill="none" stroke="${col}" stroke-width="1.3"/>`;
      if (id === 'dghost' && a.includes('ghost')) ln += txt(cx, cy + 4, '( )', col, 10);
      if (id === 'accent' && a.includes('accent')) ln += accent(cx, cy, col);
      if (id === 'roll' && a.includes('roll')) ln += `<path d="M${f1(cx - 4)} ${f1(cy + 2)}l4 -4M${f1(cx - 1)} ${f1(cy + 4)}l4 -4M${f1(cx + 2)} ${f1(cy + 6)}l4 -4" stroke="${col}"/>`;
    }
    if (id === 'pedal') {
      const pe = evs.filter(e => e.fx === 'pedal' || e.fx === 'pedalup').sort((a, b) => a.k - b.k);
      pe.forEach((e, j) => {
        if (e.fx !== 'pedal') return;
        const up = pe.slice(j + 1).find(x => x.fx === 'pedalup'), k1 = up ? up.k + .75 : w0 + N;
        const x0 = Math.max(G, X(e.k)), x1 = Math.min(HW - 8, X(k1)), f = fut(e.k);
        if (x1 > x0) ln += `<path d="M${f1(x0)} ${f1(cy + 5)}V${f1(cy - 4)}H${f1(x1)}V${f1(cy + 5)}" fill="none" stroke="${f ? '#999' : '#111'}" stroke-width="2"${f ? ' stroke-dasharray="3 2"' : ''}/>`;
      });
    }
  });

  // playhead + overlays
  if (stepF != null) {
    const xp = X(stepF);
    if (xp >= G && xp <= HW - 8) ov += `<line x1="${f1(xp)}" x2="${f1(xp)}" y1="2" y2="${LT + lanes.length * LH}" stroke="#111" stroke-width="2"/>` +
''
  }
  if (!live) {
    const msg = i.waiting ? 'Waiting for a chord' : stepF == null ? 'Nothing composed yet' : 'Stopped', cy = NOTE_T + NOTE_H / 2;
    ov += `<rect x="${HW / 2 - 110}" y="${cy - 20}" width="220" height="36" fill="#fff" stroke="#111"/>` + txt(HW / 2, cy + 3, msg, '#111', 13, ' font-weight="600"');
  }
  $('co-hero').innerHTML = `<defs><clipPath id="co-clip"><rect x="${G}" y="0" width="${HW - 8 - G}" height="${H}"/></clipPath></defs>` +
    `<rect x="${G}" y="${NOTE_T}" width="${HW - 8 - G}" height="${NOTE_H}" fill="#fff" stroke="#111"/>` + bg + grid +
    `<g clip-path="url(#co-clip)">${ctx}${notes}${mk}${ln}</g>` + labs
    + ov;
}
function noteMarks(e, x, y, w, col) {
  const a = e.art; let o = '';
  if (a.includes('down') || a.includes('downbow')) o += sq(x + 5, y, true, col);
  if (a.includes('up') || a.includes('upbow')) o += sq(x + 5, y, false, col);
  if (a.includes('mute')) o += txt(x + 16, y + 3, 'PM', col, 8);
  if (a.includes('thumb')) o += txt(x + 4, y + 3, 'T', col, 9, ' font-weight="700"');
  if (a.includes('pop')) o += txt(x + 4, y + 3, 'P', col, 9, ' font-weight="700"');
  if (a.includes('accent')) o += accent(x + 5, y, col);
  if (a.includes('spicc')) o += `<circle cx="${f1(x + 12)}" cy="${f1(y)}" r="1.6" fill="${col}"/>`;
  if (a.includes('legato')) o += `<path d="M${f1(x + 2)} ${f1(y + 3)}Q${f1(x + w / 2)} ${f1(y - 7)} ${f1(x + w - 2)} ${f1(y + 3)}" fill="none" stroke="${col}" stroke-width="1.2"/>`;
  return o;
}
// proportional notation on a grand staff
const LET = [0,0,1,1,2,3,3,4,4,5,5,6];
const stepOf = m => Math.floor(m / 12) * 7 + LET[E.pcOf(m)];
function notation(pitched, X, fut, stepF, marks) {
  const ym = NOTE_T + NOTE_H / 2 + 2, hs = 3.6, yy = st => ym - (st - 35) * hs;
  let o = '';
  for (const st of [37,39,41,43,45,25,27,29,31,33]) o += `<line x1="${G}" x2="${HW - 8}" y1="${f1(yy(st))}" y2="${f1(yy(st))}" stroke="#111"/>`;
  for (const e of pitched) {
    const f = fut(e.k), x = X(e.k) + 6, col = f ? '#888' : '#111', ghost = e.art.includes('ghost');
    const on = stepF != null && e.k <= stepF && stepF < e.k + e.d;
    let top = Infinity;
    for (const m of e.notes) {
      const st = stepOf(m), y = yy(st); top = Math.min(top, y);
      for (let l = 47; l <= st; l += 2) o += `<line x1="${f1(x - 8)}" x2="${f1(x + 8)}" y1="${f1(yy(l))}" y2="${f1(yy(l))}" stroke="#111"/>`;
      for (let l = 23; l >= st; l -= 2) o += `<line x1="${f1(x - 8)}" x2="${f1(x + 8)}" y1="${f1(yy(l))}" y2="${f1(yy(l))}" stroke="#111"/>`;
      if (st === 35) o += `<line x1="${f1(x - 8)}" x2="${f1(x + 8)}" y1="${f1(y)}" y2="${f1(y)}" stroke="#111"/>`;
      if (E.isBlack(m)) o += txt(x - 11, y + 4, '♯', col, 10);
      o += `<line x1="${f1(x + 5)}" x2="${f1(x + Math.max(6, e.d * CW - 4))}" y1="${f1(y)}" y2="${f1(y)}" stroke="${col}" stroke-width="${f ? 1 : 2}" stroke-opacity=".5"/>`;
      o += ghost ? `<path d="M${f1(x - 4)} ${f1(y - 4)}l8 8M${f1(x - 4)} ${f1(y + 4)}l8 -8" stroke="${col}" stroke-width="1.5"/>` :
        `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="5" ry="3.6" transform="rotate(-20 ${f1(x)} ${f1(y)})" fill="${f ? '#fff' : '#111'}" stroke="${on ? '#111' : col}" stroke-width="${on ? 2.5 : 1.3}"${f ? ' stroke-dasharray="2 1.5"' : ''}/>`;
    }
    if (marks) o += noteMarks(e, x - 5, Math.min(top, yy(47)) - 8, e.d * CW, col);
  }
  return o;
}

// ---------- input: the same mini dots as Instrumentalist ----------
const renderInput = () => E.renderDots($('co-rd'), $('co-hd'));

// ---------- readouts ----------
function renderHeader() { $('co-daw').checked = s.daw; $('co-latch').checked = s.latch; }
function render() {
  if (s.inst !== lastInst) { lastInst = s.inst; reset(); frozen = null; }
  renderHeader(); renderInput(); renderHero();
}

// ---------- events ----------
function pointerKeys(el) {
  const ptr = new Map();
  el.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-x]'); if (!g) return;
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {}
    const x = +g.dataset.x; ptr.set(e.pointerId, x); E.press(x, 'ui');
  });
  const up = e => { const x = ptr.get(e.pointerId); if (x == null) return; ptr.delete(e.pointerId); E.release(x); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
pointerKeys($('co-rd')); pointerKeys($('co-hd'));
$('co-latch').addEventListener('change', e => { if (e.target.checked !== s.latch) { E.press(E.BYID.latch.ext, 'ui'); E.release(E.BYID.latch.ext); } });
$('co-daw').addEventListener('change', e => E.set('daw', e.target.checked));
$('co-vars').addEventListener('change', e => { const n = e.target.name; if (!n || !n.startsWith('co-')) return; v[n.slice(3)] = e.target.value; save(); render(); });

const offChange = E.on('change', render);
let raf = 0, lastT = 0, lastMod = '';
const loop = t => {
  if (t - lastT > 30) { lastT = t; renderHero(); const m = s.modX.toFixed(2) + s.modY.toFixed(2); if (m !== lastMod) { lastMod = m; renderInput(); } }
  raf = requestAnimationFrame(loop);
};
render(); raf = requestAnimationFrame(loop);
return () => { offChange(); offPart(); offStep(); cancelAnimationFrame(raf); };
}});
