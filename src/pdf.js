// Baut den Gefährdungsbericht als PDF direkt auf einer A4-Seite (ohne Handy-Druckprogramm).
const { PDFDocument, StandardFonts, rgb, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } = require('pdf-lib');
const { ANZAHL_WARUM, ANZAHL_AKTIONEN, MAX_FOTOS } = require('./bericht');

const B = 595.28;
const H = 841.89;
const RAND = 18;
const W = B - 2 * RAND;

const GRUEN = rgb(0.18, 0.667, 0.278);
const BLAU = rgb(0.078, 0.188, 0.561);
const GELB = rgb(0.953, 0.875, 0.635);
const GELBTEXT = rgb(0.655, 0.486, 0.078);
const GRAU = rgb(0.95, 0.95, 0.95);
const WEISS = rgb(1, 1, 1);
const SCHWARZ = rgb(0.07, 0.07, 0.07);

// Die eingebaute Schrift kennt nur westeuropäische Zeichen: Rest wird ersetzt.
function sauber(text) {
  const ersatz = { '–': '-', '—': '-', '‘': "'", '’': "'", '‚': ',', '“': '"', '”': '"', '„': '"', '…': '...', '•': '-', '\t': ' ' };
  let s = '';
  for (const ch of String(text == null ? '' : text).replace(/\r/g, '')) {
    if (ch === '\n') s += ch;
    else if (ersatz[ch]) s += ersatz[ch];
    else if (ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) <= 255) s += ch;
    else if (ch.charCodeAt(0) === 8364) s += 'EUR';
    else s += '?';
  }
  return s.trim();
}

function umbrechen(text, font, size, maxW) {
  const zeilen = [];
  for (const absatz of sauber(text).split('\n')) {
    if (!absatz.trim()) {
      zeilen.push('');
      continue;
    }
    let aktuell = '';
    for (let wort of absatz.split(' ')) {
      if (!wort) continue;
      while (font.widthOfTextAtSize(wort, size) > maxW && wort.length > 1) {
        let n = wort.length - 1;
        while (n > 1 && font.widthOfTextAtSize(wort.slice(0, n), size) > maxW) n--;
        if (aktuell) {
          zeilen.push(aktuell);
          aktuell = '';
        }
        zeilen.push(wort.slice(0, n));
        wort = wort.slice(n);
      }
      const probe = aktuell ? aktuell + ' ' + wort : wort;
      if (font.widthOfTextAtSize(probe, size) <= maxW) aktuell = probe;
      else {
        if (aktuell) zeilen.push(aktuell);
        aktuell = wort;
      }
    }
    zeilen.push(aktuell);
  }
  return zeilen;
}

function einpassen(text, font, size, maxW, min) {
  let s = size;
  while (s > min && font.widthOfTextAtSize(text, s) > maxW) s -= 0.5;
  return s;
}

