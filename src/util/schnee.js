// Schnee der Weihnachtsfassung (24. bis 26. Dezember, D-239). Sparsam gebaut:
// 30 Bilder pro Sekunde, vorgezeichnete Kristalle, höchstens 90 Flocken, 60 Sekunden Schneefall bei jedem Wechsel der Ansicht. Die Schneehöhe wandert mit: eine neue Ansicht beginnt mit etwa so viel Schnee, wie in der letzten lag.
// Danach liegt die Schneedecke still auf den Karten und nichts rechnet mehr. Bei „Bewegung reduzieren“ gibt es nur die Decke.
// Nichts wird gespeichert. Der Schnee liegt über der Seite, fängt aber keine Klicks ab.

const SPALTE = 4, MAXH = 7, FPS = 30, LAUFZEIT = 60, MAXFLOCKEN = 90, GROESSEN = [3.4, 4.4, 5.4, 6.4], RAND = 18;

/** Neue Höhen-Spalten für eine Karte dieser Breite. */
export const neueHoehen = (breite) => new Float32Array(Math.max(1, Math.floor((breite - 2 * RAND) / SPALTE)));

/** Schnee in Spalte i ablegen, die Nachbarn bekommen die Hälfte; höchstens MAXH. */
export function lege(h, i, mehr) {
  if (i < 0 || i >= h.length) return;
  for (const j of [-1, 0, 1]) if (h[i + j] !== undefined) h[i + j] = Math.min(MAXH, h[i + j] + (j === 0 ? mehr : mehr * 0.5));
}

/** Durchschnittliche Schneehöhe über alle Karten und Spalten einer Ansicht. */
export function mitteHoehe(karten) {
  let summe = 0, n = 0;
  for (const h of karten || []) if (h) for (const v of h) { summe += v; n++; }
  return n ? summe / n : 0;
}

/** Schneeschichten für neue Karten, ungefähr so hoch wie der Durchschnitt der letzten Ansicht, leicht wellig. */
export function deckeAus(breiten, mittel, zufall = Math.random) {
  return breiten.map((b) => {
    const h = neueHoehen(b); let v = 0.7 + zufall() * 0.6;
    for (let i = 0; i < h.length; i++) { v = Math.min(1.3, Math.max(0.3, v + (zufall() - 0.5) * 0.25)); h[i] = Math.min(MAXH, mittel * v); }
    return h;
  });
}

let cv = null, aktiv = false, ansicht = '', flocken = [], glint = [], haufen = {}, decke = 0;
let schmutz = new Set(), windT = 0, lauf = 0, geweht = true, laeuft = false, t0 = 0, acc = 0, sp = null, dpr = 1, neuZ = 0, gebunden = false;
const ruhig = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const dunkel = () => document.documentElement.dataset.mode === 'dark';

function gross() { dpr = devicePixelRatio || 1; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; sp = null; }

// Kristalle einmal mit Schein zeichnen, danach nur noch verschieben und drehen
function sprites() {
  const d = dunkel(); if (sp && sp.dunkel === d) return sp.liste;
  const liste = GROESSEN.map((L) => {
    const w = Math.ceil((L + 7) * 2 * dpr), c0 = document.createElement('canvas'); c0.width = c0.height = w; const c = c0.getContext('2d');
    c.translate(w / 2, w / 2); c.scale(dpr, dpr); c.beginPath();
    for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.moveTo(0, 0); c.lineTo(L, 0); c.moveTo(L * 0.58, 0); c.lineTo(L * 0.8, L * 0.26); c.moveTo(L * 0.58, 0); c.lineTo(L * 0.8, -L * 0.26); }
    c.lineCap = 'round'; c.shadowColor = d ? 'rgba(255,255,255,.9)' : 'rgba(70,70,70,.6)'; c.shadowBlur = d ? 5 : 4;
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); c.beginPath(); c.arc(0, 0, L * 0.2, 0, 6.28); c.fillStyle = '#fff'; c.fill();
    return { cv: c0, w: w / dpr };
  });
  sp = { dunkel: d, liste }; return liste;
}

const karten = () => [...document.querySelectorAll('#app .card')].filter((el) => !el.closest('.sheet')).map((el, i) => ({ i, r: el.getBoundingClientRect() }))
  .filter((k) => k.r.width > 0 && k.r.bottom > 0 && k.r.top < innerHeight);
function spalten(k) {
  const h = (haufen[ansicht] ??= []);
  const n = neueHoehen(k.r.width).length;
  if (!h[k.i] || h[k.i].length !== n) { const neu = new Float32Array(n); if (h[k.i]) neu.set(h[k.i].subarray(0, Math.min(h[k.i].length, n))); h[k.i] = neu; if (ruhig()) neu.fill(3); }
  return h[k.i];
}
const spalteBei = (k, x) => Math.floor((x - k.r.left - RAND) / SPALTE);
const flocke = (x, y, o = {}) => ({ x, y, sz: Math.floor(Math.random() * GROESSEN.length), vy: 30 + Math.random() * 32, ph: Math.random() * 6.28, vx: 0, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 2.4, al: 0.55 + Math.random() * 0.45, glanz: Math.random() < 0.22, ...o });

