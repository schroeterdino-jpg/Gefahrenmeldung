const test = require('node:test');
const assert = require('node:assert');
const { datumText, leereMeldung, fehlendeFelder, dateiname } = require('../src/bericht');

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

test('Dateiname enthält nur erlaubte Zeichen', () => {
  assert.strictEqual(dateiname({ datum: '18.12.2026' }), 'Gefahrenmeldung_18.12.2026');
  assert.strictEqual(dateiname({}), 'Gefahrenmeldung');
});