// Rechnet alle Zeichenbefehle für einen Maßstab aus (y zählt von oben nach unten).
function plane(m, f, fotos, s) {
  const ops = [];
  const rect = (x, y, w, h, fill, border) => ops.push({ t: 'rect', x, y, w, h, fill, border });
  const text = (str, x, y, size, font, color) => ops.push({ t: 'text', str, x, y, size, font, color });
  const mitte = (str, x, top, w, h, size, font, color) => {
    const sz = einpassen(str, font, size, w - 6, 5);
    const tw = font.widthOfTextAtSize(str, sz);
    text(str, x + (w - tw) / 2, top + h / 2 + sz * 0.35, sz, font, color);
  };
  const block = (str, x, top, w, h, size, color, zentriert, font) => {
    const lh = size * 1.3;
    const zeilen = umbrechen(str, font, size, w - 10 * s);
    const gesamt = zeilen.length * lh;
    let y = top + Math.max(0, (h - gesamt) / 2) + size * 0.95;
    for (const z of zeilen) {
      if (z) {
        const tw = font.widthOfTextAtSize(z, size);
        text(z, zentriert ? x + (w - tw) / 2 : x + 6 * s, y, size, font, color);
      }
      y += lh;
    }
  };
  const bedarf = (str, w, size, font) => umbrechen(str, font, size, w - 10 * s).length * size * 1.3 + 8 * s;

  let y = 16 * s;

  // Kopf
  mitte('Gefährdungsbericht', RAND, y, W, 54 * s, 38 * s, f.fett, WEISS);
  text('Version 8.00', B - RAND - 62, y + 10, 8.5 * s, f.normal, WEISS);
  text('Issued 02/06/20', B - RAND - 62, y + 21, 8.5 * s, f.normal, WEISS);
  y += 58 * s;

  // Kopftabelle
  const spalten = [0.2, 0.3, 0.2, 0.3].map((a) => a * W);
  const zeilenH = 22 * s;
  const kopf = [
    [['Ort'], [m.ort], ['Datum'], [m.datum]],
    [['Organisation'], [m.organisation, true], ['Beobachtet von'], [m.beobachter]],
    [['Risiko Kategorie'], [m.risiko, true], ['Gefahrenklassifizierung'], [m.klasse, true]],
  ];
  kopf.forEach((zeile, r) => {
    let x = RAND;
    zeile.forEach((zelle, c) => {
      const wert = sauber(zelle[0]);
      const gelb = !!zelle[1];
      rect(x, y + r * zeilenH, spalten[c], zeilenH, gelb ? GELB : WEISS, BLAU);
      if (c % 2 === 0) {
        const sz = einpassen(wert, f.normal, 10.5 * s, spalten[c] - 10, 5);
        text(wert, x + 5, y + r * zeilenH + zeilenH / 2 + sz * 0.35, sz, f.normal, SCHWARZ);
      } else {
        mitte(wert, x, y + r * zeilenH, spalten[c], zeilenH, 11 * s, f.normal, gelb ? GELBTEXT : SCHWARZ);
      }
      x += spalten[c];
    });
  });
  y += 3 * zeilenH + 2 * s;

  const balken = (titel) => {
    rect(RAND, y, W, 31 * s, BLAU, BLAU);
    mitte(titel, RAND, y, W, 31 * s, 21 * s, f.fett, WEISS);
    y += 31 * s;
  };

  // Beschreibung
  balken('Beschreibung der Gefährdung');
  {
    const sz = 11.5 * s;
    const h = Math.max(36 * s, bedarf(m.beschreibung, W, sz, f.normal) + 6 * s);
    rect(RAND, y, W, h, WEISS, BLAU);
    block(m.beschreibung, RAND, y, W, h, sz, SCHWARZ, true, f.normal);
    y += h;
  }

  // Fotos
  if (fotos.length) {
    const ph = 215 * s;
    const bw = W / fotos.length;
    rect(RAND, y, W, ph, SCHWARZ, SCHWARZ);
    fotos.forEach((img, i) => {
      const zx = RAND + i * bw;
      const k = Math.max(bw / img.width, ph / img.height);
      const dw = img.width * k;
      const dh = img.height * k;
      ops.push({ t: 'bild', img, x: zx + (bw - dw) / 2, y: y + (ph - dh) / 2, w: dw, h: dh, cx: zx, cy: y, cw: bw, ch: ph });
    });
    y += ph;
  }

  // Kurzfristige Maßnahmen
  balken('Kurzfristige Maßnahmen');
  {
    const sz = 11.5 * s;
    const h = Math.max(36 * s, bedarf(m.kurz, W, sz, f.normal) + 6 * s);
    rect(RAND, y, W, h, WEISS, BLAU);
    block(m.kurz, RAND, y, W, h, sz, SCHWARZ, false, f.normal);
    y += h;
  }

  // 5 Whys links, Maßnahmen rechts
  const halb = W / 2;
  const lx = RAND;
  const rx = RAND + halb;
  const kopfH = 66 * s;
  const subH = 24 * s;
  rect(lx, y, halb, kopfH, BLAU, BLAU);
  mitte('Ursache (5Whys)', lx, y, halb, kopfH, 19 * s, f.fett, WEISS);
  rect(rx, y, halb, kopfH - subH, BLAU, BLAU);
  {
    const sz = 15 * s;
    const zeilen = umbrechen('Korrektive und vorbeugende Maßnahme', f.fett, sz, halb - 10);
    const lh = sz * 1.25;
    let ty = y + (kopfH - subH - zeilen.length * lh) / 2 + sz * 0.95;
    for (const z of zeilen) {
      text(z, rx + (halb - f.fett.widthOfTextAtSize(z, sz)) / 2, ty, sz, f.fett, WEISS);
      ty += lh;
    }
  }
  const rb = [halb * 0.5, halb * 0.25, halb * 0.25];
  ['Aktion', 'Wer', 'Bis wann'].forEach((t, i) => {
    const x = rx + rb.slice(0, i).reduce((a, b) => a + b, 0);
    rect(x, y + kopfH - subH, rb[i], subH, GRAU, BLAU);
    mitte(t, x, y + kopfH - subH, rb[i], subH, 13 * s, f.fett, SCHWARZ);
  });
  y += kopfH;

  const lb = [halb * 0.24, halb * 0.76];
  const csz = 10 * s;
  const n = Math.max(ANZAHL_WARUM, ANZAHL_AKTIONEN);
  for (let i = 0; i < n; i++) {
    const wa = (m.warum || [])[i] || '';
    const ak = (m.aktionen || [])[i] || {};
    const h = Math.max(
      34 * s,
      bedarf(wa, lb[1], csz, f.normal),
      bedarf(ak.aktion, rb[0], csz, f.normal),
      bedarf(ak.wer, rb[1], csz, f.normal),
      bedarf(ak.bis, rb[2], csz, f.normal)
    );
    rect(lx, y, lb[0], h, GRAU, BLAU);
    mitte('Warum?', lx, y, lb[0], h, 12 * s, f.normal, SCHWARZ);
    rect(lx + lb[0], y, lb[1], h, WEISS, BLAU);
    block(wa, lx + lb[0], y, lb[1], h, csz, SCHWARZ, false, f.normal);
    let x = rx;
    [ak.aktion, ak.wer, ak.bis].forEach((v, c) => {
      rect(x, y, rb[c], h, WEISS, BLAU);
      block(v, x, y, rb[c], h, csz, SCHWARZ, false, f.normal);
      x += rb[c];
    });
    y += h;
  }

  // Genehmigt von
  y += 16 * s;
  {
    const gw = W * 0.62;
    const gh = 26 * s;
    rect(RAND, y, gw * 0.3, gh, WEISS, BLAU);
    text('Genehmigt von', RAND + 5, y + gh / 2 + 4 * s, 11 * s, f.normal, SCHWARZ);
    rect(RAND + gw * 0.3, y, gw * 0.7, gh, WEISS, BLAU);
    block(m.genehmigt, RAND + gw * 0.3, y, gw * 0.7, gh, 11 * s, SCHWARZ, false, f.normal);
    y += gh;
  }
  y += 16 * s;
  return { ops, hoehe: y };
}

