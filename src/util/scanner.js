// Kamera-Scanner für Strichcodes. Das Bild bleibt auf dem Gerät; zurück kommt nur die Zahl.
// Das iPhone bringt keine Erkennung für Webseiten mit, deshalb liegt sie in vendor/zxing/ und wird erst beim ersten Öffnen geladen.

import { t } from '../i18n/de.js';
import { codeAusTreffern } from '../rules/offsuche.js';

const datei = (name) => new URL('../../vendor/zxing/' + name, import.meta.url).href;
let bibliothek = null;

function lade() {
  bibliothek ??= new Promise((ok, fehler) => {
    const s = document.createElement('script');
    s.src = datei('reader.js');
    s.onload = () => {
      // Ohne diese Zeile lüde die Bibliothek ihre zweite Datei von einem fremden Server
      globalThis.ZXingWASM.prepareZXingModule({ overrides: { locateFile: (pfad, vor) => (pfad.endsWith('.wasm') ? datei('zxing_reader.wasm') : vor + pfad) } });
      ok(globalThis.ZXingWASM);
    };
    s.onerror = () => { bibliothek = null; s.remove(); fehler(new Error('scanner')); };
    document.head.appendChild(s);
  });
  return bibliothek;
}

/** Öffnet die Kamera, bis ein Strichcode erkannt oder abgebrochen wird. @returns {Promise<string|null>} */
export function scanne() {
  if (document.querySelector('.scanner')) return Promise.resolve(null);
  return new Promise((fertig) => {
    const vorher = document.activeElement;
    const el = document.createElement('div');
    el.className = 'sheet frage scanner';
    el.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${t('scan.titel')}">
      <h2 style="margin-top:0">${t('scan.titel')}</h2><video playsinline muted autoplay></video>
      <p class="mute" role="status">${t('scan.start')}</p><button type="button" class="ghost block">${t('scan.abbrechen')}</button></div>`;
    const video = el.querySelector('video'), meldung = el.querySelector('[role=status]');
    let stream = null, offen = true, uhr = null;
    const zu = (code) => {
      if (!offen) return;
      offen = false;
      clearTimeout(uhr);
      stream?.getTracks().forEach((x) => x.stop());
      document.removeEventListener('keydown', taste, true);
      document.removeEventListener('visibilitychange', weg);
      el.remove();
      vorher?.focus?.();
      fertig(code);
    };
    const taste = (e) => { if (e.key === 'Escape') { e.stopPropagation(); zu(null); } };
    const weg = () => { if (document.hidden) zu(null); }; // Kamera nie im Hintergrund laufen lassen
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('button')) zu(null); });
    document.addEventListener('keydown', taste, true);
    document.addEventListener('visibilitychange', weg);
    document.body.appendChild(el);
    el.querySelector('button').focus();

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
      } catch {
        meldung.textContent = t('scan.keine_kamera');
        return;
      }
      if (!offen) { stream.getTracks().forEach((x) => x.stop()); return; }
      video.srcObject = stream;
      video.play().catch(() => {});
      let zx;
      try { zx = await lade(); } catch { meldung.textContent = t('scan.nicht_geladen'); return; }
      meldung.textContent = t('scan.suche');
      const leinwand = document.createElement('canvas'), stift = leinwand.getContext('2d', { willReadFrequently: true });
      const schau = async () => {
        if (!offen) return;
        if (video.videoWidth) {
          leinwand.width = video.videoWidth;
          leinwand.height = video.videoHeight;
          stift.drawImage(video, 0, 0);
          try {
            const treffer = await zx.readBarcodes(stift.getImageData(0, 0, leinwand.width, leinwand.height), { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, maxNumberOfSymbols: 1 });
            const code = codeAusTreffern(treffer);
            if (code) { zu(code); return; }
          } catch { meldung.textContent = t('scan.nicht_geladen'); return; }
        }
        uhr = setTimeout(schau, 200);
      };
      schau();
    })();
  });
}
