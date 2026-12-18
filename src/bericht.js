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

function html(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');
}

function zelle(text) {
  return html(String(text || '').trim());
}

function fotoBlock(fotos) {
  const liste = (fotos || []).filter(Boolean).slice(0, MAX_FOTOS);
  if (!liste.length) return '';
  const breite = liste.length === 1 ? '100%' : '50%';
  const bilder = liste
    .map((u) => `<td style="width:${breite}"><img src="${html(u)}" /></td>`)
    .join('');
  return `<table class="fotos"><tr>${bilder}</tr></table>`;
}

function warumZeilen(warum) {
  let s = '';
  for (let i = 0; i < ANZAHL_WARUM; i++) {
    s += `<tr><td class="warum">Warum?</td><td class="antwort">${zelle((warum || [])[i])}</td></tr>`;
  }
  return s;
}

function aktionZeilen(aktionen) {
  let s = '';
  for (let i = 0; i < ANZAHL_AKTIONEN; i++) {
    const a = (aktionen || [])[i] || {};
    s += `<tr><td class="antwort a1">${zelle(a.aktion)}</td><td class="antwort a2">${zelle(a.wer)}</td><td class="antwort a3">${zelle(a.bis)}</td></tr>`;
  }
  return s;
}

// Baut die Seite, aus der das PDF entsteht. Aufbau wie der Gefährdungsbericht der Firma.
function pdfHtml(m) {
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8" />
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html { background: #2faa47; }
  body { margin: 0; background: #2faa47; overflow: hidden; font-family: Arial, Helvetica, sans-serif; color: #111; }
  .seite { background: #2faa47; padding: 14px 16px 16px 16px; }
  .kopf { position: relative; text-align: center; height: 62px; }
  .kopf h1 { margin: 0; padding-top: 6px; font-size: 38px; color: #fff; font-weight: bold; }
  .version { position: absolute; right: 0; top: 0; font-size: 11px; color: #fff; text-align: left; line-height: 1.5; }
  table { border-collapse: collapse; width: 100%; table-layout: fixed; }
  td { border: 1.5px solid #14308f; padding: 5px 7px; font-size: 13px; background: #fff; vertical-align: middle; word-wrap: break-word; }
  .info td.l { width: 20%; text-align: left; }
  .info td.w { width: 30%; text-align: center; }
  .info td.gelb { background: #f3dfa2; color: #a77c14; }
  .balken { background: #14308f; color: #fff; text-align: center; font-weight: bold; font-size: 22px; padding: 3px 0; line-height: 1.15; }
  .text { background: #fff; padding: 8px 12px; font-size: 14px; line-height: 1.45; border-left: 2px solid #14308f; border-right: 2px solid #14308f; min-height: 30px; }
  .mitte { text-align: center; }
  .fotos { border: none; margin: 0; }
  .fotos td { border: none; padding: 0; background: #000; text-align: center; vertical-align: middle; }
  .fotos img { width: 100%; height: 220px; object-fit: cover; display: block; }
  .zwei { width: 100%; table-layout: fixed; margin-top: 0; }
  .zwei > tbody > tr > td { border: none; padding: 0; background: transparent; vertical-align: top; }
  .kopfzelle { background: #14308f; color: #fff; text-align: center; font-weight: bold; font-size: 19px; padding: 8px 4px; line-height: 1.2; }
  .warum { width: 22%; text-align: center; font-size: 15px; height: 40px; background: #f4f4f4; }
  .antwort { height: 40px; font-size: 13px; }
  .sub { text-align: center; font-weight: bold; font-size: 15px; background: #f4f4f4; }
  .a1 { width: 50%; } .a2 { width: 25%; } .a3 { width: 25%; }
  .unten { margin-top: 18px; width: 60%; }
  .unten td { font-size: 14px; }
  .unten td.l { width: 28%; }
</style></head><body><div class="seite">
<div class="kopf"><h1>Gefährdungsbericht</h1><div class="version">Version 8.00<br>Issued 02/06/20</div></div>
<table class="info">
  <tr><td class="l">Ort</td><td class="w">${zelle(m.ort)}</td><td class="l">Datum</td><td class="w">${zelle(m.datum)}</td></tr>
  <tr><td class="l">Organisation</td><td class="w gelb">${zelle(m.organisation)}</td><td class="l">Beobachtet von</td><td class="w">${zelle(m.beobachter)}</td></tr>
  <tr><td class="l">Risiko Kategorie</td><td class="w gelb">${zelle(m.risiko)}</td><td class="l">Gefahrenklassifizierung</td><td class="w gelb">${zelle(m.klasse)}</td></tr>
</table>
<div class="balken" style="margin-top:2px">Beschreibung der Gefährdung</div>
<div class="text mitte">${html(String(m.beschreibung || '').trim())}</div>
${fotoBlock(m.fotos)}
<div class="balken">Kurzfristige Maßnahmen</div>
<div class="text">${html(String(m.kurz || '').trim())}</div>
<table class="zwei"><tr>
  <td style="width:50%">
    <table><tr><td class="kopfzelle" colspan="2" style="height:62px">Ursache (5Whys)</td></tr>
    ${warumZeilen(m.warum)}</table>
  </td>
  <td style="width:50%">
    <table><tr><td class="kopfzelle" colspan="3">Korrektive und vorbeugende Maßnahme</td></tr>
    <tr><td class="sub a1">Aktion</td><td class="sub a2">Wer</td><td class="sub a3">Bis wann</td></tr>
    ${aktionZeilen(m.aktionen)}</table>
  </td>
</tr></table>
<table class="unten"><tr><td class="l">Genehmigt von</td><td>${zelle(m.genehmigt)}</td></tr></table>
</div>
<script>
(function () {
  try {
    var s = document.querySelector('.seite');
    var W = window.innerWidth || 794;
    var H = Math.floor(W * 1.4142) - 2;
    s.style.minHeight = H + 'px';
    var h = s.scrollHeight;
    if (h > H) { s.style.zoom = String(H / h); }
    document.body.style.height = H + 'px';
    document.documentElement.style.height = H + 'px';
  } catch (e) {}
})();
</script></body></html>`;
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
  pdfHtml,
  dateiname,
  html,
};
