// Logik der Gefahrenmeldung: Prüfen, Datum/Uhrzeit, Dateiname und PDF-Seite (wie der Gefährdungsbericht der Firma).

const ANZAHL_WARUM = 5;
const ANZAHL_AKTIONEN = 5;
const MAX_FOTOS = 2;

function zweistellig(n) {
  return String(n).padStart(2, '0');
}

function datumText(d) {
  return `${zweistellig(d.getDate())}.${zweistellig(d.getMonth() + 1)}.${d.getFullYear()}`;
}

function leereMeldung(jetzt) {
  return {
    ort: '',
    datum: datumText(jetzt || new Date()),
    organisation: 'Supply Chain',
    beobachter: '',
    risiko: 'Gefahr melden',
    klasse: 'Sicherheit',
    beschreibung: '',
    fotos: [],
    kurz: '',
    warum: Array(ANZAHL_WARUM).fill(''),
    aktionen: Array.from({ length: ANZAHL_AKTIONEN }, () => ({ aktion: '', wer: '', bis: '' })),
    genehmigt: '',
  };
}

const PFLICHT = [
  ['ort', 'Ort'],
  ['beschreibung', 'Beschreibung der Gefährdung'],
];

// Gibt eine Liste der fehlenden Pflichtfelder zurück (leer = alles ausgefüllt).
function fehlendeFelder(meldung) {
  return PFLICHT.filter(([key]) => !String(meldung[key] || '').trim()).map(([, name]) => name);
}

// Dateiname nur aus erlaubten Zeichen, z. B. "Gefahrenmeldung_18.12.2026"
function dateiname(meldung) {
  const datum = String(meldung.datum || '').replace(/[^0-9.]/g, '');
  return datum ? `Gefahrenmeldung_${datum}` : 'Gefahrenmeldung';
}

module.exports = {
  ANZAHL_WARUM,
  ANZAHL_AKTIONEN,
  MAX_FOTOS,
  datumText,
  leereMeldung,
  fehlendeFelder,
  dateiname,
};
