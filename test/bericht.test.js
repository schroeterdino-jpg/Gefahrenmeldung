const test = require('node:test');
const assert = require('node:assert');
const { datumText, leereMeldung, fehlendeFelder, pdfHtml, dateiname } = require('../src/bericht');

test('Datum ist zweistellig und deutsch', () => {
  assert.strictEqual(datumText(new Date(2026, 0, 5, 7, 4)), '05.01.2026');
});

test('neue Meldung hat die Vorgaben der Vorlage', () => {
  const m = leereMeldung(new Date(2026, 11, 17));
  assert.strictEqual(m.datum, '17.12.2026');
  assert.strictEqual(m.organisation, 'Supply Chain');
  assert.strictEqual(m.risiko, 'Gefahr melden');
  assert.strictEqual(m.klasse, 'Sicherheit');
  assert.strictEqual(m.warum.length, 5);
  assert.strictEqual(m.aktionen.length, 5);
});

test('fehlende Pflichtfelder werden genannt', () => {
  assert.strictEqual(fehlendeFelder({}).length, 2);
  assert.deepStrictEqual(fehlendeFelder({ ort: 'Halle', beschreibung: '  ' }), ['Beschreibung der Gefährdung']);
  assert.deepStrictEqual(fehlendeFelder({ ort: 'a', beschreibung: 'b' }), []);
});

test('PDF hat alle Überschriften der Vorlage', () => {
  const h = pdfHtml(leereMeldung(new Date(2026, 11, 17)));
  for (const t of ['Gefährdungsbericht', 'Version 8.00', 'Beschreibung der Gefährdung', 'Kurzfristige Maßnahmen', 'Ursache (5Whys)', 'Korrektive und vorbeugende Maßnahme', 'Aktion', 'Wer', 'Bis wann', 'Genehmigt von']) {
    assert.ok(h.includes(t), t);
  }
  assert.strictEqual((h.match(/Warum\?/g) || []).length, 5);
  assert.ok(!h.includes('<img'));
});

test('PDF schützt vor HTML und zeigt Zeilenumbrüche', () => {
  const m = leereMeldung(new Date());
  m.ort = '<b>Halle</b>';
  m.beschreibung = 'Zeile1\nZeile2';
  m.aktionen[0] = { aktion: 'Palette <weg>', wer: 'MA', bis: '20.12.2026' };
  const h = pdfHtml(m);
  assert.ok(h.includes('&lt;b&gt;Halle&lt;/b&gt;'));
  assert.ok(h.includes('Zeile1<br>Zeile2'));
  assert.ok(h.includes('Palette &lt;weg&gt;'));
});

test('Fotos kommen ins PDF, höchstens zwei', () => {
  const m = leereMeldung(new Date());
  m.fotos = ['data:image/jpeg;base64,AAAA', 'data:image/jpeg;base64,BBBB', 'data:image/jpeg;base64,CCCC'];
  const h = pdfHtml(m);
  assert.strictEqual((h.match(/<img /g) || []).length, 2);
  assert.ok(!h.includes('CCCC'));
});

test('Dateiname enthält nur erlaubte Zeichen', () => {
  assert.strictEqual(dateiname({ datum: '18.12.2026' }), 'Gefahrenmeldung_18.12.2026');
  assert.strictEqual(dateiname({}), 'Gefahrenmeldung');
});

test('PDF passt sich selbst auf eine Seite an', () => {
  const h = pdfHtml(leereMeldung(new Date()));
  assert.ok(h.includes('s.style.zoom'));
  assert.ok(h.includes('window.innerWidth'));
});
