// Shared engine for the translation-layer prototypes.
// External keys come in (mouse, computer keys, MIDI), the layer routes them to the
// selected instrument's internal keys, and a small step sequencer plays the part.
// MIDI note numbers use C3 = 60, as UJAM's manuals do.
window.UJ = (() => {
'use strict';
const NN = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const pcOf = m => ((m % 12) + 12) % 12;
const nm = m => NN[pcOf(m)] + (Math.floor(m / 12) - 2);
const num = s => { const r = /^([A-G]#?)(-?\d)$/.exec(s); return NN.indexOf(r[1]) + (+r[2] + 2) * 12; };
const isBlack = m => [1,3,6,8,10].includes(pcOf(m));
const AB = {Intro:'In',Verse:'V',Fill:'Fl',Chorus:'Ch',Ending:'End',Special:'Sp',Breakdown:'Br',Stop:'Stop'};

// External phrase layout: the song-part schema laid out like Virtual Drummer's keys,
// two octaves lower so phrases sit left of the chord range.
// [key, id, section, number, kind, intensity]
const SLOTS = [
 ['C1','v1','Verse',1,'loop',.25], ['C#1','i1','Intro',1,'intro',.2], ['D1','v2','Verse',2,'loop',.32],
 ['D#1','i2','Intro',2,'intro',.35], ['E1','v3','Verse',3,'loop',.4], ['F1','v4','Verse',4,'loop',.48],
 ['F#1','f1','Fill',1,'fill',.6], ['G1','v5','Verse',5,'loop',.55], ['G#1','f2','Fill',2,'fill',.75],
 ['A1','c1','Chorus',1,'loop',.6], ['A#1','f3','Fill',3,'fill',.9], ['B1','c2','Chorus',2,'loop',.68],
 ['C2','c3','Chorus',3,'loop',.76], ['D2','c4','Chorus',4,'loop',.86],
 ['E2','c5','Chorus',5,'loop',1], ['F2','s1','Special',1,'loop',.45],
 ['F#2','b1','Breakdown',1,'brk',.12], ['G2','s2','Special',2,'loop',.6], ['G#2','b2','Breakdown',2,'brk',.2],
 ['A2','s3','Special',3,'loop',.8], ['A#2','b3','Breakdown',3,'brk',.3], ['B2','stop','Stop',0,'stop',0]
].map(([k,id,sec,n,kind,int]) => ({ext:num(k), key:k, id, sec, n, kind, int,
  len: kind === 'loop' || kind === 'brk' ? 2 : 1,
  short: AB[sec] + (n || ''), label: sec + (n ? ' ' + n : '')}));
const FN = [
 {ext:num('A#0'), key:'A#0', id:'latch', kind:'toggle', label:'Latch', short:'Latch'}
];
const BYID = {}, BYEXT = {};
[...SLOTS, ...FN].forEach(x => { BYID[x.id] = x; BYEXT[x.ext] = x; });
const H_LO = num('C3'), H_HI = num('B4');
// Drum instruments: the chord zone becomes a pad zone, one drum per key from C3 up.
const DRUM_KEYS = {}; ['kick','snare','clap','hat','ohat','tom','crash','perc'].forEach((d, i) => DRUM_KEYS[num('C3') + i] = d);
const DRUM_NAMES = {kick:'Kick', snare:'Snare', clap:'Clap', hat:'Hat', tom:'Tom', ohat:'Open hat', crash:'Crash', perc:'Perc'};

// Internal layouts, read from the keyboard-zones page. Illustrative, not the real JSON.
const mp = str => Object.fromEntries(str.split('|').map(x => { const [id,k,...d] = x.trim().split(' '); return [id,[k,d.join(' ')]]; }));
const STYLE = 'i1 C#2 Style intro 1|i2 D#2 Style intro 2|v1 C2 Style loop 1|v2 C2 Style loop 1|v3 D2 Style loop 2|v4 D2 Style loop 2|v5 E2 Style loop 3|f1 F#2 Style fill 1|f2 G#2 Style fill 2|f3 A#2 Style fill 3|c1 F2 Style loop 4|c2 F2 Style loop 4|c3 G2 Style loop 5|c4 G2 Style loop 5|c5 A2 Style loop 6|stop B2 Stop';
const INST = {
 vg:{banks:['Campfire Strum', 'Funk Mutes', 'Arena Drive'], name:'Virtual Guitarist', title:'Sparkle 2', pitched:true, voice:'gtr', off:0, range:'C3–F5', wx:'Force', wy:'Damp', fy:'damp',
   map:mp(STYLE + '|s1 D0 Common: open 1/1|s2 E0 Common phrase|s3 G0 Common phrase|b1 C1 Common: muted 1/4|b2 D1 Common phrase|b3 E1 Common phrase')},
 vb:{banks:['Thumb Funk', 'Disco Octaves', 'Fusion Pops'], name:'Virtual Bassist', title:'Slap', pitched:true, voice:'bass', off:0, range:'C3–D5', wx:'Force', wy:'Damp', fy:'damp',
   map:mp(STYLE + '|s1 C1 Common phrase|s2 E1 Common phrase|s3 G1 Common phrase|b1 D0 Common: long notes|b2 F0 Common phrase|b3 A0 Common phrase')},
 vp:{banks:['Neo Soul', 'Gospel Chops', 'Lo-fi Keys'], name:'Virtual Pianist', title:'Vibe', pitched:true, voice:'keys', off:-12, range:'C2–F#4', wx:'Velocity', wy:'Busyness (thins the part)', fy:'thin',
   map:mp('i1 C#1 Low chord one-shot|i2 D#1 High chord one-shot|v1 C1 Right hand 1|v2 C1 Right hand 1|v3 D1 Right hand 2|v4 E1 Right hand 3|v5 E1 Right hand 3|f1 F#1 Fill 1|f2 G#1 Fill 2|f3 A#1 Fill 3|c1 F1 Both hands 4|c2 F1 Both hands 4|c3 G1 Both hands 5|c4 A1 Both hands 6|c5 A1 Both hands 6|s1 G1 Both hands 5|s2 A1 Both hands 6|s3 A1 Both hands 6|b1 C1 Right hand 1|b2 C1 Right hand 1|b3 D1 Right hand 2|stop B1 Stop')},
 se:{banks:['Cinematic Swell', 'Ostinato Drive', 'Pizzicato Play'], name:'Symphonic Elements', title:'Strings', pitched:true, voice:'strings', off:0, range:'C3–B4', wx:'High / Low', wy:'Min / Max (decrescendo)', fy:'soft',
   map:mp('i1 C#1 Addition 1|i2 C#1 Addition 1|f1 D#1 Addition 2|f2 F#1 Addition 3|f3 G#1 Addition 4|v1 C1 Phrase 1|v2 C1 Phrase 1|v3 D1 Phrase 2|v4 D1 Phrase 2|v5 E1 Phrase 3|c1 F1 Phrase 4|c2 F1 Phrase 4|c3 G1 Phrase 5|c4 G1 Phrase 5|c5 A1 Phrase 6|s1 G1 Phrase 5|s2 A1 Phrase 6|s3 A1 Phrase 6|b1 C1 Phrase 1|b2 C1 Phrase 1|b3 D1 Phrase 2|stop B1 Stop')},
 vd:{banks:['Garage Rock', 'Hard Rock', 'Punk Drive'], name:'Virtual Drummer', title:'Brute', pitched:false, voice:'drums', off:null, wx:'Mute snare ↔ kick', wy:'Softer', fy:'soft',
   map:Object.fromEntries(SLOTS.map(x => [x.id, [nm(x.ext + 24), x.label]]))},
 bm:{banks:['Trap', 'Drill', 'Boom Bap'], name:'Beatmaker', title:'Nemesis', pitched:false, voice:'beat', off:null, wx:'Mute snare ↔ kick', wy:'Filter highs', fy:'soft',
   map:mp('i1 C#1 Intro|i2 C#1 Intro|v1 F#1 Verse A|v2 F#1 Verse A|v3 F#1 Verse A|v4 G#1 Verse B|v5 G#1 Verse B|f1 D#1 Fill 1|f2 A#1 Fill 2|f3 A#1 Fill 2|c1 C#2 Chorus A|c2 C#2 Chorus A|c3 C#2 Chorus A|c4 D#2 Chorus B|c5 D#2 Chorus B|s1 G#2 Special|s2 G#2 Special|s3 G#2 Special|b1 F#2 Break|b2 F#2 Break|b3 F#2 Break|stop C#5 Stop (Off)')}
};

// ---------- state + events ----------
const s = {inst:'vg', bank:0, tonic:0, mode:'maj', keyLock:true, daw:false, latch:true, sound:true, tempo:100, modX:.5, modY:0,
  down:new Set(), held:new Set(), ckeys:new Set([60,64,67,71]), chord:null,
  loop:'v1', cur:null, next:null, oneStart:0, grid:null, armed:false, sched:-1, last:null, midi:''};
const L = {change:[], part:[], step:[], hit:[]};
const on = (t, f) => { L[t].push(f); return () => { const i = L[t].indexOf(f); if (i >= 0) L[t].splice(i, 1); }; };
const emit = (t, d) => L[t].slice().forEach(f => { try { f(d); } catch (e) { console.error(e); } });
const now = () => performance.now() / 1000;
const sd = () => 15 / s.tempo;
const inst = () => INST[s.inst];

// ---------- harmony ----------
const SCALE = {maj:[0,2,4,5,7,9,11], min:[0,2,3,5,7,8,10]};
const Q = [['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['maj7',[0,4,7,11]],['m7',[0,3,7,10]],['dim',[0,3,6]],
 ['m7♭5',[0,3,6,10]],['aug',[0,4,8]],['sus4',[0,5,7]],['sus2',[0,2,7]],['6',[0,4,7,9]],['m6',[0,3,7,9]],
 ['add9',[0,2,4,7]],['9',[0,2,4,7,10]],['maj9',[0,2,4,7,11]],['m9',[0,2,3,7,10]],['5',[0,7]]];
const scale = () => SCALE[s.mode].map(x => (x + s.tonic) % 12);
function detect(notes) {
  const pcs = [...new Set(notes.map(pcOf))], bass = pcOf(Math.min(...notes));
  let best = null;
  for (const r of pcs) {
    const iv = pcs.map(p => (p - r + 12) % 12).sort((a,b) => a - b).join(',');
    for (const [q,t] of Q) if (t.join(',') === iv) { const sc = (r === bass ? 2 : 0) + (q.length < 3 ? 1 : 0); if (!best || sc > best.sc) best = {r,q,t,sc}; }
  }
  if (!best) {
    const iv = new Set(pcs.map(p => (p - bass + 12) % 12)); let bq = Q[0], bs = -99;
    for (const e of Q) { const sc = e[1].filter(x => iv.has(x)).length * 2 - e[1].length; if (sc > bs) { bs = sc; bq = e; } }
    best = {r:bass, q:bq[0], t:bq[1]};
  }
  return {root:best.r, pcs:best.t.map(x => (x + best.r) % 12), name:NN[best.r] + best.q + (best.r !== bass ? '/' + NN[bass] : '')};
}
function snap(n) { const sc = scale(); let m = n; while (!sc.includes(pcOf(m))) m--; return m; }
function stackFrom(n, pcs) { const out = [n]; for (const p of pcs.slice(1)) { let m = out[out.length - 1] + 1; while (pcOf(m) !== p) m++; out.push(m); } return out; }
function triadOn(n) { const sc = scale(), d = sc.indexOf(pcOf(n)); return stackFrom(n, [0,2,4].map(i => sc[(d + i) % 7])); }
function interpret(keys) {
  if (!keys.length) return null;
  let n = [...keys].sort((a,b) => a - b), how = keys.length > 1 ? 'chord' : 'note';
  if (s.keyLock) { if (n.length === 1) { n = triadOn(snap(n[0])); how = 'key lock'; } else n = [...new Set(n.map(snap))]; }
  else if (n.length === 1) n = [n[0], n[0] + 4, n[0] + 7];
  const c = detect(n); c.notes = n; c.how = how; return c;
}
function dawChord(k) {
  const prog = s.mode === 'maj' ? [0,5,3,4] : [0,5,2,6], bar = Math.max(0, Math.floor((k ?? curStep()) / 16));
  const sc = scale(), root = 48 + sc[prog[bar % 4]];
  const c = detect(triadOn(root)); c.notes = triadOn(root); c.how = 'DAW chord track'; return c;
}
const curStep = () => s.grid == null ? 0 : Math.floor((now() - s.grid) / sd());
function chordAt(k) { if (s.chord) return s.chord; if (s.daw) return dawChord(k); return null; }
const hasChord = () => !!s.chord || s.daw;
function chordChanged() {
  s.chord = interpret([...s.ckeys]);
  if (!inst().pitched) return;
  if (s.cur && s.armed && hasChord()) { s.grid = now() + .02; s.sched = -1; s.oneStart = 0; s.armed = false; }
  else if (s.cur && !s.armed && !hasChord()) { s.grid = null; s.armed = true; }
}

// ---------- phrases ----------
function start(id, next = null) {
  s.cur = id; s.next = next;
  if (s.grid == null) {
    if (inst().pitched && !hasChord()) { s.armed = true; return; }
    s.grid = now() + .02; s.sched = -1; s.oneStart = 0;
  } else s.oneStart = Math.max(Math.ceil((now() - s.grid) / sd()), s.sched + 1);
  s.armed = false;
}
function stop() { s.cur = null; s.next = null; s.grid = null; s.armed = false; }
function go(id) { if (!id || id === 'stop') stop(); else start(id); }
function trigger(f) {
  switch (f.kind) {
    case 'loop': s.loop = f.id; start(f.id); break;
    case 'intro': if (!s.loop) s.loop = 'v1'; start(f.id, s.loop); break;
    case 'fill': start(f.id, s.loop || 'stop'); break;
    case 'brk': start(f.id, s.loop || 'stop'); break;
    case 'stop': stop(); break;
  }
}

// ---------- input ----------
function press(ext, src = 'ui') {
  if (s.down.has(ext)) return;
  s.down.add(ext); A.init();
  const f = BYEXT[ext];
  if (ext >= H_LO && ext <= H_HI && !inst().pitched) {
    const d = DRUM_KEYS[ext];
    if (d) { const t = now() + .005; if (s.sound) A.drum(t, d, .9); emit('hit', {t, drum:d, ext}); }
  } else if (ext >= H_LO && ext <= H_HI) {
    if (!s.held.size) s.ckeys.clear();
    s.held.add(ext); s.ckeys.add(ext); chordChanged();
  } else if (f && f.id === 'latch') {
    s.latch = !s.latch;
    if (!s.latch) { for (const k of [...s.ckeys]) if (!s.held.has(k)) s.ckeys.delete(k); chordChanged(); }
  }
  else if (f) trigger(f);
  s.last = route(ext); s.last.src = src;
  emit('change');
}
function release(ext) {
  if (!s.down.delete(ext)) return;
  if (ext >= H_LO && ext <= H_HI && s.held.has(ext)) { s.held.delete(ext); if (!s.latch) { s.ckeys.delete(ext); chordChanged(); } }
  const f = BYEXT[ext];
  if (f && f.kind === 'brk' && s.cur === f.id) go(s.loop);
  emit('change');
}
function releaseAll() { [...s.down].forEach(release); }
function set(k, v) {
  s[k] = v;
  if (['daw','keyLock','tonic','mode','inst'].includes(k)) {
    chordChanged();
    if (k === 'inst' && s.cur && !inst().pitched && s.armed) { s.grid = now() + .02; s.sched = -1; s.armed = false; }
  }
  emit('change');
}

// Where an external key goes for the current instrument.
function route(ext) {
  const I = inst(), f = BYEXT[ext], r = {ext, extName:nm(ext), inst:I.name};
  if (ext >= H_LO && ext <= H_HI) {
    r.kind = 'harm'; r.label = 'Chord input';
    if (!I.pitched) { r.kind = 'pad'; r.label = DRUM_KEYS[ext] ? DRUM_NAMES[DRUM_KEYS[ext]] : 'Unassigned'; r.int = null; r.desc = r.label; }
    else if (I.off == null) { r.int = null; r.desc = 'Not routed: ' + I.name + ' has no chord input'; }
    else { r.int = nm(ext + I.off); r.desc = 'Chord input (play range ' + I.range + ')'; }
  } else if (f && f.kind !== 'toggle' && f.kind !== 'mod') {
    const e = I.map[f.id]; r.kind = 'slot'; r.label = f.label; r.slot = f.id;
    r.int = e ? e[0] : null; r.desc = e ? e[1] : 'Not mapped';
    r.shared = SLOTS.filter(o => o.id !== f.id && I.map[o.id] && e && I.map[o.id][0] === e[0]).map(o => o.label);
  } else if (f) { r.kind = 'fn'; r.label = f.label; r.int = null; r.desc = 'Handled by the layer, not sent to the instrument'; }
  else { r.kind = 'none'; r.label = 'Unassigned'; r.int = null; r.desc = 'Not used by this layout'; }
  return r;
}

function info() {
  if (!s.cur) return {cur:null};
  const sl = BYID[s.cur];
  if (s.armed || s.grid == null) return {cur:s.cur, sl, waiting:true, p:0, next:s.next};
  const kf = (now() - s.grid) / sd(), Lh = sl.len * 16;
  let loc = (sl.kind === 'loop' || sl.kind === 'brk') ? ((kf % Lh) + Lh) % Lh : kf - s.oneStart;
  loc = Math.max(0, Math.min(Lh - .001, loc));
  return {cur:s.cur, sl, p:loc / Lh, bar:Math.floor(loc / 16) + 1, bars:sl.len, beat:Math.floor(loc % 16 / 4) + 1, step:kf, next:s.next};
}

// ---------- patterns ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = str => [...str].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
function drumPat(sl, bank, beat) {
  const ev = [], I = sl.int, r = rng(hash(sl.id + bank + beat)), add = (st, v, g = 1) => ev.push({s:st, v, g});
  for (let b = 0; b < sl.len; b++) {
    const o = b * 16;
    if (sl.kind === 'intro') { for (let i = 0; i < 16; i += 4) add(o + i, 'hat', .5); if (sl.n === 2) { add(o,'kick'); add(o + 8,'kick'); } add(o + 12,'snare',.6); add(o + 14,'snare',.4); continue; }
    if (sl.kind === 'fill') {
      add(o,'kick'); for (let i = 0; i < 8; i += 2) add(o + i, 'hat', .5);
      for (let i = 8; i < 16; i += (I > .8 ? 1 : 2)) add(o + i, sl.n === 2 && i < 12 ? 'tom' : 'snare', .45 + .55 * (i - 8) / 8);
      continue;
    }
    if (sl.kind === 'brk') { add(o,'kick'); if (sl.n > 1) add(o + 8,'kick',.8); if (sl.n > 2) for (let i = 2; i < 16; i += 4) add(o + i,'hat',.4); continue; }
    const hs = I < .35 ? 4 : I < .7 ? 2 : 1;
    for (let i = 0; i < 16; i += hs) add(o + i, I > .85 && i === 14 ? 'ohat' : 'hat', i % 4 === 0 ? .8 : .45 + r() * .2);
    if (beat) { [0, 7, 10].forEach(i => add(o + i, 'kick')); if (I > .5) add(o + 13, 'kick', .7); }
    else { [0, 8].forEach(i => add(o + i, 'kick')); if (I > .45) add(o + [10,7,11][bank], 'kick', .8); if (I > .7) add(o + [6,3,14][bank], 'kick', .7); }
    [4, 12].forEach(i => add(o + i, sl.sec === 'Special' || beat ? 'clap' : 'snare'));
    if (b === sl.len - 1 && I > .6) add(o + 15, 'snare', .5);
    if (sl.sec === 'Chorus' && !b) add(o, 'crash', .5);
  }
  return ev;
}
function melPat(sl, voice, bank) {
  const ev = [], I = sl.int, add = (st, d, role, g = 1, idx = 0) => ev.push({s:st, d, role, g, idx});
  for (let b = 0; b < sl.len; b++) {
    const o = b * 16;
    if (sl.kind === 'intro') { add(o, 6, voice === 'bass' ? 'root' : 'chord', .6); add(o + 8, 8, voice === 'bass' ? 'fifth' : 'chord', .7); continue; }
    if (sl.kind === 'fill') { const st = I > .8 ? 1 : 2; for (let i = 0; i < 16; i += st) add(o + i, st, 'arp', .5 + .5 * i / 16, i / st); continue; }
    if (sl.kind === 'brk') { if (!b) add(o, 32, voice === 'bass' ? 'root' : 'chord', .45); continue; }
    let R = I < .35 ? [0,8] : I < .6 ? [0,4,8,12] : I < .85 ? [0,3,6,8,11,14] : [0,2,3,6,8,10,11,14];
    if (bank === 1) R = R.map(x => x === 8 ? 7 : x);
    if (bank === 2 && R.length > 2) R = [...R, 15].filter((x, i, a) => a.indexOf(x) === i);
    R.forEach((x, i) => {
      const d = (R[i + 1] ?? 16) - x;
      if (voice === 'bass') add(o + x, Math.min(d, 3), x === 11 ? 'oct' : (I > .6 && (x === 6 || x === 14)) ? 'fifth' : 'root', x % 4 ? .7 : 1);
      else add(o + x, d, 'chord', x % 4 ? .65 : .9, i);
    });
    if (voice === 'keys' || voice === 'strings') { add(o, 8, 'root', .7); if (I > .4) add(o + 8, 8, 'root', .6); }
  }
  return ev;
}
const PC = {};
function pattern(sl) {
  const I = inst(), key = s.inst + sl.id + s.bank;
  if (!PC[key]) {
    const ev = I.pitched ? melPat(sl, I.voice, s.bank) : drumPat(sl, s.bank, I.voice === 'beat');
    const ord = {}; ev.sort((a, b) => a.s - b.s).forEach(e => { e.ord = ord[e.role] = (ord[e.role] ?? -1) + 1; });
    const by = {}; ev.forEach(e => (by[e.s] = by[e.s] || []).push(e)); PC[key] = by;
  }
  return PC[key];
}
// A playable six-string shape for a chord: one note (or null, muted) per string, low E to high E.
const GTR_OPEN = [40, 45, 50, 55, 59, 64], SHAPES = {};
function gtrShape(c) {
  if (SHAPES[c.name]) return SHAPES[c.name];
  let best = null;
  for (let a = 0; a <= 9; a++) {
    const lo = a === 0 ? 0 : a, hi = a === 0 ? 3 : a + 3;
    const fret = (o, ok) => { for (let f = lo; f <= hi; f++) if (ok(pcOf(o + f))) return f; return null; };
    // The root goes on the lowest string played; every string above it takes the nearest chord tone.
    for (let rs = 0; rs <= 2; rs++) {
      const rf = fret(GTR_OPEN[rs], p => p === c.root); if (rf == null) continue;
      const notes = GTR_OPEN.map((o, i) => { if (i < rs) return null; const f = i === rs ? rf : fret(o, p => c.pcs.includes(p)); return f == null ? null : o + f; });
      const have = new Set(notes.filter(n => n != null).map(pcOf)), miss = c.pcs.filter(p => !have.has(p)).length;
      const sc = miss * 10 + (6 - notes.filter(n => n != null).length) * .5 + a;
      if (!best || sc < best.sc) best = {sc, notes};
    }
  }
  return SHAPES[c.name] = best ? best.notes : GTR_OPEN.map((o, i) => o + ((c.root - pcOf(o) + 12) % 12));
}
function voiceNotes(e, voice, c) {
  const root = c.root, pcs = c.pcs;
  if (voice === 'bass') {
    const r = 36 + root;
    if (e.role === 'fifth') return [r + 7];
    if (e.role === 'oct') return [r + 12];
    if (e.role === 'arp') return [36 + pcs[e.idx % pcs.length] + (e.idx % 8 >= 4 ? 12 : 0)];
    return [r];
  }
  if (voice === 'gtr') {
    // Real strumming: down strums hit the whole shape, up strums the top three strings.
    // Funk Mutes stays on the top strings; Arena Drive digs into the bottom three (power chord).
    const v = gtrShape(c).filter(n => n != null);
    if (e.role === 'arp') return [v[e.idx % v.length]];
    if (s.bank === 1) return v.slice(-3);
    if (s.bank === 2 && !(e.idx % 2)) return v.slice(0, 3);
    return e.idx % 2 ? v.slice(-3) : v;
  }
  const rh = stackFrom(60 + root > 67 ? 48 + root : 60 + root, pcs);
  if (e.role === 'root') return [48 + root - (root > 7 ? 12 : 0)];
  if (e.role === 'arp') return [rh[e.idx % rh.length] + (e.idx >= rh.length * 2 ? 12 : 0)];
  return rh;
}
// What step k of a phrase plays, with articulations and sample triggers (fret noise, pedal). No side effects.
const isLoop = sl => sl.kind === 'loop' || sl.kind === 'brk';
function prevEvent(sl, loc, role) {
  const P = pattern(sl);
  for (let j = loc - 1; j >= 0; j--) if (P[j]) { const e = P[j].find(x => x.role !== 'arp' && (!role || x.role === role)); if (e) return [j, e]; }
  return null;
}
function compose(sl, k, loc) {
  const I = inst(), out = [], evs = pattern(sl)[loc] || [];
  for (const e of evs) {
    if (!I.pitched) {
      if (s.modX < .25 && (e.v === 'snare' || e.v === 'clap')) continue;
      if (s.modX > .75 && e.v === 'kick') continue;
      if (s.modY > .6 && e.v === 'hat' && loc % 4) continue;
      const g = e.g * (1 - .6 * s.modY), art = [];
      if (e.g < .6 && /snare|tom/.test(e.v)) art.push('ghost');
      if (e.g >= 1 && /snare|clap|crash/.test(e.v)) art.push('accent');
      if (sl.kind === 'fill' && e.v === 'snare' && sl.int > .8 && loc % 16 >= 8) art.push('roll');
      out.push({k, drum:e.v, g, d:1, art}); continue;
    }
    const c = chordAt(k); if (!c) continue;
    if (I.fy === 'thin' && s.modY > .25 && loc % 4 && e.role !== 'root') continue;
    if (I.fy === 'thin' && s.modY > .7 && loc % 8) continue;
    let g = e.g * (.55 + .9 * s.modX) * (I.fy === 'soft' ? 1 - .7 * s.modY : 1);
    let d = e.d * (I.fy === 'damp' ? 1 - .8 * s.modY : 1);
    const notes = voiceNotes(e, I.voice, c), art = [];
    if (I.voice === 'gtr') {
      art.push(e.role === 'arp' ? 'pick' : e.idx % 2 ? 'up' : 'down');
      if (s.modY > .5) art.push('mute');
    } else if (I.voice === 'bass') {
      if (e.role === 'root' && loc % 4 && e.g < .75) { art.push('ghost'); d = .35; g *= .45; }
      else art.push(e.role === 'oct' ? 'pop' : 'thumb');
      const pv = prevEvent(sl, loc);
      if (pv && !art.includes('ghost')) { const pc = chordAt(k - (loc - pv[0])); if (pc) { const pn = voiceNotes(pv[1], I.voice, pc)[0]; if (Math.abs(pn - notes[0]) >= 7) art.push('slide'); } }
    } else if (I.voice === 'keys') {
      if (e.role === 'root') art.push('lh'); else if (e.g >= .9) art.push('accent');
    } else if (I.voice === 'strings') {
      if (e.role === 'arp' || d <= 2) art.push('spicc');
      else if (d >= 8) art.push('legato');
      art.push(e.ord % 2 ? 'upbow' : 'downbow');
    }
    out.push({k, notes, d, g, chord:c.name, role:e.role, idx:e.idx, art});
  }
  if (I.pitched && chordAt(k)) {
    const nc = chordAt(k + 1), cc = chordAt(k);
    if ((I.voice === 'gtr' || I.voice === 'bass') && loc % 16 === 15 && (nc && nc.name !== cc.name || sl.int > .5 && isLoop(sl))) out.push({k, fx:'fret', g:.5 + .4 * sl.int});
    if (I.voice === 'keys' && loc % 16 === 0) out.push({k, fx:'pedal', g:.6});
    if (I.voice === 'keys' && loc % 16 === 15) out.push({k, fx:'pedalup', g:.4});
  }
  return out;
}
function playStep(sl, k) {
  const I = inst(), Lh = sl.len * 16;
  const loc = isLoop(sl) ? k % Lh : k - s.oneStart;
  const t = s.grid + k * sd();
  for (const e of compose(sl, k, loc)) {
    e.t = t; e.sl = sl.id; e.voice = I.voice;
    if (e.fx) { if (s.sound) A.fx(t + (e.fx === 'fret' ? sd() * .5 : 0), e.fx, e.g); }
    else if (e.drum) { if (s.sound) A.drum(t, e.drum, e.g); }
    else e.notes.forEach((n, i) => { const dt = I.voice === 'gtr' && e.role === 'chord' ? (e.idx % 2 ? e.notes.length - 1 - i : i) * .012 : 0; if (s.sound) A.tone(t + dt, n, e.d * sd(), I.voice, e.g); });
    emit('part', e);
  }
  emit('step', {k, t, sl:sl.id, chord:(chordAt(k) || {}).name || null});
}
// What the engine will play from step k0 to k1 if nothing else is pressed.
// What the current phrase would compose from its start, for showing a part while stopped.
function preview(k0, k1) {
  const out = {evs:[], steps:[]}, id = s.loop || 'v1', sl = BYID[id];
  for (let k = k0; k < k1; k++) {
    for (const e of compose(sl, k, k % (sl.len * 16))) { e.sl = id; out.evs.push(e); }
    out.steps.push({k, sl:id, chord:(chordAt(k) || {}).name || null});
  }
  return out;
}
function plan(k0, k1) {
  const out = {evs:[], steps:[]};
  if (s.cur == null || s.grid == null) return out;
  let cur = s.cur, next = s.next, one = s.oneStart;
  for (let k = Math.max(k0, s.sched + 1); k < k1; k++) {
    let sl = BYID[cur];
    if (!isLoop(sl) && k - one >= sl.len * 16) { if (!next || next === 'stop') break; cur = next; next = null; one = k; sl = BYID[cur]; }
    const loc = isLoop(sl) ? k % (sl.len * 16) : k - one;
    for (const e of compose(sl, k, loc)) { e.sl = cur; out.evs.push(e); }
    out.steps.push({k, sl:cur, chord:(chordAt(k) || {}).name || null});
  }
  return out;
}
function tick() {
  if (s.cur == null || s.grid == null) return;
  const step = sd(), horizon = now() + .12;
  let k = Math.max(s.sched + 1, Math.floor((now() - s.grid) / step));
  while (s.grid != null && s.cur && s.grid + k * step < horizon) {
    let sl = BYID[s.cur];
    if (sl.kind !== 'loop' && sl.kind !== 'brk' && k - s.oneStart >= sl.len * 16) {
      const nx = s.next;
      if (!nx || nx === 'stop') { stop(); emit('change'); break; }
      s.cur = nx; s.next = null; s.oneStart = k; sl = BYID[nx]; emit('change');
    }
    playStep(sl, k); s.sched = k; k++;
  }
}
setInterval(tick, 25);
s.chord = interpret([...s.ckeys]);

// ---------- sound ----------
const A = {
  ctx:null, out:null, noise:null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; const c = this.ctx = new C();
      const comp = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = .45;
      this.out.connect(comp); comp.connect(c.destination);
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    } catch (e) { this.ctx = null; }
  },
  at(t) { return this.ctx.currentTime + Math.max(0, t - now()); },
  drum(t, v, g) {
    if (!this.ctx) return; const c = this.ctx, T = this.at(t);
    if (v === 'kick' || v === 'tom') {
      const o = c.createOscillator(), gn = c.createGain();
      o.frequency.setValueAtTime(v === 'kick' ? 140 : 210, T); o.frequency.exponentialRampToValueAtTime(v === 'kick' ? 42 : 105, T + .12);
      gn.gain.setValueAtTime(g, T); gn.gain.exponentialRampToValueAtTime(.001, T + (v === 'kick' ? .35 : .25));
      o.connect(gn).connect(this.out); o.start(T); o.stop(T + .4); return;
    }
    const P = {snare:['bandpass',1800,.18,.7], hat:['highpass',7000,.05,.3], ohat:['highpass',6500,.3,.3], clap:['bandpass',1100,.16,.8], crash:['highpass',4500,1.1,.35], perc:['bandpass',3200,.09,.7]}[v];
    if (!P) return;
    const src = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain();
    src.buffer = this.noise; fl.type = P[0]; fl.frequency.value = P[1];
    gn.gain.setValueAtTime(g * P[3], T); gn.gain.exponentialRampToValueAtTime(.001, T + P[2]);
    src.connect(fl).connect(gn).connect(this.out); src.start(T, Math.random() * .5); src.stop(T + P[2] + .05);
    if (v === 'snare') { const o = c.createOscillator(), g2 = c.createGain(); o.type = 'triangle'; o.frequency.value = 190; g2.gain.setValueAtTime(g * .5, T); g2.gain.exponentialRampToValueAtTime(.001, T + .1); o.connect(g2).connect(this.out); o.start(T); o.stop(T + .12); }
  },
  fx(t, kind, g) {
    if (!this.ctx || kind === 'pedalup') return; const c = this.ctx, T = this.at(t);
    const src = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain(), L = kind === 'fret' ? .14 : .1;
    src.buffer = this.noise; fl.type = 'bandpass'; fl.Q.value = kind === 'fret' ? 6 : 1;
    if (kind === 'fret') { fl.frequency.setValueAtTime(1800, T); fl.frequency.exponentialRampToValueAtTime(5200, T + L); } else fl.frequency.value = 220;
    gn.gain.setValueAtTime(.0001, T); gn.gain.exponentialRampToValueAtTime(g * (kind === 'fret' ? .35 : .3), T + .02); gn.gain.exponentialRampToValueAtTime(.001, T + L);
    src.connect(fl).connect(gn).connect(this.out); src.start(T, Math.random() * .5); src.stop(T + L + .05);
  },
  tone(t, m, dur, voice, g) {
    if (!this.ctx) return; const c = this.ctx, T = this.at(t), f = 440 * 2 ** ((m - 69) / 12);
    const o = c.createOscillator(), fl = c.createBiquadFilter(), gn = c.createGain();
    const P = {bass:['sawtooth',600,Math.min(dur,.5),.5,.006], gtr:['sawtooth',2400,Math.min(dur + .2,.7),.16,.006], keys:['triangle',3000,Math.min(dur + .4,1.2),.22,.006], strings:['sawtooth',1600,dur + .35,.09,.08]}[voice];
    o.type = P[0]; o.frequency.value = f; fl.type = 'lowpass';
    fl.frequency.setValueAtTime(P[1], T); fl.frequency.exponentialRampToValueAtTime(Math.max(200, P[1] / 4), T + P[2]);
    gn.gain.setValueAtTime(.0001, T); gn.gain.exponentialRampToValueAtTime(g * P[3], T + P[4]); gn.gain.exponentialRampToValueAtTime(.001, T + P[2]);
    o.connect(fl).connect(gn).connect(this.out); o.start(T); o.stop(T + P[2] + .05);
  }
};

// Fill a pattern-bank dropdown with the current instrument's bank names.
function bankSel(el) {
  const b = inst().banks, sig = b.join('|');
  if (el.dataset.sig !== sig) { el.innerHTML = b.map((n, i) => `<option value="${i}">${n}</option>`).join(''); el.dataset.sig = sig; }
  el.value = s.bank;
}

// Key lock dropdown: "Off" or a key.
function keySel(el) {
  if (!el.dataset.sig) { el.innerHTML = '<option value="off">Off</option>' + ['maj','min'].map(mo => NN.map((n, i) => `<option value="${i}-${mo}">${n} ${mo === 'maj' ? 'major' : 'minor'}</option>`).join('')).join(''); el.dataset.sig = '1'; }
  el.value = s.keyLock ? s.tonic + '-' + s.mode : 'off';
}
function setKey(val) {
  if (val === 'off') return set('keyLock', false);
  const [t, m] = val.split('-'); s.tonic = +t; s.mode = m; set('keyLock', true);
}

// ---------- mini input dots (shared by Instrumentalist and Composer) ----------
// The literal keys: rhythm zone with the two wheel columns, and the chord zone. mark(k) may add a ring.
const WI7 = {0:0, 2:1, 4:2, 5:3, 7:4, 9:5, 11:6};
const r1 = n => Math.round(n * 10) / 10;
const escH = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dotPos(ext, base) { const r = ext - base, pc = pcOf(ext), o = Math.floor(r / 12), blk = isBlack(ext); return {blk, x:blk ? o * 7 + WI7[pc - 1] + 1 : o * 7 + WI7[pc] + .5}; }
function dotsSVG(keys, base, wheels, mark) {
  const S = 20, X0 = 0, yW = 34, yB = 16;
  let out = '';
  if (wheels) {
    const col = (x, tip, val, center) => {
      let o = `<g><title>${tip}</title>`;
      for (let i = 0; i < 5; i++) { const y = 37 - i * 6, lit = center ? i === Math.round(val * 4) : i < Math.round(val * 5); o += `<circle cx="${x}" cy="${y}" r="2" fill="${lit ? '#666' : '#fff'}" stroke="#999" stroke-width=".8"/>`; }
      return o + '</g>';
    };
    out += col(6, 'Pitch wheel', s.modX, true) + col(14, 'Mod wheel', s.modY, false);
  }
  for (const k of keys) {
    const ext = typeof k === 'object' ? k.ext : k, p = dotPos(ext, base), cx = X0 + (p.x + (wheels ? 2.4 : 0)) * S, cy = p.blk ? yB : yW;
    if (wheels && typeof k !== 'object') { out += `<circle cx="${r1(cx)}" cy="${cy}" r="5" fill="#fff" stroke="#bbb" stroke-width="1"/>`; continue; }
    const held = s.down.has(ext), lat = inst().pitched && s.ckeys.has(ext) && !held, on = typeof k === 'object' && k.id === 'latch' && s.latch;
    const tip = typeof k === 'object' ? ' · ' + escH(k.label) : !inst().pitched && DRUM_KEYS[ext] ? ' · ' + DRUM_NAMES[DRUM_KEYS[ext]] : '';
    out += `<g data-x="${ext}"><title>${nm(ext)}${tip}</title><circle cx="${r1(cx)}" cy="${cy}" r="9" fill="transparent"/>` +
      `<circle cx="${r1(cx)}" cy="${cy}" r="5" fill="${held ? '#111' : lat ? '#888' : on ? '#555' : '#fff'}" stroke="#111" stroke-width="1"/>` +
      (typeof k === 'object' && k.id === 'latch' ? lock(cx, cy, 4.2, held || on ? '#fff' : '#111') : '') +
      (mark && typeof k === 'object' ? mark(k, cx, cy) : '') + '</g>';
  }
  return {out, w:X0 + (wheels ? 16.4 : 14) * S};
}
// Lock glyph for the latch control, centred on (cx, cy); sz is the body width.
function lock(cx, cy, sz, c) {
  const q = n => r1(n), w = sz, h = sz * .72, by = cy - h / 2 + sz * .28, a = sz * .3;
  return `<g pointer-events="none"><path d="M${q(cx - a)} ${q(by)}V${q(by - a * .5)}A${q(a)} ${q(a)} 0 0 1 ${q(cx + a)} ${q(by - a * .5)}V${q(by)}" fill="none" stroke="${c}" stroke-width="${q(sz * .15)}"/>` +
    `<rect x="${q(cx - w / 2)}" y="${q(by)}" width="${q(w)}" height="${q(h)}" rx="${q(sz * .12)}" fill="${c}"/></g>`;
}
function renderDots(L, R, mark) {
  const lk = []; for (let m = 34; m < H_LO; m++) lk.push(BYEXT[m] || m);
  const hk = []; for (let m = H_LO; m <= H_HI; m++) if (inst().pitched || DRUM_KEYS[m]) hk.push(m);
  [[L, dotsSVG(lk, 36, true, mark)], [R, dotsSVG(hk, H_LO, false)]].forEach(([el, d]) => {
    el.setAttribute('viewBox', `0 0 ${r1(d.w)} 44`); el.style.width = r1(d.w * 1.3) + 'px'; el.innerHTML = d.out;
  });
}

// ---------- computer keyboard + MIDI ----------
const KEYS = {KeyZ:60,KeyS:61,KeyX:62,KeyD:63,KeyC:64,KeyV:65,KeyG:66,KeyB:67,KeyH:68,KeyN:69,KeyJ:70,KeyM:71,Comma:72,KeyL:73,Period:74,Semicolon:75,Slash:76,
 Digit1:'v1',Digit2:'v2',Digit3:'v3',Digit4:'v4',Digit5:'v5',Digit6:'c1',Digit7:'c2',Digit8:'c3',Digit9:'c4',Digit0:'c5',
 KeyQ:'i1',KeyW:'i2',KeyE:'f1',KeyR:'f2',KeyT:'f3',KeyY:'b1',KeyU:'b2',KeyI:'b3',KeyO:'s1',KeyP:'s2',BracketLeft:'s3',
 Space:'stop',Backquote:'latch'};
const extFor = code => { const v = KEYS[code]; return v == null ? null : typeof v === 'number' ? v : BYID[v].ext; };
const typing = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox' && e.target.type !== 'radio';
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
  const x = extFor(e.code); if (x == null) return;
  e.preventDefault(); press(x, 'keys');
});
addEventListener('keyup', e => { const x = extFor(e.code); if (x != null) release(x); });
addEventListener('blur', releaseAll);
try {
  navigator.requestMIDIAccess && navigator.requestMIDIAccess().then(acc => {
    const hook = () => { const names = []; acc.inputs.forEach(i => { names.push(i.name); i.onmidimessage = m => {
      const [st, n, v] = m.data, t = st & 0xf0;
      if (t === 0x90 && v > 0) press(n, 'midi'); else if (t === 0x80 || (t === 0x90 && v === 0)) release(n);
      else if (t === 0xB0 && n === 1) set('modY', v / 127);
      else if (t === 0xE0) set('modX', ((v << 7) | n) / 16383);
    }; }); s.midi = names.join(', '); emit('change'); };
    hook(); acc.onstatechange = hook;
  }).catch(() => {});
} catch (e) {}

return {NN, nm, num, isBlack, pcOf, SLOTS, FN, BYID, BYEXT, INST, H_LO, H_HI, s, on, press, release, releaseAll, set, route, info, chordAt, KEYS, pattern, stepDur:sd, now, inst, plan, preview, lock, gtrShape, GTR_OPEN, bankSel, keySel, setKey, renderDots, DRUM_KEYS, DRUM_NAMES};
})();