function windstoss() { windT = 0.0001; weiter(); }
function schritt(dt, ks) {
  if (lauf > 0) {
    lauf -= dt;
    if (flocken.length < MAXFLOCKEN && Math.random() < dt * 16) flocken.push(flocke(Math.random() * innerWidth, -6));
    for (const k of ks) if (flocken.length < MAXFLOCKEN + 40 && Math.random() < dt * k.r.width / 40) flocken.push(flocke(k.r.left + RAND + Math.random() * (k.r.width - 2 * RAND), k.r.top - 10, { eig: k.i }));
    if (lauf < 6 && !geweht) { geweht = true; windstoss(); }
    if (Math.random() < dt * 3.5 && ks.length) { const k = ks[Math.floor(Math.random() * ks.length)], h = spalten(k), i = Math.floor(Math.random() * h.length); if (h[i] > 0.8) glint.push({ i: k.i, dx: i * SPALTE, hoch: h[i], s: 3 + Math.random() * 3.5, age: 0, life: 0.7 + Math.random() * 0.6 }); }
  }
  for (const g of glint) g.age += dt; glint = glint.filter((g) => g.age < g.life);
  let w = 0; const DAUER = 4;
  if (windT) { windT += dt; if (windT > DAUER) windT = 0; else w = Math.sin((windT / DAUER) * Math.PI); }
  for (const f of flocken) {
    f.rot += f.spin * dt; f.ph += dt * 1.6; f.vx += (w * 230 - f.vx) * Math.min(1, dt * 1.5);
    f.t = (f.t || 0) + dt; if (f.t > 22) { f.tot = true; continue; } // Sicherung: keine Flocke lebt ewig
    if (f.weht) f.vy += 70 * dt; // verwehter Schnee sinkt wieder
    if (lauf <= 0) { f.al -= dt * 0.35; if (f.al <= 0.02) { f.tot = true; continue; } } // nach dem Schneefall blenden die Flocken in etwa drei Sekunden aus
    const y0 = f.y; f.x += (Math.sin(f.ph) * 9 + f.vx) * dt; f.y += (f.vy + w * 14) * dt;
    if (f.weht) { if (f.x > innerWidth + 10 || f.x < -10) { f.tot = true; continue; } } else if (f.x > innerWidth + 10) f.x = -10; else if (f.x < -10) f.x = innerWidth + 10;
    for (const k of (f.eig !== undefined ? ks.filter((q) => q.i === f.eig) : ks)) {
      const r = k.r; if (f.x < r.left + RAND || f.x > r.right - RAND) continue;
      const hh = spalten(k), i = Math.min(hh.length - 1, Math.max(0, spalteBei(k, f.x)));
      if (y0 < r.top - hh[i] && f.y >= r.top - hh[i]) { if (!f.weht) { lege(hh, i, 0.7); schmutz.add(k.i); } f.tot = true; break; }
      if (f.eig === undefined && f.y > r.top && f.y < r.bottom) { f.tot = true; break; }
    }
    if (f.y > innerHeight + 8) f.tot = true;
  }
  flocken = flocken.filter((f) => !f.tot);
  if (w > 0.05) for (const k of ks) { const h = spalten(k); for (let i = 0; i < h.length; i++) { if (h[i] > 0.2 && Math.random() < dt * w * 9 * (i % 7 === 3 ? 0.15 : 1)) { const ab = Math.min(h[i], 0.9 + Math.random()); h[i] -= ab; schmutz.add(k.i); if (flocken.length < MAXFLOCKEN + 80) flocken.push(flocke(k.r.left + RAND + i * SPALTE, k.r.top - h[i] - 1, { vy: -10 + Math.random() * 18, vx: 120 + Math.random() * 160, weht: true, glanz: false })); } } }
}

// Funkeln: vierzackiger Stern, weiß mit feinem goldenem Rand
function glanz(c, x, y, s, a) {
  c.save(); c.globalAlpha = Math.max(0, Math.min(1, a)); c.translate(x, y); c.beginPath();
  c.moveTo(0, -s); c.quadraticCurveTo(s * 0.16, -s * 0.16, s, 0); c.quadraticCurveTo(s * 0.16, s * 0.16, 0, s); c.quadraticCurveTo(-s * 0.16, s * 0.16, -s, 0); c.quadraticCurveTo(-s * 0.16, -s * 0.16, 0, -s); c.closePath();
  c.fillStyle = '#fff'; c.strokeStyle = 'rgba(214,150,20,.85)'; c.lineWidth = 0.9; c.fill(); c.stroke(); c.restore();
}
function zeichne(ks) {
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  const s = sprites();
  for (const f of flocken) {
    const q = s[f.sz]; c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.globalAlpha = f.al; c.drawImage(q.cv, -q.w / 2, -q.w / 2, q.w, q.w); c.restore();
    if (f.glanz) glanz(c, f.x + GROESSEN[f.sz] * 0.6, f.y - GROESSEN[f.sz] * 0.6, 2.2 + 2.2 * Math.abs(Math.sin(f.ph * 2.2)), Math.abs(Math.sin(f.ph * 2.2)));
  }
  for (const g of glint) { const k = ks.find((q) => q.i === g.i); if (k) glanz(c, k.r.left + RAND + g.dx, k.r.top - g.hoch, g.s, Math.sin((g.age / g.life) * Math.PI)); }
}

