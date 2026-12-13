// Klänge für Pause und geführte Momente: der Herzschlag wird erzeugt, Windspiel und Amsel sind Aufnahmen (audio/HERKUNFT.md).
// Ohne Web Audio (Tests, alte Browser) passiert nichts.

export const KLAENGE = ['still', 'puls', 'windspiel', 'amsel'];
const DATEI = { windspiel: 'audio/windspiel.mp3', amsel: 'audio/amsel.mp3' };
const RUHEPULS = 33, ABSTAND = 60 / RUHEPULS, GRUNDRAUSCHEN = 0.028;
const geladen = {};
let ctx = null, laeuft = null;

// Am iPhone schweigt Web Audio bei „stumm“. Als „playback“ klingt es wie ein Video (ab iOS 17, D-217). Nur solange
// ein Klang läuft: sonst würde die App Musik aus anderen Apps unterbrechen, auch wenn sie selbst still ist.
const sitzung = (art) => { if (globalThis.navigator?.audioSession) navigator.audioSession.type = art; };

/** Muss aus einem Antippen heraus laufen, sonst bleibt das Gerät still. */
export function wecken() {
  const A = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!A) return null;
  ctx = ctx || new A();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Aufnahme in einem Stück laden und in Schleife spielen: so geht sie auch offline aus dem Zwischenspeicher
function aufnahme(art, ziel) {
  let quelle = null, aus = false;
  (geladen[art] ||= fetch(DATEI[art]).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b))).then((puffer) => {
    if (aus) return;
    quelle = ctx.createBufferSource();
    quelle.buffer = puffer;
    quelle.loop = true;
    quelle.connect(ziel);
    quelle.start();
  }).catch(() => { delete geladen[art]; });
  return () => { aus = true; quelle?.stop(); };
}

// Herzschlag wie im Mutterleib: zwei sehr tiefe, dumpfe Schläge in Ruhe, dazu fernes Rauschen. Ohne Kopfhörer kaum zu hören.
function puls(ziel) {
  const tief = ctx.createBiquadFilter();
  tief.type = 'lowpass';
  tief.frequency.value = 140;
  tief.connect(ziel);
  const puffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = puffer.getChannelData(0);
  for (let i = 0, l = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
  const quelle = ctx.createBufferSource(), fluss = ctx.createGain(), dumpf = ctx.createBiquadFilter();
  quelle.buffer = puffer;
  quelle.loop = true;
  dumpf.type = 'lowpass';
  dumpf.frequency.value = 170;
  fluss.gain.value = GRUNDRAUSCHEN;
  quelle.connect(dumpf).connect(fluss).connect(ziel);
  quelle.start();
  const schlag = (t, hz, stark) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(hz * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.09);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(stark, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    o.connect(g).connect(tief);
    o.start(t);
    o.stop(t + 0.36);
    fluss.gain.setValueAtTime(GRUNDRAUSCHEN, t);
    fluss.gain.linearRampToValueAtTime(GRUNDRAUSCHEN + 0.024 * stark, t + 0.18);
    fluss.gain.linearRampToValueAtTime(GRUNDRAUSCHEN, t + 0.6);
  };
  let naechster = ctx.currentTime + 0.1;
  const plane = () => {
    while (naechster < ctx.currentTime + 2.2) {
      schlag(naechster, 46, 0.9);
      schlag(naechster + 0.36, 38, 0.55);
      naechster += ABSTAND;
    }
  };
  plane();
  const takt = setInterval(plane, 250);
  return () => { clearInterval(takt); quelle.stop(); };
}

/** Spielt den gewählten Klang; läuft er schon, bleibt er ungestört. */
export function spiele(art) {
  if (laeuft?.art === art) return;
  stille();
  if (art === 'still' || !KLAENGE.includes(art)) return;
  sitzung('playback');
  if (!wecken()) return;
  const ziel = ctx.createGain();
  ziel.gain.value = art === 'puls' ? 0.8 : 0.2;
  ziel.connect(ctx.destination);
  const aus = art === 'puls' ? puls(ziel) : aufnahme(art, ziel);
  laeuft = { art, aus: () => { aus(); ziel.disconnect(); } };
}

export function stille() {
  if (!laeuft) return;
  laeuft.aus();
  laeuft = null;
  sitzung('auto');
}
