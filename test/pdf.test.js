const test = require('node:test');
const assert = require('node:assert');
const { baueBerichtPdf, sauber, umbrechen } = require('../src/pdf');
const { leereMeldung } = require('../src/bericht');
const { PDFDocument, StandardFonts } = require('pdf-lib');

// kleines gültiges JPEG (1x1 Pixel)
const JPEG =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

function lang() {
  const m = leereMeldung(new Date(2026, 11, 18));
  m.ort = 'Kabellager';
  m.beschreibung = Array(60).fill('Sehr langer Text über die Gefahr im Lager.').join(' ');
  m.kurz = Array(30).fill('Eine Maßnahme').join('\n');
  m.warum = Array(5).fill(Array(40).fill('Darum').join(' '));
  m.aktionen[0] = { aktion: 'Unterweisung', wer: 'Schichtleiter', bis: '31.12.2026' };
  m.fotos = [JPEG, JPEG];
  return m;
}

test('leerer Bericht ist genau eine A4-Seite', async () => {
  const r = await baueBerichtPdf(leereMeldung(new Date(2026, 11, 18)));
  assert.strictEqual(r.seiten, 1);
  assert.strictEqual(r.massstab, 1);
  const doc = await PDFDocument.load(r.bytes);
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width - 595.28) < 0.1 && Math.abs(height - 841.89) < 0.1);
});

test('sehr langer Bericht mit 2 Fotos bleibt auf einer Seite', async () => {
  const r = await baueBerichtPdf(lang());
  assert.strictEqual(r.seiten, 1);
  assert.ok(r.massstab < 1);
});

test('kaputtes Foto verhindert das PDF nicht', async () => {
  const m = lang();
  m.fotos = ['data:image/jpeg;base64,AAAA', JPEG];
  const r = await baueBerichtPdf(m);
  assert.strictEqual(r.seiten, 1);
});

test('unbekannte Zeichen stürzen nicht ab', async () => {
  const m = leereMeldung(new Date());
  m.ort = 'Halle 😀 Ł €';
  m.beschreibung = 'Zeile1\r\nZeile2 – „Test“';
  const r = await baueBerichtPdf(m);
  assert.strictEqual(r.seiten, 1);
  assert.strictEqual(sauber('a – b'), 'a - b');
  assert.ok(!sauber('😀').includes('😀'));
});

test('Text wird umgebrochen und Leerzeilen bleiben', async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const z = umbrechen('eins zwei drei vier fünf sechs\n\nsieben', font, 12, 60);
  assert.ok(z.length >= 5);
  assert.ok(z.includes(''));
  for (const zeile of z) assert.ok(font.widthOfTextAtSize(zeile, 12) <= 60.01);
});