// Die liegengebliebene Schneeschicht gehört zur Karte: ein kleines Feld direkt an ihrer Oberkante scrollt mit der Seite
// (kein Hinterherhinken) und wird nur neu gezeichnet, wenn sich die Schicht ändert.
const alleKarten = () => [...document.querySelectorAll('#app .card')].filter((el) => !el.closest('.sheet'));
function malDecke(el, h) {
  let c = el.querySelector(':scope > .decke');
  if (!c) { c = document.createElement('canvas'); c.className = 'decke'; c.setAttribute('aria-hidden', 'true'); el.appendChild(c); }
  const w = h.length * SPALTE, H = MAXH + 2;
  if (c._w !== w || c._d !== dpr) { c.width = w * dpr; c.height = H * dpr; c.style.width = w + 'px'; c.style.height = H + 'px'; c._w = w; c._d = dpr; }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, H);
  g.lineWidth = 1; g.strokeStyle = 'rgba(70,70,70,.32)'; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, H - 0.5);
  for (let i = 0; i < h.length; i++) g.lineTo(i * SPALTE + SPALTE / 2, H - 0.5 - h[i]);
  g.lineTo(w, H - 0.5); g.closePath(); g.fill(); g.stroke();
}
function pflegeDecken(alle = false) {
  if (!aktiv) return;
  alleKarten().forEach((el, i) => {
    const h = haufen[ansicht]?.[i]; const hatCanvas = !!el.querySelector(':scope > .decke');
    if (!h || !h.some((v) => v > 0.2)) { if (hatCanvas) el.querySelector(':scope > .decke').remove(); return; }
    if (alle || !hatCanvas || schmutz.has(i)) malDecke(el, h);
  });
  schmutz.clear();
}

// Die Schleife läuft nur, solange etwas in Bewegung ist; danach zeichnen Scrollen und neues Zeichnen die stille Decke neu
const bewegt = () => lauf > 0 || flocken.length || windT || glint.length;
function schleife(t) {
  if (!aktiv) { laeuft = false; return; }
  if (!t0) t0 = t; acc += t - t0; t0 = t;
  if (acc >= 1000 / FPS - 1) { const dt = Math.min(0.1, acc / 1000); acc = 0; const ks = karten(); schritt(dt, ks); zeichne(ks); if (schmutz.size) pflegeDecken(); }
  if (bewegt()) requestAnimationFrame(schleife); else { laeuft = false; t0 = 0; }
}
function weiter() { if (aktiv && !laeuft && !ruhig()) { laeuft = true; t0 = 0; requestAnimationFrame(schleife); } }
function neuZeichnen() {
  if (!aktiv || laeuft || neuZ) return;
  neuZ = requestAnimationFrame(() => { neuZ = 0; if (!aktiv || laeuft) return; const ks = karten(); ks.forEach(spalten); alleKarten().forEach((el, i) => { if (!(haufen[ansicht] ??= [])[i] && ruhig()) spalten({ i, r: { width: el.offsetWidth } }); }); pflegeDecken(true); zeichne(ks); });
}
function schneien() { lauf = LAUFZEIT; geweht = false; weiter(); }

/** Nach jedem Zeichnen der App aufrufen: an = Weihnachtsfassung aktiv, name = aktuelle Ansicht. */
export function schneeSteuern(an, name) {
  if (typeof document === 'undefined') return;
  cv ??= document.getElementById('schnee'); if (!cv) return;
  if (!an) { if (aktiv) { aktiv = false; cv.classList.remove('on'); flocken = []; glint = []; haufen = {}; decke = 0; laeuft = false; } return; }
  if (!gebunden) { gebunden = true; addEventListener('resize', () => { if (aktiv) { gross(); neuZeichnen(); } }); }
  const frisch = !aktiv;
  if (frisch) { aktiv = true; ansicht = ''; cv.classList.add('on'); gross(); }
  const neu = frisch || name !== ansicht;
  if (name !== ansicht) {
    if (ansicht && haufen[ansicht]) decke = mitteHoehe(haufen[ansicht]); // die Schneehöhe wandert mit
    ansicht = name; flocken = []; glint = [];
    if (!haufen[name]) haufen[name] = deckeAus(alleKarten().map((el) => el.offsetWidth), ruhig() ? 3 : decke);
  }
  pflegeDecken(true); // die Karten sind nach jedem Zeichnen neu: Schicht wieder anlegen
  if (neu) { if (ruhig()) neuZeichnen(); else schneien(); } // bei jedem Wechsel der Ansicht schneit es wieder
  else neuZeichnen();
}