// Gibt die fertige PDF-Datei als Bytes zurück (eine A4-Seite).
async function baueBerichtPdf(m) {
  const doc = await PDFDocument.create();
  const f = {
    normal: await doc.embedFont(StandardFonts.Helvetica),
    fett: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  const fotos = [];
  for (const uri of (m.fotos || []).filter(Boolean).slice(0, MAX_FOTOS)) {
    try {
      fotos.push(await doc.embedJpg(uri));
    } catch (e) {
      // Ein kaputtes Foto darf das PDF nicht verhindern.
    }
  }
  let s = 1;
  let p = plane(m, f, fotos, s);
  while (p.hoehe > H && s > 0.3) {
    s = Math.round((s - 0.04) * 100) / 100;
    p = plane(m, f, fotos, s);
  }
  const page = doc.addPage([B, H]);
  page.drawRectangle({ x: 0, y: 0, width: B, height: H, color: GRUEN });
  for (const o of p.ops) {
    if (o.t === 'rect') {
      page.drawRectangle({
        x: o.x,
        y: H - o.y - o.h,
        width: o.w,
        height: o.h,
        color: o.fill,
        borderColor: o.border,
        borderWidth: o.border === o.fill ? 0 : 1.1,
      });
    } else if (o.t === 'text') {
      page.drawText(o.str, { x: o.x, y: H - o.y, size: o.size, font: o.font, color: o.color });
    } else if (o.t === 'bild') {
      page.pushOperators(pushGraphicsState(), rectangle(o.cx, H - o.cy - o.ch, o.cw, o.ch), clip(), endPath());
      page.drawImage(o.img, { x: o.x, y: H - o.y - o.h, width: o.w, height: o.h });
      page.pushOperators(popGraphicsState());
    }
  }
  return { bytes: await doc.save(), seiten: doc.getPageCount(), massstab: s };
}

module.exports = { baueBerichtPdf, sauber, umbrechen };
