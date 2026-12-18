// Logik der Gefahrenmeldung: Prüfen, Datum/Uhrzeit, Dateiname und PDF-Text.

function zweistellig(n) {
  return String(n).padStart(2, '0');
}

function datumText(d) {
  return `${zweistellig(d.getDate())}.${zweistellig(d.getMonth() + 1)}.${d.getFullYear()}`;
}

function uhrzeitText(d) {
  return `${zweistellig(d.getHours())}:${zweistellig(d.getMinutes())}`;
}

const PFLICHT = [
  ['ort', 'Wo ist die Gefahr?'],
  ['gefahr', 'Was ist die Gefahr?'],
  ['folgen', 'Was hätte passieren können?'],
];

// Gibt eine Liste der fehlenden Pflichtfelder zurück (leer = alles ausgefüllt).
function fehlendeFelder(meldung) {
  return PFLICHT.filter(([key]) => !String(meldung[key] || '').trim()).map(([, name]) => name);
}

function html(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');
}

function zeile(titel, wert) {
  const inhalt = String(wert || '').trim();
  return `<div class="feld"><div class="titel">${html(titel)}</div><div class="wert">${
    inhalt ? html(inhalt) : '<span class="leer">–</span>'
  }</div></div>`;
}

// Baut die Seite, aus der das PDF entsteht. fotoUri: "data:image/jpeg;base64,..." oder leer.
function pdfHtml(meldung) {
  const foto = meldung.fotoUri
    ? `<div class="feld"><div class="titel">Foto</div><img src="${html(meldung.fotoUri)}" /></div>`
    : '';
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8" />
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #111; padding: 24px; }
  h1 { font-size: 26px; margin: 0 0 4px 0; color: #b45309; }
  .kopf { font-size: 14px; color: #444; margin-bottom: 18px; border-bottom: 3px solid #f59e0b; padding-bottom: 10px; }
  .zeilen { display: flex; gap: 24px; margin-bottom: 4px; }
  .feld { margin-bottom: 14px; page-break-inside: avoid; }
  .titel { font-size: 12px; font-weight: bold; text-transform: uppercase; color: #666; margin-bottom: 3px; }
  .wert { font-size: 16px; line-height: 1.4; }
  .leer { color: #999; }
  img { max-width: 100%; max-height: 420px; border: 1px solid #ccc; }
</style></head><body>
<h1>Gefahrenmeldung</h1>
<div class="kopf">Meldung einer Gefahr am Arbeitsplatz</div>
<div class="zeilen">${zeile('Datum', meldung.datum)}${zeile('Uhrzeit', meldung.uhrzeit)}${zeile('Ort', meldung.ort)}</div>
${zeile('Gemeldet von', meldung.name)}
${zeile('Was ist die Gefahr?', meldung.gefahr)}
${zeile('Was hätte passieren können?', meldung.folgen)}
${zeile('Vorschlag zur Abhilfe', meldung.abhilfe)}
${foto}
</body></html>`;
}

// Dateiname nur aus erlaubten Zeichen, z. B. "Gefahrenmeldung_18.12.2026.pdf"
function dateiname(meldung) {
  const datum = String(meldung.datum || '').replace(/[^0-9.]/g, '');
  return datum ? `Gefahrenmeldung_${datum}` : 'Gefahrenmeldung';
}

module.exports = { datumText, uhrzeitText, fehlendeFelder, pdfHtml, dateiname, html };
