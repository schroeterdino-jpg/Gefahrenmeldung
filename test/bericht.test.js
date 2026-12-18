const test = require('node:test');
const assert = require('node:assert');
const { datumText, uhrzeitText, fehlendeFelder, pdfHtml, dateiname } = require('../src/bericht');

test('Datum und Uhrzeit sind zweistellig', () => {
  const d = new Date(2026, 0, 5, 7, 4);
  assert.strictEqual(datumText(d), '05.01.2026');
  assert.strictEqual(uhrzeitText(d), '07:04');
});

test('fehlende Pflichtfelder werden genannt', () => {
  assert.deepStrictEqual(fehlendeFelder({}).length, 3);
  assert.deepStrictEqual(fehlendeFelder({ ort: 'Halle 2', gefahr: '  ', folgen: 'Sturz' }), ['Was ist die Gefahr?']);
  assert.deepStrictEqual(fehlendeFelder({ ort: 'a', gefahr: 'b', folgen: 'c' }), []);
});

test('PDF-Text schützt vor HTML und zeigt Zeilenumbrüche', () => {
  const h = pdfHtml({ ort: '<b>Halle</b>', gefahr: 'Zeile1\nZeile2', folgen: 'x' });
  assert.ok(h.includes('&lt;b&gt;Halle&lt;/b&gt;'));
  assert.ok(h.includes('Zeile1<br>Zeile2'));
  assert.ok(!h.includes('<img'));
});

test('Foto kommt ins PDF, wenn vorhanden', () => {
  const h = pdfHtml({ fotoUri: 'data:image/jpeg;base64,AAAA' });
  assert.ok(h.includes('<img src="data:image/jpeg;base64,AAAA"'));
});

test('Dateiname enthält nur erlaubte Zeichen', () => {
  assert.strictEqual(dateiname({ datum: '18.12.2026' }), 'Gefahrenmeldung_18.12.2026');
  assert.strictEqual(dateiname({}), 'Gefahrenmeldung');
});
