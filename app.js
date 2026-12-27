"use strict";
/* ============================================================
   MUSCU 2027 — Application (vanilla JS, sans build)
   Deux modes de données :
   - MODE LOCAL (config.js vide) : localStorage du navigateur.
   - MODE CONNECTÉ (config.js rempli) : Supabase (Auth + Postgres
     avec RLS). Les modifications sont synchronisées par envoi
     complet des lignes modifiées (upsert) — simple et suffisant
     pour un seul utilisateur.
   L'historique (séries validées) n'est JAMAIS effacé par une
   suppression d'exercice ou de séance.
   ============================================================ */

/* ---------- Utilitaires ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDate = (d) => d.toISOString().slice(0, 10);
const parseDate = (s) => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
function mondayOf(d) { const x = new Date(d); const dow = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dow); x.setHours(0, 0, 0, 0); return x; }
function weekKeyOf(dateStr) {
  const d = mondayOf(parseDate(dateStr));
  const oneJan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - mondayOf(oneJan)) / 86400000) + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
}
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 2600); }

/* ---------- Illustrations SVG par exercice ----------
   Chaque exercice du catalogue a sa propre scène : personnage en
   posture de mouvement reconnaissable, matériel dessiné (haltères,
   barre, poulie, banc, machine) et muscle CIBLÉ en rouge vif
   (#e0232d). Le corps est en gris neutre (--fig) et le matériel en
   gris plus clair (--equip), définis dans styles.css pour rester
   lisibles en mode clair comme en mode sombre.
   Les exercices personnalisés retombent sur une scène générique de
   leur groupe musculaire, dans le même langage visuel.
   Repère : viewBox 0 0 120 92, sol à y = 86.
   Classes : b = corps (trait), bf = corps (plein), r = muscle ciblé
   (trait), rf = muscle ciblé (plein), e = matériel (trait),
   ef = matériel (plein), c = câble, gnd = sol. */
const MUSCLES = ["Épaules", "Dos", "Pectoraux", "Biceps", "Triceps", "Jambes", "Abdos"];
const _gnd = '<line x1="4" y1="86" x2="116" y2="86" class="gnd"/>';
const _head = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" class="bf"/>`;
const _db = (x, y, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-2.5" y="-10" width="5" height="20" rx="2" class="ef"/><rect x="-6" y="-8" width="12" height="5.5" rx="2" class="ef"/><rect x="-6" y="2.5" width="12" height="5.5" rx="2" class="ef"/></g>`;
const _plt = (x, y, h = 18) => `<rect x="${x - 3}" y="${y - h / 2}" width="6" height="${h}" rx="2.5" class="ef"/>`;

const SCENES = {
  /* ----- Épaules ----- */
  lateralDb: `${_gnd}${_head(60, 13)}
    <line x1="60" y1="20" x2="60" y2="50" class="b"/><line x1="60" y1="50" x2="52" y2="85" class="b"/><line x1="60" y1="50" x2="68" y2="85" class="b"/>
    <line x1="60" y1="27" x2="40" y2="33" class="b"/><line x1="40" y1="33" x2="31" y2="25" class="b"/>
    <line x1="60" y1="27" x2="80" y2="33" class="b"/><line x1="80" y1="33" x2="89" y2="25" class="b"/>
    <circle cx="51" cy="26" r="5.5" class="rf"/><circle cx="69" cy="26" r="5.5" class="rf"/>
    ${_db(29, 22, -30)}${_db(91, 22, 30)}`,
  lateralCable: `${_gnd}
    <line x1="31" y1="25" x2="14" y2="84" class="c"/><line x1="89" y1="25" x2="106" y2="84" class="c"/>
    <rect x="8" y="64" width="11" height="22" rx="2" class="ef"/><rect x="101" y="64" width="11" height="22" rx="2" class="ef"/>
    ${_head(60, 13)}
    <line x1="60" y1="20" x2="60" y2="50" class="b"/><line x1="60" y1="50" x2="52" y2="85" class="b"/><line x1="60" y1="50" x2="68" y2="85" class="b"/>
    <line x1="60" y1="27" x2="40" y2="33" class="b"/><line x1="40" y1="33" x2="31" y2="25" class="b"/>
    <line x1="60" y1="27" x2="80" y2="33" class="b"/><line x1="80" y1="33" x2="89" y2="25" class="b"/>
    <circle cx="51" cy="26" r="5.5" class="rf"/><circle cx="69" cy="26" r="5.5" class="rf"/>`,
  frontRaise: `${_gnd}${_head(50, 13)}
    <line x1="50" y1="20" x2="50" y2="50" class="b"/><line x1="50" y1="50" x2="44" y2="85" class="b"/><line x1="50" y1="50" x2="58" y2="85" class="b"/>
    <line x1="50" y1="27" x2="68" y2="36" class="b"/><line x1="68" y1="36" x2="84" y2="31" class="b"/>
    <circle cx="50" cy="27" r="5.5" class="rf"/>${_db(87, 29, 65)}`,
  pressDb: `${_gnd}
    <rect x="30" y="24" width="7" height="36" rx="3" class="ef"/><rect x="34" y="52" width="52" height="6" rx="3" class="ef"/>
    ${_head(60, 11)}
    <line x1="60" y1="18" x2="60" y2="48" class="b"/>
    <line x1="60" y1="48" x2="42" y2="58" class="b"/><line x1="42" y1="58" x2="42" y2="84" class="b"/>
    <line x1="60" y1="48" x2="78" y2="58" class="b"/><line x1="78" y1="58" x2="78" y2="84" class="b"/>
    <line x1="60" y1="24" x2="43" y2="19" class="b"/><line x1="43" y1="19" x2="40" y2="7" class="b"/>
    <line x1="60" y1="24" x2="77" y2="19" class="b"/><line x1="77" y1="19" x2="80" y2="7" class="b"/>
    <circle cx="50" cy="23" r="5.5" class="rf"/><circle cx="70" cy="23" r="5.5" class="rf"/>
    ${_db(39, 5)}${_db(81, 5)}`,
  pressMachine: `${_gnd}
    <line x1="16" y1="86" x2="16" y2="10" class="e"/><line x1="104" y1="86" x2="104" y2="10" class="e"/><line x1="16" y1="10" x2="104" y2="10" class="e"/>
    <rect x="34" y="52" width="52" height="6" rx="3" class="ef"/>
    ${_head(60, 13)}
    <line x1="60" y1="20" x2="60" y2="48" class="b"/>
    <line x1="60" y1="48" x2="42" y2="58" class="b"/><line x1="42" y1="58" x2="42" y2="84" class="b"/>
    <line x1="60" y1="48" x2="78" y2="58" class="b"/><line x1="78" y1="58" x2="78" y2="84" class="b"/>
    <line x1="60" y1="26" x2="42" y2="22" class="b"/><line x1="60" y1="26" x2="78" y2="22" class="b"/>
    <rect x="33" y="18" width="9" height="7" rx="2" class="ef"/><rect x="78" y="18" width="9" height="7" rx="2" class="ef"/>
    <circle cx="50" cy="25" r="5.5" class="rf"/><circle cx="70" cy="25" r="5.5" class="rf"/>`,
  oiseauDb: `${_gnd}${_head(38, 21)}
    <line x1="43" y1="27" x2="68" y2="47" class="b"/>
    <line x1="68" y1="47" x2="62" y2="85" class="b"/><line x1="68" y1="47" x2="77" y2="83" class="b"/>
    <line x1="46" y1="31" x2="29" y2="49" class="b"/><line x1="46" y1="31" x2="57" y2="55" class="b"/>
    <circle cx="47" cy="30" r="5" class="rf"/>${_db(26, 53, 20)}${_db(59, 59, -15)}`,
  oiseauCable: `${_gnd}
    <line x1="26" y1="53" x2="8" y2="84" class="c"/><line x1="59" y1="59" x2="104" y2="84" class="c"/>
    <rect x="3" y="66" width="10" height="20" rx="2" class="ef"/><rect x="102" y="66" width="10" height="20" rx="2" class="ef"/>
    ${_head(38, 21)}
    <line x1="43" y1="27" x2="68" y2="47" class="b"/>
    <line x1="68" y1="47" x2="62" y2="85" class="b"/><line x1="68" y1="47" x2="77" y2="83" class="b"/>
    <line x1="46" y1="31" x2="29" y2="49" class="b"/><line x1="46" y1="31" x2="57" y2="55" class="b"/>
    <circle cx="47" cy="30" r="5" class="rf"/>`,
  facePull: `${_gnd}
    <rect x="103" y="6" width="10" height="80" rx="2" class="ef"/><circle cx="105" cy="16" r="3.5" class="bf"/>
    <line x1="103" y1="16" x2="84" y2="25" class="c"/>
    ${_head(50, 13)}
    <line x1="50" y1="20" x2="50" y2="51" class="b"/><line x1="50" y1="51" x2="43" y2="85" class="b"/><line x1="50" y1="51" x2="58" y2="85" class="b"/>
    <line x1="50" y1="26" x2="65" y2="34" class="b"/><line x1="65" y1="34" x2="82" y2="24" class="b"/>
    <line x1="50" y1="29" x2="66" y2="39" class="b"/><line x1="66" y1="39" x2="83" y2="29" class="b"/>
    <circle cx="46" cy="25" r="5" class="rf"/>`,
  /* ----- Dos ----- */
  traction: `
    <line x1="22" y1="12" x2="98" y2="12" class="e"/>${_head(60, 26)}
    <line x1="58" y1="35" x2="46" y2="13" class="b"/><line x1="62" y1="35" x2="74" y2="13" class="b"/>
    <line x1="60" y1="35" x2="60" y2="60" class="r"/>
    <line x1="60" y1="60" x2="53" y2="84" class="b"/><line x1="60" y1="60" x2="68" y2="81" class="b"/>`,
  latPulldown: `${_gnd}
    <rect x="5" y="4" width="10" height="42" rx="2" class="ef"/><line x1="15" y1="10" x2="33" y2="14" class="c"/>
    <line x1="30" y1="14" x2="90" y2="14" class="e"/>
    <rect x="38" y="58" width="46" height="5" rx="2" class="ef"/>
    ${_head(60, 23)}
    <line x1="60" y1="30" x2="60" y2="56" class="r"/>
    <line x1="60" y1="33" x2="44" y2="16" class="b"/><line x1="60" y1="33" x2="76" y2="16" class="b"/>
    <line x1="60" y1="56" x2="78" y2="60" class="b"/><line x1="78" y1="60" x2="78" y2="84" class="b"/>`,
  rowBar: `${_gnd}${_head(37, 23)}
    <line x1="41" y1="28" x2="68" y2="46" class="r"/>
    <line x1="68" y1="46" x2="62" y2="85" class="b"/><line x1="68" y1="46" x2="78" y2="81" class="b"/>
    <line x1="44" y1="32" x2="41" y2="58" class="b"/><line x1="44" y1="32" x2="51" y2="57" class="b"/>
    <line x1="18" y1="63" x2="66" y2="63" class="e"/>${_plt(21, 63, 22)}${_plt(63, 63, 22)}`,
  rowDb: `${_gnd}${_head(38, 23)}
    <line x1="42" y1="28" x2="69" y2="46" class="r"/>
    <line x1="69" y1="46" x2="63" y2="85" class="b"/><line x1="69" y1="46" x2="79" y2="82" class="b"/>
    <line x1="45" y1="32" x2="43" y2="59" class="b"/>
    <line x1="45" y1="32" x2="59" y2="43" class="b"/><line x1="59" y1="43" x2="61" y2="55" class="b"/>
    ${_db(43, 63)}${_db(62, 58, 10)}`,
  rowCable: `${_gnd}
    <rect x="104" y="8" width="10" height="78" rx="2" class="ef"/><line x1="104" y1="43" x2="81" y2="43" class="c"/>
    <rect x="28" y="60" width="38" height="5" rx="2" class="ef"/><rect x="97" y="64" width="5" height="20" class="ef"/>
    ${_head(47, 21)}
    <line x1="47" y1="28" x2="47" y2="57" class="r"/>
    <line x1="47" y1="33" x2="65" y2="41" class="b"/><line x1="65" y1="41" x2="80" y2="43" class="b"/>
    <rect x="78" y="39" width="5" height="9" rx="2" class="ef"/>
    <line x1="47" y1="57" x2="70" y2="62" class="b"/><line x1="70" y1="62" x2="71" y2="84" class="b"/>`,
  pullover: `${_gnd}
    <rect x="3" y="4" width="9" height="48" rx="2" class="ef"/><circle cx="10" cy="12" r="3" class="bf"/>
    <line x1="11" y1="12" x2="33" y2="14" class="c"/>
    ${_head(51, 19)}
    <line x1="53" y1="25" x2="62" y2="51" class="b"/>
    <line x1="56" y1="29" x2="64" y2="49" class="r"/>
    <line x1="62" y1="51" x2="55" y2="85" class="b"/><line x1="62" y1="51" x2="70" y2="85" class="b"/>
    <line x1="53" y1="27" x2="37" y2="15" class="b"/><line x1="37" y1="15" x2="33" y2="14" class="b"/>`,
  rowMachine: `${_gnd}
    <rect x="52" y="24" width="8" height="36" rx="3" transform="rotate(16 56 42)" class="ef"/>
    <rect x="56" y="57" width="32" height="5" rx="2" class="ef"/>
    ${_head(42, 19)}
    <line x1="45" y1="25" x2="59" y2="51" class="r"/>
    <line x1="47" y1="30" x2="34" y2="46" class="b"/><rect x="28" y="44" width="9" height="6" rx="2" class="ef"/>
    <line x1="59" y1="53" x2="73" y2="63" class="b"/><line x1="73" y1="63" x2="73" y2="84" class="b"/>`,
  deadliftDos: `${_gnd}${_head(35, 21)}
    <line x1="39" y1="26" x2="66" y2="44" class="r"/>
    <line x1="66" y1="44" x2="62" y2="85" class="b"/><line x1="66" y1="44" x2="75" y2="82" class="b"/>
    <line x1="41" y1="30" x2="39" y2="57" class="b"/>
    <line x1="15" y1="63" x2="65" y2="63" class="e"/>${_plt(19, 63, 26)}${_plt(61, 63, 26)}`,
  deadliftJambes: `${_gnd}${_head(35, 21)}
    <line x1="39" y1="26" x2="66" y2="44" class="b"/>
    <line x1="66" y1="44" x2="63" y2="65" class="r"/><line x1="63" y1="65" x2="62" y2="85" class="b"/>
    <line x1="66" y1="44" x2="73" y2="63" class="r"/><line x1="73" y1="63" x2="75" y2="82" class="b"/>
    <line x1="41" y1="30" x2="39" y2="57" class="b"/>
    <line x1="15" y1="63" x2="65" y2="63" class="e"/>${_plt(19, 63, 26)}${_plt(61, 63, 26)}`,
  /* ----- Pectoraux ----- */
  benchBar: `${_gnd}
    <rect x="13" y="56" width="76" height="5" rx="2" class="ef"/>
    <line x1="20" y1="61" x2="20" y2="86" class="e"/><line x1="82" y1="61" x2="82" y2="86" class="e"/>
    <line x1="16" y1="24" x2="72" y2="24" class="e"/>${_plt(19, 24, 20)}${_plt(69, 24, 20)}
    ${_head(23, 49)}
    <line x1="29" y1="52" x2="60" y2="54" class="b"/>
    <line x1="60" y1="54" x2="76" y2="62" class="b"/><line x1="76" y1="62" x2="76" y2="81" class="b"/>
    <line x1="38" y1="50" x2="40" y2="27" class="b"/><line x1="49" y1="51" x2="47" y2="27" class="b"/>
    <ellipse cx="40" cy="49" rx="8" ry="5" class="rf"/>`,
  benchDb: `${_gnd}
    <rect x="13" y="56" width="76" height="5" rx="2" class="ef"/>
    <line x1="20" y1="61" x2="20" y2="86" class="e"/><line x1="82" y1="61" x2="82" y2="86" class="e"/>
    ${_head(23, 49)}
    <line x1="29" y1="52" x2="60" y2="54" class="b"/>
    <line x1="60" y1="54" x2="76" y2="62" class="b"/><line x1="76" y1="62" x2="76" y2="81" class="b"/>
    <line x1="38" y1="50" x2="37" y2="28" class="b"/><line x1="49" y1="51" x2="49" y2="28" class="b"/>
    <ellipse cx="40" cy="49" rx="8" ry="5" class="rf"/>${_db(37, 24)}${_db(49, 24)}`,
  benchIncline: `${_gnd}
    <rect x="18" y="43" width="58" height="6" rx="3" transform="rotate(-36 47 46)" class="ef"/>
    <line x1="30" y1="86" x2="40" y2="58" class="e"/>
    ${_head(29, 37)}
    <line x1="35" y1="42" x2="58" y2="55" class="b"/>
    <line x1="58" y1="55" x2="75" y2="60" class="b"/><line x1="75" y1="60" x2="75" y2="84" class="b"/>
    <line x1="43" y1="43" x2="39" y2="21" class="b"/><line x1="51" y1="47" x2="49" y2="25" class="b"/>
    <circle cx="43" cy="41" r="6" class="rf"/>${_db(39, 17)}${_db(49, 21)}`,
  flyDb: `${_gnd}
    <rect x="13" y="56" width="76" height="5" rx="2" class="ef"/>
    <line x1="20" y1="61" x2="20" y2="86" class="e"/><line x1="82" y1="61" x2="82" y2="86" class="e"/>
    ${_head(23, 49)}
    <line x1="29" y1="52" x2="60" y2="54" class="b"/>
    <line x1="60" y1="54" x2="76" y2="62" class="b"/><line x1="76" y1="62" x2="76" y2="81" class="b"/>
    <line x1="40" y1="50" x2="19" y2="39" class="b"/><line x1="40" y1="50" x2="63" y2="37" class="b"/>
    <ellipse cx="41" cy="48" rx="8" ry="5" class="rf"/>${_db(16, 35, 40)}${_db(66, 33, -40)}`,
  flyCable: `${_gnd}
    <rect x="2" y="6" width="9" height="46" rx="2" class="ef"/><rect x="109" y="6" width="9" height="46" rx="2" class="ef"/>
    <line x1="10" y1="12" x2="37" y2="39" class="c"/><line x1="110" y1="12" x2="83" y2="39" class="c"/>
    ${_head(60, 15)}
    <line x1="60" y1="22" x2="60" y2="53" class="b"/>
    <line x1="60" y1="53" x2="52" y2="85" class="b"/><line x1="60" y1="53" x2="68" y2="85" class="b"/>
    <line x1="60" y1="27" x2="38" y2="39" class="b"/><line x1="60" y1="27" x2="82" y2="39" class="b"/>
    <ellipse cx="60" cy="30" rx="9" ry="6" class="rf"/>`,
  dips: `${_gnd}
    <rect x="25" y="41" width="17" height="5" rx="2" class="ef"/><rect x="78" y="41" width="17" height="5" rx="2" class="ef"/>
    <line x1="33" y1="46" x2="33" y2="86" class="e"/><line x1="87" y1="46" x2="87" y2="86" class="e"/>
    ${_head(60, 32)}
    <line x1="60" y1="39" x2="60" y2="63" class="b"/>
    <line x1="51" y1="47" x2="37" y2="42" class="b"/><line x1="69" y1="47" x2="83" y2="42" class="b"/>
    <line x1="60" y1="63" x2="54" y2="84" class="b"/><line x1="60" y1="63" x2="68" y2="73" class="b"/><line x1="68" y1="73" x2="65" y2="85" class="b"/>
    <circle cx="53" cy="46" r="5" class="rf"/><circle cx="67" cy="46" r="5" class="rf"/>`,
  pushup: `${_gnd}${_head(29, 42)}
    <line x1="36" y1="48" x2="78" y2="61" class="b"/>
    <line x1="78" y1="61" x2="101" y2="73" class="b"/><line x1="78" y1="61" x2="99" y2="67" class="b"/>
    <line x1="39" y1="50" x2="34" y2="68" class="b"/><line x1="34" y1="68" x2="38" y2="84" class="b"/>
    <circle cx="41" cy="49" r="5.5" class="rf"/>`,
  /* ----- Biceps ----- */
  curlDb: `${_gnd}${_head(60, 13)}
    <line x1="60" y1="20" x2="60" y2="50" class="b"/><line x1="60" y1="50" x2="52" y2="85" class="b"/><line x1="60" y1="50" x2="68" y2="85" class="b"/>
    <line x1="60" y1="27" x2="45" y2="42" class="b"/><line x1="57" y1="29" x2="48" y2="39" class="r"/>
    <line x1="45" y1="42" x2="47" y2="26" class="b"/>
    <line x1="60" y1="27" x2="75" y2="42" class="b"/><line x1="75" y1="42" x2="76" y2="57" class="b"/>
    ${_db(48, 22)}${_db(76, 61)}`,
  curlBar: `${_gnd}${_head(60, 13)}
    <line x1="60" y1="20" x2="60" y2="50" class="b"/><line x1="60" y1="50" x2="52" y2="85" class="b"/><line x1="60" y1="50" x2="68" y2="85" class="b"/>
    <line x1="60" y1="27" x2="45" y2="42" class="b"/><line x1="60" y1="27" x2="75" y2="42" class="b"/>
    <line x1="57" y1="29" x2="48" y2="39" class="r"/><line x1="63" y1="29" x2="72" y2="39" class="r"/>
    <line x1="45" y1="42" x2="48" y2="56" class="b"/><line x1="75" y1="42" x2="72" y2="56" class="b"/>
    <line x1="38" y1="58" x2="82" y2="58" class="e"/>${_plt(41, 58, 13)}${_plt(79, 58, 13)}`,
  curlCable: `${_gnd}
    <rect x="101" y="38" width="10" height="48" rx="2" class="ef"/><line x1="103" y1="48" x2="72" y2="52" class="c"/>
    ${_head(56, 13)}
    <line x1="56" y1="20" x2="56" y2="50" class="b"/><line x1="56" y1="50" x2="48" y2="85" class="b"/><line x1="56" y1="50" x2="64" y2="85" class="b"/>
    <line x1="56" y1="27" x2="66" y2="40" class="b"/><line x1="58" y1="29" x2="64" y2="37" class="r"/>
    <line x1="66" y1="40" x2="71" y2="51" class="b"/><rect x="68" y="48" width="6" height="8" rx="2" class="ef"/>`,
  curlIncline: `${_gnd}
    <rect x="20" y="40" width="52" height="6" rx="3" transform="rotate(-32 46 43)" class="ef"/>
    <line x1="28" y1="86" x2="38" y2="56" class="e"/>
    ${_head(32, 28)}
    <line x1="38" y1="34" x2="57" y2="52" class="b"/>
    <line x1="57" y1="52" x2="76" y2="57" class="b"/><line x1="76" y1="57" x2="76" y2="84" class="b"/>
    <line x1="41" y1="36" x2="33" y2="56" class="b"/><line x1="39" y1="37" x2="35" y2="53" class="r"/>
    <line x1="47" y1="40" x2="43" y2="60" class="b"/>
    ${_db(32, 60)}${_db(43, 64)}`,
  curlPreacher: `${_gnd}
    <rect x="63" y="26" width="9" height="38" rx="3" transform="rotate(22 67 45)" class="ef"/>
    <rect x="22" y="57" width="28" height="5" rx="2" class="ef"/>
    ${_head(37, 19)}
    <line x1="39" y1="26" x2="43" y2="53" class="b"/>
    <line x1="43" y1="53" x2="60" y2="57" class="b"/><line x1="60" y1="57" x2="60" y2="84" class="b"/>
    <line x1="41" y1="29" x2="61" y2="35" class="b"/><line x1="45" y1="30" x2="59" y2="34" class="r"/>
    <line x1="61" y1="35" x2="73" y2="21" class="b"/>${_db(75, 17, -30)}`,
  curlConcentre: `${_gnd}
    <rect x="28" y="58" width="46" height="5" rx="2" class="ef"/>
    ${_head(51, 15)}
    <line x1="51" y1="22" x2="53" y2="47" class="b"/>
    <line x1="53" y1="47" x2="35" y2="57" class="b"/><line x1="35" y1="57" x2="35" y2="84" class="b"/>
    <line x1="53" y1="47" x2="73" y2="57" class="b"/><line x1="73" y1="57" x2="73" y2="84" class="b"/>
    <line x1="53" y1="27" x2="67" y2="49" class="b"/><line x1="55" y1="30" x2="64" y2="45" class="r"/>
    <line x1="67" y1="49" x2="59" y2="31" class="b"/>
    <line x1="51" y1="27" x2="40" y2="50" class="b"/>${_db(58, 27, 20)}`,
  /* ----- Triceps ----- */
  pushdown: `${_gnd}
    <rect x="101" y="5" width="11" height="81" rx="2" class="ef"/><circle cx="104" cy="14" r="3.5" class="bf"/>
    <line x1="102" y1="14" x2="79" y2="42" class="c"/>
    ${_head(49, 14)}
    <line x1="49" y1="21" x2="53" y2="51" class="b"/><line x1="53" y1="51" x2="46" y2="85" class="b"/><line x1="53" y1="51" x2="61" y2="85" class="b"/>
    <line x1="49" y1="26" x2="57" y2="41" class="b"/><line x1="51" y1="28" x2="56" y2="39" class="r"/>
    <line x1="57" y1="41" x2="75" y2="45" class="b"/><rect x="67" y="42" width="19" height="4.5" rx="2" class="ef"/>`,
  extCable: `${_gnd}
    <line x1="59" y1="5" x2="97" y2="66" class="c"/><rect x="93" y="62" width="12" height="24" rx="2" class="ef"/>
    ${_head(55, 15)}
    <line x1="55" y1="22" x2="55" y2="51" class="b"/><line x1="55" y1="51" x2="48" y2="85" class="b"/><line x1="55" y1="51" x2="63" y2="85" class="b"/>
    <line x1="55" y1="24" x2="45" y2="12" class="b"/><line x1="53" y1="23" x2="46" y2="13" class="r"/>
    <line x1="45" y1="12" x2="57" y2="4" class="b"/>
    <line x1="55" y1="24" x2="67" y2="11" class="b"/><line x1="57" y1="23" x2="66" y2="12" class="r"/>
    <line x1="67" y1="11" x2="61" y2="3" class="b"/>`,
  skull: `${_gnd}
    <rect x="13" y="56" width="76" height="5" rx="2" class="ef"/>
    <line x1="20" y1="61" x2="20" y2="86" class="e"/><line x1="82" y1="61" x2="82" y2="86" class="e"/>
    ${_head(23, 49)}
    <line x1="29" y1="52" x2="60" y2="54" class="b"/>
    <line x1="60" y1="54" x2="76" y2="62" class="b"/><line x1="76" y1="62" x2="76" y2="81" class="b"/>
    <line x1="38" y1="50" x2="38" y2="35" class="b"/><line x1="38" y1="47" x2="38" y2="37" class="r"/>
    <line x1="38" y1="35" x2="50" y2="26" class="b"/>
    <line x1="40" y1="24" x2="66" y2="24" class="e"/>${_plt(43, 24, 13)}${_plt(63, 24, 13)}`,
  benchDips: `${_gnd}
    <rect x="5" y="49" width="35" height="5" rx="2" class="ef"/><line x1="9" y1="54" x2="9" y2="86" class="e"/>
    <rect x="79" y="57" width="36" height="5" rx="2" class="ef"/><line x1="110" y1="62" x2="110" y2="86" class="e"/>
    ${_head(45, 32)}
    <line x1="43" y1="39" x2="49" y2="61" class="b"/>
    <line x1="41" y1="44" x2="35" y2="50" class="b"/><line x1="41" y1="46" x2="36" y2="50" class="r"/>
    <line x1="49" y1="61" x2="83" y2="55" class="b"/>`,
  kickback: `${_gnd}${_head(37, 23)}
    <line x1="41" y1="28" x2="68" y2="46" class="b"/>
    <line x1="68" y1="46" x2="62" y2="85" class="b"/><line x1="68" y1="46" x2="78" y2="82" class="b"/>
    <line x1="44" y1="32" x2="42" y2="55" class="b"/>
    <line x1="44" y1="32" x2="58" y2="37" class="b"/><line x1="46" y1="33" x2="57" y2="37" class="r"/>
    <line x1="58" y1="37" x2="76" y2="33" class="b"/>${_db(79, 32, -55)}`,
  overheadDb: `${_gnd}${_head(60, 17)}
    <line x1="60" y1="24" x2="60" y2="52" class="b"/><line x1="60" y1="52" x2="52" y2="85" class="b"/><line x1="60" y1="52" x2="68" y2="85" class="b"/>
    <line x1="60" y1="26" x2="47" y2="13" class="b"/><line x1="58" y1="25" x2="49" y2="14" class="r"/>
    <line x1="60" y1="26" x2="73" y2="13" class="b"/><line x1="62" y1="25" x2="71" y2="14" class="r"/>
    <line x1="47" y1="13" x2="56" y2="6" class="b"/><line x1="73" y1="13" x2="64" y2="6" class="b"/>
    ${_db(60, 5, 90)}`,
  /* ----- Jambes ----- */
  legPress: `${_gnd}
    <rect x="84" y="12" width="7" height="38" rx="3" transform="rotate(16 87 31)" class="ef"/>
    <line x1="28" y1="68" x2="82" y2="28" class="e"/>
    <rect x="16" y="70" width="30" height="6" rx="3" class="ef"/><line x1="24" y1="70" x2="36" y2="50" class="e"/>
    ${_head(35, 42)}
    <line x1="39" y1="47" x2="53" y2="59" class="b"/>
    <line x1="53" y1="59" x2="75" y2="43" class="r"/>
    <line x1="75" y1="43" x2="85" y2="29" class="b"/>
    <line x1="41" y1="49" x2="29" y2="61" class="b"/>`,
  squat: `${_gnd}
    <line x1="25" y1="21" x2="95" y2="21" class="e"/>${_plt(29, 21, 21)}${_plt(91, 21, 21)}
    ${_head(60, 31)}
    <line x1="55" y1="38" x2="43" y2="24" class="b"/><line x1="65" y1="38" x2="77" y2="24" class="b"/>
    <line x1="60" y1="38" x2="60" y2="55" class="b"/>
    <line x1="60" y1="55" x2="40" y2="67" class="r"/><line x1="60" y1="55" x2="80" y2="67" class="r"/>
    <line x1="40" y1="67" x2="38" y2="85" class="b"/><line x1="80" y1="67" x2="82" y2="85" class="b"/>`,
  legCurl: `${_gnd}
    <rect x="28" y="58" width="42" height="5" rx="2" class="ef"/><rect x="88" y="48" width="8" height="38" rx="2" class="ef"/>
    <line x1="34" y1="63" x2="34" y2="86" class="e"/>
    ${_head(45, 19)}
    <line x1="45" y1="26" x2="45" y2="55" class="b"/>
    <line x1="45" y1="55" x2="71" y2="57" class="b"/><line x1="48" y1="59" x2="68" y2="60" class="r"/>
    <line x1="71" y1="57" x2="61" y2="75" class="b"/><circle cx="59" cy="78" r="5" class="ef"/>`,
  legExt: `${_gnd}
    <rect x="28" y="58" width="42" height="5" rx="2" class="ef"/><rect x="88" y="48" width="8" height="38" rx="2" class="ef"/>
    <line x1="34" y1="63" x2="34" y2="86" class="e"/>
    ${_head(45, 19)}
    <line x1="45" y1="26" x2="45" y2="55" class="b"/>
    <line x1="45" y1="55" x2="71" y2="57" class="b"/><line x1="48" y1="54" x2="68" y2="55" class="r"/>
    <line x1="71" y1="57" x2="93" y2="49" class="b"/><circle cx="96" cy="47" r="5" class="ef"/>`,
  lunges: `${_gnd}${_head(58, 13)}
    <line x1="58" y1="20" x2="58" y2="47" class="b"/>
    <line x1="58" y1="47" x2="42" y2="59" class="r"/><line x1="42" y1="59" x2="42" y2="85" class="b"/>
    <line x1="58" y1="47" x2="75" y2="65" class="b"/><line x1="75" y1="65" x2="80" y2="83" class="b"/>
    <line x1="58" y1="26" x2="46" y2="43" class="b"/><line x1="58" y1="26" x2="70" y2="43" class="b"/>
    ${_db(45, 49)}${_db(71, 49)}`,
  calf: `${_gnd}
    <line x1="26" y1="86" x2="26" y2="18" class="e"/><line x1="94" y1="86" x2="94" y2="18" class="e"/>
    <rect x="97" y="38" width="12" height="30" rx="2" class="ef"/>
    <rect x="42" y="23" width="13" height="5" rx="2" class="ef"/><rect x="65" y="23" width="13" height="5" rx="2" class="ef"/>
    <rect x="40" y="77" width="40" height="5" rx="2" class="ef"/>
    ${_head(60, 13)}
    <line x1="60" y1="20" x2="60" y2="50" class="b"/>
    <line x1="60" y1="50" x2="54" y2="70" class="b"/><line x1="60" y1="50" x2="66" y2="70" class="b"/>
    <line x1="55" y1="57" x2="54" y2="68" class="r"/><line x1="65" y1="57" x2="66" y2="68" class="r"/>
    <line x1="54" y1="70" x2="52" y2="77" class="b"/><line x1="66" y1="70" x2="64" y2="77" class="b"/>`,
  /* ----- Abdos ----- */
  crunchCable: `${_gnd}
    <rect x="103" y="5" width="11" height="81" rx="2" class="ef"/><circle cx="106" cy="14" r="3.5" class="bf"/>
    <line x1="104" y1="14" x2="82" y2="31" class="c"/>
    <line x1="42" y1="84" x2="60" y2="84" class="b"/><line x1="58" y1="84" x2="53" y2="63" class="b"/>
    <line x1="53" y1="63" x2="65" y2="44" class="b"/><line x1="57" y1="59" x2="66" y2="47" class="r"/>
    ${_head(71, 39)}
    <line x1="67" y1="45" x2="80" y2="33" class="b"/>`,
  legRaise: `
    <line x1="22" y1="12" x2="98" y2="12" class="e"/>${_head(60, 24)}
    <line x1="58" y1="33" x2="46" y2="13" class="b"/><line x1="62" y1="33" x2="74" y2="13" class="b"/>
    <line x1="60" y1="33" x2="60" y2="57" class="b"/><line x1="60" y1="46" x2="60" y2="57" class="r"/>
    <line x1="60" y1="57" x2="90" y2="52" class="b"/><line x1="60" y1="57" x2="88" y2="59" class="b"/>`,
  plank: `${_gnd}
    <line x1="36" y1="84" x2="53" y2="84" class="b"/><line x1="44" y1="61" x2="36" y2="84" class="b"/>
    ${_head(33, 56)}
    <line x1="40" y1="60" x2="95" y2="71" class="b"/>
    <line x1="57" y1="63" x2="74" y2="67" class="r"/>
    <line x1="95" y1="71" x2="100" y2="84" class="b"/>`,
  crunchFloor: `${_gnd}
    <line x1="62" y1="78" x2="41" y2="73" class="b"/>${_head(32, 68)}
    <line x1="45" y1="72" x2="59" y2="76" class="r"/>
    <line x1="42" y1="69" x2="57" y2="61" class="b"/>
    <line x1="62" y1="78" x2="76" y2="61" class="b"/><line x1="76" y1="61" x2="78" y2="80" class="b"/>`,
  abWheel: `${_gnd}
    <circle cx="29" cy="77" r="7" class="ef"/><circle cx="29" cy="77" r="2.5" fill="var(--bg)"/>
    <line x1="37" y1="68" x2="30" y2="75" class="b"/>
    ${_head(41, 59)}
    <line x1="37" y1="67" x2="73" y2="55" class="b"/><line x1="51" y1="61" x2="67" y2="56" class="r"/>
    <line x1="73" y1="55" x2="86" y2="66" class="b"/><line x1="86" y1="66" x2="89" y2="84" class="b"/>
    <line x1="89" y1="84" x2="77" y2="84" class="b"/>`
};

/* Correspondance exercice du catalogue → scène dédiée */
const EXERCISE_SCENE = {
  "Élévations latérales à la poulie": "lateralCable",
  "Élévations latérales aux haltères": "lateralDb",
  "Développé épaules aux haltères": "pressDb",
  "Développé épaules à la machine": "pressMachine",
  "Élévations frontales aux haltères": "frontRaise",
  "Oiseau aux haltères": "oiseauDb",
  "Oiseau à la poulie": "oiseauCable",
  "Face pull à la poulie": "facePull",
  "Tractions": "traction",
  "Tirage vertical à la poulie": "latPulldown",
  "Rowing à la barre": "rowBar",
  "Rowing aux haltères": "rowDb",
  "Tirage horizontal à la poulie": "rowCable",
  "Pull-over à la poulie": "pullover",
  "Rowing à la machine": "rowMachine",
  "Soulevé de terre jambes tendues": "deadliftDos",
  "Développé couché à la barre": "benchBar",
  "Développé couché aux haltères": "benchDb",
  "Développé incliné aux haltères": "benchIncline",
  "Écartés à la poulie": "flyCable",
  "Écartés aux haltères": "flyDb",
  "Dips": "dips",
  "Pompes": "pushup",
  "Curl biceps à la poulie": "curlCable",
  "Curl incliné aux haltères": "curlIncline",
  "Curl à la barre": "curlBar",
  "Curl marteau aux haltères": "curlDb",
  "Curl au pupitre à la machine": "curlPreacher",
  "Curl concentré aux haltères": "curlConcentre",
  "Triceps à la poulie (barre)": "pushdown",
  "Extension verticale à la poulie": "extCable",
  "Barre au front": "skull",
  "Dips entre bancs": "benchDips",
  "Kickback aux haltères": "kickback",
  "Extension au-dessus de la tête aux haltères": "overheadDb",
  "Presse à cuisses": "legPress",
  "Squat à la barre": "squat",
  "Leg curl à la machine": "legCurl",
  "Leg extension à la machine": "legExt",
  "Fentes aux haltères": "lunges",
  "Mollets à la machine": "calf",
  "Soulevé de terre roumain": "deadliftJambes",
  "Crunch à la poulie": "crunchCable",
  "Relevés de jambes suspendus": "legRaise",
  "Gainage": "plank",
  "Crunch au sol": "crunchFloor",
  "Roue abdominale": "abWheel"
};

/* Scène générique (exercices personnalisés) : silhouette debout,
   zone du groupe musculaire en rouge, matériel selon l'équipement. */
const GENERIC_RED = {
  "Épaules": '<circle cx="49" cy="25" r="5" class="rf"/><circle cx="71" cy="25" r="5" class="rf"/>',
  "Dos": '<rect x="53" y="22" width="14" height="26" rx="6" class="rf"/>',
  "Pectoraux": '<rect x="51" y="24" width="18" height="10" rx="5" class="rf"/>',
  "Biceps": '<line x1="57" y1="28" x2="48" y2="43" class="r"/><line x1="63" y1="28" x2="72" y2="43" class="r"/>',
  "Triceps": '<line x1="55" y1="27" x2="44" y2="42" class="r"/><line x1="65" y1="27" x2="76" y2="42" class="r"/>',
  "Jambes": '<rect x="45" y="53" width="9" height="26" rx="4" class="rf"/><rect x="66" y="53" width="9" height="26" rx="4" class="rf"/>',
  "Abdos": '<rect x="54" y="35" width="12" height="15" rx="4" class="rf"/>'
};
function genericScene(e) {
  const muscle = (e && e.muscle) || "Abdos";
  const equip = (e && e.equipment) || "";
  let extra = "";
  if (equip === "Haltères") extra = _db(42, 54) + _db(78, 54);
  else if (equip === "Barre") extra = `<line x1="34" y1="56" x2="86" y2="56" class="e"/>${_plt(37, 56, 13)}${_plt(83, 56, 13)}`;
  else if (equip === "Poulie") extra = `<rect x="103" y="6" width="10" height="80" rx="2" class="ef"/><line x1="104" y1="14" x2="79" y2="48" class="c"/>`;
  else if (equip === "Machine") extra = `<rect x="13" y="6" width="94" height="80" rx="8" class="e"/>`;
  else if (equip === "Accessoire") extra = `<circle cx="60" cy="79" r="6" class="ef"/>`;
  return `${_gnd}${extra}${_head(60, 12)}
    <line x1="60" y1="19" x2="60" y2="49" class="b"/>
    <line x1="60" y1="25" x2="44" y2="49" class="b"/><line x1="60" y1="25" x2="76" y2="49" class="b"/>
    <line x1="60" y1="49" x2="52" y2="85" class="b"/><line x1="60" y1="49" x2="68" y2="85" class="b"/>
    ${GENERIC_RED[muscle] || GENERIC_RED["Abdos"]}`;
}

/* Rend la scène de l'exercice à la largeur demandée (hauteur
   proportionnelle, ratio 120:92). Repli générique si inconnu. */
function exerciseSVG(e, size = 72) {
  const key = e && EXERCISE_SCENE[e.name];
  const scene = (key && SCENES[key]) || genericScene(e);
  return `<svg class="scene" width="${size}" height="${Math.round(size * 92 / 120)}" viewBox="0 0 120 92" role="img" aria-label="${e ? esc(e.name) : "Exercice"}">${scene}</svg>`;
}

/* ---------- Données initiales (seed) ---------- */
const E = (name, muscle, equipment, kind) => ({ name, muscle, equipment, kind });
const SEED_EXERCISES = [
  E("Élévations latérales à la poulie", "Épaules", "Poulie", "isolation"),
  E("Élévations latérales aux haltères", "Épaules", "Haltères", "isolation"),
  E("Développé épaules aux haltères", "Épaules", "Haltères", "compose"),
  E("Développé épaules à la machine", "Épaules", "Machine", "compose"),
  E("Élévations frontales aux haltères", "Épaules", "Haltères", "isolation"),
  E("Oiseau aux haltères", "Épaules", "Haltères", "isolation"),
  E("Oiseau à la poulie", "Épaules", "Poulie", "isolation"),
  E("Face pull à la poulie", "Épaules", "Poulie", "isolation"),
  E("Tractions", "Dos", "Poids du corps", "compose"),
  E("Tirage vertical à la poulie", "Dos", "Poulie", "compose"),
  E("Rowing à la barre", "Dos", "Barre", "compose"),
  E("Rowing aux haltères", "Dos", "Haltères", "compose"),
  E("Tirage horizontal à la poulie", "Dos", "Poulie", "compose"),
  E("Pull-over à la poulie", "Dos", "Poulie", "isolation"),
  E("Rowing à la machine", "Dos", "Machine", "compose"),
  E("Soulevé de terre jambes tendues", "Dos", "Barre", "compose"),
  E("Développé couché à la barre", "Pectoraux", "Barre", "compose"),
  E("Développé couché aux haltères", "Pectoraux", "Haltères", "compose"),
  E("Développé incliné aux haltères", "Pectoraux", "Haltères", "compose"),
  E("Écartés à la poulie", "Pectoraux", "Poulie", "isolation"),
  E("Écartés aux haltères", "Pectoraux", "Haltères", "isolation"),
  E("Dips", "Pectoraux", "Poids du corps", "compose"),
  E("Pompes", "Pectoraux", "Poids du corps", "compose"),
  E("Curl biceps à la poulie", "Biceps", "Poulie", "isolation"),
  E("Curl incliné aux haltères", "Biceps", "Haltères", "isolation"),
  E("Curl à la barre", "Biceps", "Barre", "isolation"),
  E("Curl marteau aux haltères", "Biceps", "Haltères", "isolation"),
  E("Curl au pupitre à la machine", "Biceps", "Machine", "isolation"),
  E("Curl concentré aux haltères", "Biceps", "Haltères", "isolation"),
  E("Triceps à la poulie (barre)", "Triceps", "Poulie", "isolation"),
  E("Extension verticale à la poulie", "Triceps", "Poulie", "isolation"),
  E("Barre au front", "Triceps", "Barre", "isolation"),
  E("Dips entre bancs", "Triceps", "Poids du corps", "compose"),
  E("Kickback aux haltères", "Triceps", "Haltères", "isolation"),
  E("Extension au-dessus de la tête aux haltères", "Triceps", "Haltères", "isolation"),
  E("Presse à cuisses", "Jambes", "Machine", "jambes"),
  E("Squat à la barre", "Jambes", "Barre", "jambes"),
  E("Leg curl à la machine", "Jambes", "Machine", "jambes"),
  E("Leg extension à la machine", "Jambes", "Machine", "jambes"),
  E("Fentes aux haltères", "Jambes", "Haltères", "jambes"),
  E("Mollets à la machine", "Jambes", "Machine", "jambes"),
  E("Soulevé de terre roumain", "Jambes", "Barre", "jambes"),
  E("Crunch à la poulie", "Abdos", "Poulie", "isolation"),
  E("Relevés de jambes suspendus", "Abdos", "Poids du corps", "isolation"),
  E("Gainage", "Abdos", "Poids du corps", "isolation"),
  E("Crunch au sol", "Abdos", "Poids du corps", "isolation"),
  E("Roue abdominale", "Abdos", "Accessoire", "isolation")
];
/* Séances modèles : [nom exercice, séries, reps min, reps max, repos (s)] */
const SEED_SESSIONS = [
  { name: "Épaules + Bras", items: [
    ["Élévations latérales à la poulie", 4, 12, 20, 60],
    ["Développé épaules aux haltères", 3, 8, 12, 90],
    ["Élévations frontales aux haltères", 3, 12, 15, 60],
    ["Triceps à la poulie (barre)", 3, 10, 15, 60],
    ["Extension verticale à la poulie", 3, 10, 15, 60],
    ["Curl incliné aux haltères", 3, 8, 12, 60],
    ["Face pull à la poulie", 3, 12, 20, 60]] },
  { name: "Dos + Pecs", items: [
    ["Tractions", 4, 6, 10, 120],
    ["Rowing à la barre", 3, 8, 12, 90],
    ["Tirage horizontal à la poulie", 3, 10, 15, 60],
    ["Pull-over à la poulie", 2, 12, 15, 60],
    ["Développé couché aux haltères", 3, 8, 12, 90],
    ["Écartés à la poulie", 2, 12, 15, 60]] },
  { name: "Full Body hybride", items: [
    ["Presse à cuisses", 3, 10, 15, 90],
    ["Leg curl à la machine", 2, 12, 15, 60],
    ["Leg extension à la machine", 2, 12, 15, 60],
    ["Élévations latérales aux haltères", 3, 12, 20, 60],
    ["Tirage vertical à la poulie", 3, 10, 12, 90],
    ["Curl biceps à la poulie", 2, 10, 15, 60],
    ["Triceps à la poulie (barre)", 2, 10, 15, 60],
    ["Gainage", 3, 40, 60, 60]] }
];
function seedState() {
  const exercises = SEED_EXERCISES.map((e) => ({ id: uid(), favorite: false, custom: false, ...e }));
  const byName = Object.fromEntries(exercises.map((e) => [e.name, e]));
  const block = { id: uid(), number: 1, name: "Bloc 1", startsOn: fmtDate(new Date()), endsOn: null, archived: false };
  const sessions = [], sessionExercises = [];
  SEED_SESSIONS.forEach((s, si) => {
    const ses = { id: uid(), blockId: block.id, name: s.name, sortOrder: si };
    sessions.push(ses);
    s.items.forEach((it, i) => sessionExercises.push({
      id: uid(), sessionId: ses.id, exerciseId: byName[it[0]].id, sortOrder: i,
      sets: it[1], repMin: it[2], repMax: it[3], restSec: it[4]
    }));
  });
  return { exercises, blocks: [block], sessions, sessionExercises, weekPlans: {},
           workouts: [], recents: [], settings: { theme: "auto" }, activeBlockId: block.id };
}

/* ---------- Couche données ---------- */
const LS_KEY = "muscu2027.autonome.v1";
const CFG = window.MUSCU_CONFIG || {};
const SUPABASE_OK = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
let sb = null, sbUser = null;
if (SUPABASE_OK) sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

let state = null;
let saveTimer = null;

function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* stockage plein : silencieux */ } }
function loadLocal() {
  try { const raw = localStorage.getItem(LS_KEY); if (raw) return JSON.parse(raw); } catch (e) {}
  return null;
}
/* Conversion état <-> lignes SQL */
function rowsOf(s) {
  return {
    exercises: s.exercises.map((e) => ({ id: e.id, name: e.name, muscle: e.muscle, equipment: e.equipment, kind: e.kind, custom: !!e.custom, favorite: !!e.favorite })),
    blocks: s.blocks.map((b) => ({ id: b.id, number: b.number, name: b.name, starts_on: b.startsOn, ends_on: b.endsOn, archived: !!b.archived })),
    sessions: s.sessions.map((x) => ({ id: x.id, block_id: x.blockId, name: x.name, sort_order: x.sortOrder })),
    session_exercises: s.sessionExercises.map((x) => ({ id: x.id, session_id: x.sessionId, exercise_id: x.exerciseId, sort_order: x.sortOrder, sets: x.sets, rep_min: x.repMin, rep_max: x.repMax, rest_sec: x.restSec })),
    week_plans: Object.entries(s.weekPlans).map(([k, days]) => ({ id: k, week_key: k, days })),
    workouts: s.workouts.map((w) => ({ id: w.id, session_id: w.sessionId, session_name: w.sessionName, date: w.date, finished: !!w.finished })),
    workout_sets: s.workouts.flatMap((w) => w.sets.map((t) => ({
      id: t.id, workout_id: w.id, exercise_id: t.exerciseId, exercise_name: t.exerciseName,
      sort_order: t.sortOrder, set_index: t.setIndex, target_min: t.targetMin, target_max: t.targetMax,
      rest_sec: t.restSec, load_kg: t.loadKg, reps: t.reps, done: !!t.done, removed_today: !!t.removedToday }))),
    settings: [{ user_id: sbUser?.id, theme: s.settings.theme || "auto", data: {} }]
  };
}
function stateFromRows(r) {
  const setsByWorkout = {};
  (r.workout_sets || []).forEach((t) => {
    (setsByWorkout[t.workout_id] ||= []).push({
      id: t.id, exerciseId: t.exercise_id, exerciseName: t.exercise_name, sortOrder: t.sort_order,
      setIndex: t.set_index, targetMin: t.target_min, targetMax: t.target_max, restSec: t.rest_sec,
      loadKg: t.load_kg, reps: t.reps, done: t.done, removedToday: t.removed_today, todayOnly: false });
  });
  return {
    exercises: (r.exercises || []).map((e) => ({ id: e.id, name: e.name, muscle: e.muscle, equipment: e.equipment, kind: e.kind, custom: e.custom, favorite: e.favorite })),
    blocks: (r.blocks || []).map((b) => ({ id: b.id, number: b.number, name: b.name, startsOn: b.starts_on, endsOn: b.ends_on, archived: b.archived })),
    sessions: (r.sessions || []).map((x) => ({ id: x.id, blockId: x.block_id, name: x.name, sortOrder: x.sort_order })),
    sessionExercises: (r.session_exercises || []).map((x) => ({ id: x.id, sessionId: x.session_id, exerciseId: x.exercise_id, sortOrder: x.sort_order, sets: x.sets, repMin: x.rep_min, repMax: x.rep_max, restSec: x.rest_sec })),
    weekPlans: Object.fromEntries((r.week_plans || []).map((w) => [w.week_key, w.days || []])),
    workouts: (r.workouts || []).map((w) => ({ id: w.id, sessionId: w.session_id, sessionName: w.session_name, date: w.date, finished: w.finished, sets: (setsByWorkout[w.id] || []).sort((a, b) => a.sortOrder - b.sortOrder || a.setIndex - b.setIndex) })),
    recents: [], settings: { theme: (r.settings && r.settings[0] && r.settings[0].theme) || "auto" },
    activeBlockId: null
  };
}
async function sbLoadAll() {
  const tables = ["exercises", "blocks", "sessions", "session_exercises", "week_plans", "workouts", "workout_sets", "settings"];
  const out = {};
  for (const t of tables) {
    const { data, error } = await sb.from(t).select("*");
    if (error) throw error;
    out[t] = data;
  }
  return out;
}
async function sbSyncAll() {
  if (!sb || !sbUser) return;
  const r = rowsOf(state);
  for (const t of ["exercises", "blocks", "sessions", "session_exercises", "week_plans", "workouts", "workout_sets", "settings"]) {
    if (r[t].length) { const { error } = await sb.from(t).upsert(r[t]); if (error) console.warn("Sync", t, error.message); }
  }
}
async function sbDelete(table, id) { if (sb && sbUser) { try { await sb.from(table).delete().eq("id", id); } catch (e) {} } }
function save() {
  saveLocal();
  if (sb && sbUser) { clearTimeout(saveTimer); saveTimer = setTimeout(() => sbSyncAll().catch((e) => console.warn(e)), 600); }
}

/* ---------- Accès pratiques à l'état ---------- */
const exoById = (id) => state.exercises.find((e) => e.id === id);
const sesById = (id) => state.sessions.find((s) => s.id === id);
function sessionItems(sessionId) {
  return state.sessionExercises.filter((x) => x.sessionId === sessionId).sort((a, b) => a.sortOrder - b.sortOrder);
}
function activeBlock() {
  return state.blocks.find((b) => b.id === state.activeBlockId) || state.blocks.filter((b) => !b.archived).slice(-1)[0] || state.blocks[0];
}
function blockSessions(blockId) { return state.sessions.filter((s) => s.blockId === blockId).sort((a, b) => a.sortOrder - b.sortOrder); }
/* Groupes d'exercices d'une séance réalisée (ordre + séries) */
function workoutGroups(w) {
  const map = new Map();
  [...w.sets].sort((a, b) => a.sortOrder - b.sortOrder || a.setIndex - b.setIndex).forEach((t) => {
    const k = t.sortOrder + "|" + t.exerciseId;
    if (!map.has(k)) map.set(k, { key: k, sortOrder: t.sortOrder, exerciseId: t.exerciseId, name: t.exerciseName, sets: [], removedToday: false, todayOnly: false });
    const g = map.get(k); g.sets.push(t); g.removedToday = g.removedToday || !!t.removedToday; g.todayOnly = g.todayOnly || !!t.todayOnly;
  });
  return [...map.values()];
}
function workoutCounts(w) {
  const visible = w.sets.filter((t) => !t.removedToday);
  return { done: visible.filter((t) => t.done).length, total: visible.length };
}
function workoutCounted(w) { const c = workoutCounts(w); return c.total > 0 && c.done >= Math.ceil(c.total / 2); }
/* Historique des séries validées pour un exercice (plus récent d'abord) */
function historyFor(exerciseId) {
  const out = [];
  state.workouts.forEach((w) => w.sets.forEach((t) => {
    if (t.exerciseId === exerciseId && t.done) out.push({ date: w.date, workoutId: w.id, loadKg: t.loadKg, reps: t.reps, sessionName: w.sessionName });
  }));
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}
/* Progression automatique : suggestion de charge pour la prochaine fois */
function suggestLoad(exercise) {
  const sessions = {};
  state.workouts.filter((w) => w.finished).forEach((w) => {
    const mine = w.sets.filter((t) => t.exerciseId === exercise.id && t.done && t.loadKg != null);
    if (mine.length) (sessions[w.date] ||= []).push(...mine);
  });
  const dates = Object.keys(sessions).sort().reverse();
  if (!dates.length) return null;
  const last = sessions[dates[0]];
  const load = Math.max(...last.map((t) => t.loadKg));
  const inc = exercise.kind === "jambes" ? 5 : exercise.kind === "compose" ? 2.5 : 1;
  const topHit = last.every((t) => t.reps >= t.targetMax);
  if (topHit) return { load: load + inc, note: `Haut de fourchette atteint partout → +${inc} kg` };
  const fails = dates.slice(0, 2).filter((d) => sessions[d].every((t) => t.reps < t.targetMin)).length;
  if (dates.length >= 2 && fails === 2) return { load: Math.max(0, Math.round((load * 0.95) * 2) / 2), note: "Deux séances sous la fourchette → légère baisse" };
  return { load, note: "Même charge, vise +1 rep" };
}
function touchRecent(exerciseId) {
  state.recents = [exerciseId, ...state.recents.filter((x) => x !== exerciseId)].slice(0, 8);
}

/* ---------- Interface ---------- */
const ui = {
  tab: "semaine", weekOffset: 0, selectedSessionId: null,
  calYear: new Date().getFullYear(), calMonth: new Date().getMonth(), calDay: null,
  workoutId: null, exoIdx: 0, showList: false,
  biblioMuscle: "Tous", biblioEquip: "Tous", biblioSearch: "", biblioFav: false,
  editSessionId: null, progresExo: null, timer: null, timerLeft: 0
};
function applyTheme() {
  const t = state.settings.theme || "auto";
  const dark = t === "sombre" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
function openModal(title, html) {
  $("#modal-title").textContent = title; $("#modal-body").innerHTML = html; $("#modal-backdrop").hidden = false;
}
function closeModal() { $("#modal-backdrop").hidden = true; }
$("#modal-close").addEventListener("click", closeModal);
$("#modal-backdrop").addEventListener("click", (e) => { if (e.target.id === "modal-backdrop") closeModal(); });
function confirmBox(title, text, okLabel) {
  return new Promise((res) => {
    openModal(title, `<p>${text}</p><div class="row" style="margin-top:14px">
      <button class="btn grow" id="cf-no">Annuler</button>
      <button class="btn btn-primary grow" id="cf-yes">${okLabel}</button></div>`);
    $("#cf-no").onclick = () => { closeModal(); res(false); };
    $("#cf-yes").onclick = () => { closeModal(); res(true); };
  });
}
function render() {
  applyTheme();
  $("#mode-badge").textContent = sb && sbUser ? "☁ Supabase" : "Mode local";
  $$("#tabbar .tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === ui.tab));
  const v = $("#view");
  if (ui.workoutId) { renderWorkout(v); return; }
  if (ui.tab === "semaine") renderSemaine(v);
  else if (ui.tab === "seances") renderSeances(v);
  else if (ui.tab === "biblio") renderBiblio(v);
  else if (ui.tab === "progres") renderProgres(v);
}
$$("#tabbar .tab").forEach((b) => b.addEventListener("click", () => { ui.tab = b.dataset.tab; ui.workoutId = null; render(); window.scrollTo(0, 0); }));

/* ---------- Onglet SEMAINE ---------- */
function yearStats(year) {
  const ws = state.workouts.filter((w) => w.finished && parseDate(w.date).getFullYear() === year);
  const counted = ws.filter(workoutCounted);
  const weeks = new Set(counted.map((w) => weekKeyOf(w.date)));
  return { sessions: counted.length, weeks: weeks.size };
}
function renderSemaine(v) {
  const today = new Date(); const monday = mondayOf(addDays(today, ui.weekOffset * 7));
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const wk = weekKeyOf(fmtDate(monday));
  const chosen = state.weekPlans[wk] || [];
  const thisWeek = days.map(fmtDate);
  const doneThisWeek = state.workouts.filter((w) => w.finished && thisWeek.includes(w.date) && workoutCounted(w)).length;
  const pct = Math.min(100, doneThisWeek / 3 * 100);
  const C = 2 * Math.PI * 54;
  const block = activeBlock(); const sessions = block ? blockSessions(block.id) : [];
  if (!ui.selectedSessionId || !sessions.some((s) => s.id === ui.selectedSessionId)) {
    // Rotation : séance suivant la dernière réalisée, sans l'imposer
    let idx = 0;
    const lastW = [...state.workouts].filter((w) => w.finished).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (lastW) { const li = sessions.findIndex((s) => s.id === lastW.sessionId); if (li >= 0) idx = (li + 1) % sessions.length; }
    ui.selectedSessionId = sessions[idx]?.id || null;
  }
  const sel = sesById(ui.selectedSessionId);
  const selItems = sel ? sessionItems(sel.id) : [];
  v.innerHTML = `
  <div class="row between"><div><h1>Cette semaine</h1>
    <p class="muted" style="margin:0">${block ? esc(block.name) : ""} · Choisis tes jours et la séance que tu veux faire.</p></div>
    <div class="row"><button class="icon-btn" id="wk-prev" aria-label="Semaine précédente">‹</button>
    <button class="icon-btn" id="wk-next" aria-label="Semaine suivante">›</button></div></div>
  <div class="card"><div class="ring-wrap">
    <div class="ring"><svg width="132" height="132"><circle class="ring-bg" cx="66" cy="66" r="54" fill="none" stroke-width="12"/>
      <circle class="ring-fg" cx="66" cy="66" r="54" fill="none" stroke-width="12" stroke-linecap="round"
        stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg>
      <div class="ring-center"><span class="big">${doneThisWeek}<span class="muted">/3</span></span><span class="lbl">séances cette semaine</span></div></div>
    <div class="grow"><h2 style="margin-top:0">${doneThisWeek >= 3 ? "Semaine validée, beau travail." : "Trois séances à placer cette semaine, aux jours que tu choisis."}</h2>
    <p class="muted">${fmtDate(monday) === fmtDate(mondayOf(today)) ? "Semaine en cours" : "Semaine du " + monday.getDate() + " " + MOIS[monday.getMonth()]}</p></div>
  </div></div>
  <div class="card"><div class="row between"><h2 style="margin:0">Jours de la semaine</h2>
    <button class="btn" id="btn-cal">📅 Calendrier du mois</button></div>
    <p class="muted small">Touche les jours où tu feras ta muscu (3 maximum). Basket le mardi et le jeudi.</p>
    <div class="chips">${days.map((d, i) => {
      const ds = fmtDate(d); const isBasket = [2, 4].includes(d.getDay());
      return `<button class="chip ${chosen.includes(ds) ? "selected" : ""}" data-day="${ds}">${JOURS[i]} ${d.getDate()}${isBasket ? " 🏀" : ""}</button>`;
    }).join("")}</div></div>
  <div class="card"><h2 style="margin-top:0">Quelle séance aujourd'hui ?</h2>
    ${sessions.map((s) => { const items = sessionItems(s.id); const total = items.reduce((a, x) => a + x.sets, 0);
      return `<div class="exo-row"><div class="grow"><div class="exo-name">${esc(s.name)} ${s.id === ui.selectedSessionId && sessions.length > 1 ? '<span class="badge">Prochaine</span>' : ""}</div>
      <div class="exo-meta">${items.length} exercices · ${total} séries</div></div>
      <button class="btn ${s.id === ui.selectedSessionId ? "btn-primary" : ""}" data-select-session="${s.id}">${s.id === ui.selectedSessionId ? "Sélectionnée" : "Choisir"}</button></div>`; }).join("") || '<p class="muted">Aucune séance dans le bloc actif. Crée-en une dans l\'onglet Séances.</p>'}
    ${sel ? `<div style="margin-top:10px"><h3>Aperçu — ${esc(sel.name)}</h3>
      ${selItems.map((it) => { const e = exoById(it.exerciseId); return e ? `<div class="exo-row"><div class="exo-thumb" style="color:var(--text)">${exerciseSVG(e, 84)}</div><div class="grow"><div class="exo-name">${esc(e.name)}</div><div class="exo-meta">${e.muscle} · ${it.sets} × ${it.repMin}–${it.repMax} · repos ${it.restSec >= 60 ? (it.restSec / 60) + " min" : it.restSec + " s"}</div></div></div>` : ""; }).join("")}
      <button class="btn btn-primary btn-block" id="btn-start" style="margin-top:12px">▶ Lancer la séance</button></div>` : ""}
  </div>`;
  $("#wk-prev").onclick = () => { ui.weekOffset--; render(); };
  $("#wk-next").onclick = () => { ui.weekOffset++; render(); };
  $$("[data-day]").forEach((b) => b.onclick = () => {
    const ds = b.dataset.day; const arr = state.weekPlans[wk] || [];
    state.weekPlans[wk] = arr.includes(ds) ? arr.filter((x) => x !== ds) : (arr.length >= 3 ? (toast("3 jours maximum par semaine"), arr) : [...arr, ds]);
    save(); render();
  });
  $$("[data-select-session]").forEach((b) => b.onclick = () => { ui.selectedSessionId = b.dataset.selectSession; render(); });
  $("#btn-cal").onclick = () => { ui.calYear = today.getFullYear(); ui.calMonth = today.getMonth(); ui.calDay = null; renderCalendar(); };
  const st = $("#btn-start"); if (st) st.onclick = () => startWorkout(sel);
}
/* ---------- Calendrier mensuel (plein écran dans une modale) ---------- */
function renderCalendar() {
  const y = ui.calYear, m = ui.calMonth;
  const first = new Date(y, m, 1); const startDow = (first.getDay() + 6) % 7;
  const nbDays = new Date(y, m + 1, 0).getDate();
  const stats = yearStats(y);
  const byDate = {};
  state.workouts.filter((w) => w.finished).forEach((w) => { (byDate[w.date] ||= []).push(w); });
  let cells = JOURS.map((j) => `<div class="cal-dow">${j}</div>`).join("");
  for (let i = 0; i < startDow; i++) cells += `<div class="cal-day empty"></div>`;
  for (let d = 1; d <= nbDays; d++) {
    const ds = fmtDate(new Date(y, m, d)); const ws = byDate[ds] || [];
    const cls = ws.some(workoutCounted) ? "done" : ws.length ? "partial" : "";
    const isToday = ds === fmtDate(new Date());
    const isBasket = [2, 4].includes(new Date(y, m, d).getDay());
    cells += `<button class="cal-day ${cls} ${isToday ? "today" : ""} ${isBasket ? "basket" : ""}" data-cal-day="${ds}">${d}</button>`;
  }
  const pctYear = Math.min(100, stats.sessions / 156 * 100);
  let detail = "";
  if (ui.calDay) {
    const ws = byDate[ui.calDay] || [];
    detail = `<div class="card flat" style="margin-top:12px"><h3 style="margin-top:0">Récap — ${esc(ui.calDay.split("-").reverse().join("/"))}</h3>` +
      (ws.length ? ws.map((w) => { const c = workoutCounts(w); return `<p><strong>${esc(w.sessionName)}</strong> · ${c.done}/${c.total} séries · <span class="badge">${workoutCounted(w) ? "Validée" : "Partielle"}</span><br><span class="muted small">${workoutGroups(w).filter((g) => !g.removedToday).map((g) => esc(g.name)).join(" · ")}</span></p>`; }).join("")
        : `<p class="muted">Aucune séance validée ce jour-là.</p>`) +
      ([2, 4].includes(parseDate(ui.calDay).getDay()) ? `<p class="muted small">🏀 Basket ce jour-là.</p>` : "") + `</div>`;
  }
  openModal(`Calendrier — ${MOIS[m]} ${y}`, `
    <div class="card flat" style="margin-bottom:12px"><h3 style="margin-top:0">Objectif ${y}</h3>
      <p style="margin:.2em 0"><strong>${stats.sessions}</strong> / 156 séances · <strong>${stats.weeks}</strong> semaines validées</p>
      <div class="progressbar"><div style="width:${pctYear}%"></div></div></div>
    <div class="row between" style="margin-bottom:8px">
      <button class="icon-btn" id="cal-prev" aria-label="Mois précédent">‹</button>
      <strong>${MOIS[m]} ${y}</strong>
      <button class="icon-btn" id="cal-next" aria-label="Mois suivant">›</button></div>
    <div class="cal-grid">${cells}</div>
    <p class="muted small" style="margin-top:8px">Rouge = séance validée · teinte claire = partielle · souligné = basket (mar. / jeu.) · bordure = aujourd'hui.</p>
    <button class="btn btn-block" id="cal-today">Revenir à ce mois-ci</button>
    <div id="cal-detail">${detail}</div>`);
  $("#cal-prev").onclick = () => { ui.calMonth--; if (ui.calMonth < 0) { ui.calMonth = 11; ui.calYear--; } renderCalendar(); };
  $("#cal-next").onclick = () => { ui.calMonth++; if (ui.calMonth > 11) { ui.calMonth = 0; ui.calYear++; } renderCalendar(); };
  $("#cal-today").onclick = () => { const t = new Date(); ui.calYear = t.getFullYear(); ui.calMonth = t.getMonth(); renderCalendar(); };
  $$("[data-cal-day]").forEach((b) => b.onclick = () => { ui.calDay = b.dataset.calDay; renderCalendar(); });
}

/* ---------- Séance guidée ---------- */
function startWorkout(session) {
  if (!session) return;
  const today = fmtDate(new Date());
  let w = state.workouts.find((x) => !x.finished && x.date === today);
  if (!w || w.sessionId !== session.id) {
    w = { id: uid(), sessionId: session.id, sessionName: session.name, date: today, finished: false, sets: [] };
    sessionItems(session.id).forEach((it, gi) => {
      const e = exoById(it.exerciseId); if (!e) return;
      const sug = suggestLoad(e);
      for (let i = 0; i < it.sets; i++) w.sets.push({
        id: uid(), exerciseId: e.id, exerciseName: e.name, sortOrder: gi, setIndex: i,
        targetMin: it.repMin, targetMax: it.repMax, restSec: it.restSec,
        loadKg: sug ? sug.load : null, reps: null, done: false, removedToday: false, todayOnly: false });
    });
    state.workouts.push(w);
  }
  ui.workoutId = w.id; ui.exoIdx = 0; ui.showList = false; save(); render(); window.scrollTo(0, 0);
}
const currentWorkout = () => state.workouts.find((w) => w.id === ui.workoutId);
function stopTimer() { if (ui.timer) { clearInterval(ui.timer); ui.timer = null; } }
function startTimer(sec) {
  stopTimer(); ui.timerLeft = sec;
  const box = $("#timer-box"); if (!box) return;
  box.hidden = false;
  const tick = () => { const el = $("#timer-left"); if (!el) { stopTimer(); return; }
    el.textContent = Math.floor(ui.timerLeft / 60) + ":" + String(ui.timerLeft % 60).padStart(2, "0");
    if (ui.timerLeft <= 0) { stopTimer(); toast("Repos terminé — à toi !"); if (navigator.vibrate) navigator.vibrate(200); } ui.timerLeft--; };
  tick(); ui.timer = setInterval(tick, 1000);
}
function syncModelOrder(w) {
  /* Enregistre par défaut le nouvel ordre dans le modèle de séance.
     Les exercices « juste aujourd'hui » sont ignorés ; ceux retirés
     pour la journée gardent leur ordre relatif (ils sont dans la liste). */
  if (!w.sessionId) return;
  const order = workoutGroups(w).filter((g) => !g.todayOnly).map((g) => g.exerciseId);
  const items = state.sessionExercises.filter((x) => x.sessionId === w.sessionId);
  const inModel = items.filter((x) => order.includes(x.exerciseId)).sort((a, b) => order.indexOf(a.exerciseId) - order.indexOf(b.exerciseId));
  const others = items.filter((x) => !order.includes(x.exerciseId));
  [...inModel, ...others].forEach((x, i) => x.sortOrder = i);
}
function moveGroup(w, groupKey, dir) {
  const groups = workoutGroups(w);
  const i = groups.findIndex((g) => g.key === groupKey); const j = i + dir;
  if (i < 0 || j < 0 || j >= groups.length) return;
  [groups[i], groups[j]] = [groups[j], groups[i]];
  groups.forEach((g, idx) => g.sets.forEach((t) => t.sortOrder = idx));
  if (ui.exoIdx === i) ui.exoIdx = j; else if (ui.exoIdx === j) ui.exoIdx = i;
  syncModelOrder(w); save();
}
function renumberGroup(w) { workoutGroups(w).forEach((g, idx) => { g.sets.forEach((t) => t.sortOrder = idx); g.sets.sort((a, b) => a.setIndex - b.setIndex).forEach((t, i) => t.setIndex = i); }); }

function renderWorkout(v) {
  const w = currentWorkout(); if (!w) { ui.workoutId = null; renderSemaine(v); return; }
  const groups = workoutGroups(w); const visible = groups.filter((g) => !g.removedToday);
  const c = workoutCounts(w);
  if (ui.exoIdx >= visible.length) ui.exoIdx = Math.max(0, visible.length - 1);
  const head = `<div class="row between"><button class="icon-btn" id="w-back" aria-label="Retour">‹</button>
    <div class="grow" style="text-align:center"><strong>${esc(w.sessionName)}</strong><div class="exo-meta">${visible.length} exercices · ${c.done}/${c.total} séries</div></div>
    <button class="btn" id="w-toggle-list">${ui.showList ? "Détail" : "☰ Liste"}</button>
    <button class="icon-btn" id="w-abandon" aria-label="Abandonner" title="Abandonner la séance">🗑</button></div>`;
  let body = "";
  if (ui.showList) {
    body = visible.map((g, gi) => { const e = exoById(g.exerciseId); const done = g.sets.filter((t) => t.done).length;
      return `<div class="card flat" style="margin-bottom:8px"><div class="exo-row" style="border:none;padding:0">
      <div class="exo-thumb" style="color:var(--text)">${e ? exerciseSVG(e, 84) : ""}</div>
      <div class="grow" data-open-group="${gi}"><div class="exo-name">${esc(g.name)} ${done === g.sets.length ? "✓" : ""}</div>
      <div class="exo-meta">${e ? esc(e.muscle) : ""} · ${g.sets.length} × ${g.sets[0].targetMin}–${g.sets[0].targetMax} · repos ${g.sets[0].restSec >= 60 ? (g.sets[0].restSec / 60) + " min" : g.sets[0].restSec + " s"}</div>
      <div class="exo-meta">${done}/${g.sets.length} séries faites</div></div>
      <button class="mini-btn" data-move="-1" data-group="${g.key}" ${gi === 0 ? "disabled" : ""} aria-label="Monter">↑</button>
      <button class="mini-btn" data-move="1" data-group="${g.key}" ${gi === visible.length - 1 ? "disabled" : ""} aria-label="Descendre">↓</button>
      <button class="mini-btn" data-remove-group="${g.key}" aria-label="Supprimer l'exercice">🗑</button></div></div>`; }).join("")
      + `<button class="btn btn-block" id="w-add-exo">＋ Ajouter un exercice à la séance</button>`;
  } else {
    const g = visible[ui.exoIdx];
    if (!g) body = `<p class="muted" style="margin-top:16px">Tous les exercices ont été retirés pour aujourd'hui.</p><button class="btn btn-block" id="w-add-exo">＋ Ajouter un exercice</button>`;
    else {
      const e = exoById(g.exerciseId); const sug = e ? suggestLoad(e) : null;
      const next = visible[ui.exoIdx + 1];
      body = `<div class="card" style="margin-top:12px">
      <div class="exo-hero">${e ? exerciseSVG(e, 248) : ""}</div>
      <div style="margin-top:12px"><div class="exo-meta">Exercice ${ui.exoIdx + 1} sur ${visible.length}</div>
      <h2 style="margin:.1em 0">${esc(g.name)}</h2>
      <div class="exo-meta">${e ? esc(e.muscle) + " · " + esc(e.equipment) : ""} · ${g.sets.length} × ${g.sets[0].targetMin}–${g.sets[0].targetMax} · repos ${g.sets[0].restSec >= 60 ? (g.sets[0].restSec / 60) + " min" : g.sets[0].restSec + " s"}</div>
      ${sug ? `<div class="exo-meta">💡 Dernière fois : ${sug.load} kg — ${esc(sug.note)}</div>` : ""}</div>
      <div id="timer-box" class="card flat" hidden style="margin-top:10px"><div class="timer" id="timer-left">0:00</div>
        <div class="row"><button class="btn grow" id="timer-plus">+30 s</button><button class="btn grow" id="timer-stop">Passer le repos</button></div></div>
      ${g.sets.map((t) => `<div class="set-row"><span class="set-num">${t.setIndex + 1}</span>
        <input type="number" step="0.5" min="0" placeholder="kg" value="${t.loadKg ?? ""}" data-load="${t.id}" aria-label="Charge en kg">
        <input type="number" min="0" placeholder="reps" value="${t.reps ?? ""}" data-reps="${t.id}" aria-label="Répétitions">
        <span class="muted small">/ ${t.targetMin}–${t.targetMax}</span>
        <button class="check ${t.done ? "on" : ""}" data-done="${t.id}" aria-label="Valider la série">${t.done ? "✓" : ""}</button></div>`).join("")}
      <div class="row" style="margin-top:10px"><button class="btn grow" id="w-add-set">＋ Ajouter une série</button>
        <button class="btn grow" id="w-remove-set">− Retirer une série</button></div>
      <div class="row" style="margin-top:8px"><button class="btn grow" id="w-replace">⇄ Remplacer</button>
        <button class="btn btn-danger grow" id="w-remove-exo">Supprimer l'exercice</button></div>
      </div>
      <div class="row between"><button class="btn" id="w-prev" ${ui.exoIdx === 0 ? "disabled" : ""}>‹ Précédent</button>
      <span class="muted small">${next ? "Ensuite : " + esc(next.name) : "Dernier exercice"}</span>
      <button class="btn" id="w-next" ${ui.exoIdx >= visible.length - 1 ? "disabled" : ""}>Suivant ›</button></div>
      <button class="btn btn-block" id="w-add-exo2" style="margin-top:10px">＋ Ajouter un exercice à la séance</button>`;
    }
  }
  v.innerHTML = head + body + `<button class="btn btn-primary btn-block" id="w-finish" style="margin-top:14px">🏁 Terminer la séance (${c.done}/${c.total} séries)</button>`;
  /* --- branchements --- */
  $("#w-back").onclick = () => { ui.workoutId = null; stopTimer(); render(); };
  $("#w-toggle-list").onclick = () => { ui.showList = !ui.showList; render(); };
  $("#w-abandon").onclick = async () => { if (await confirmBox("Abandonner la séance ?", "La séance en cours sera supprimée. Les séries déjà validées restent dans ton historique (onglet Progrès).", "Abandonner")) {
    state.workouts = state.workouts.filter((x) => x.id !== w.id);
    // Les séries déjà validées sont conservées comme séance terminée (historique)
    const doneSets = w.sets.filter((t) => t.done);
    if (doneSets.length) state.workouts.push({ ...w, finished: true, sets: doneSets });
    ui.workoutId = null; save(); render(); } };
  $("#w-finish").onclick = async () => { w.finished = true; save(); ui.workoutId = null; stopTimer();
    toast(workoutCounted(w) ? "Séance validée 🎉 Elle est dans ton calendrier." : "Séance terminée (partielle) — elle apparaît en clair dans le calendrier.");
    ui.tab = "semaine"; render(); };
  $$("[data-open-group]").forEach((el) => el.onclick = () => { ui.exoIdx = Number(el.dataset.openGroup); ui.showList = false; render(); });
  $$("[data-move]").forEach((b) => b.onclick = () => { moveGroup(w, b.dataset.group, Number(b.dataset.move)); render(); });
  $$("[data-remove-group]").forEach((b) => b.onclick = () => removeExerciseFromWorkout(w, b.dataset.group));
  const addBtn = $("#w-add-exo") || $("#w-add-exo2"); if (addBtn) addBtn.onclick = () => addExerciseToWorkout(w);
  $$("[data-load]").forEach((inp) => inp.onchange = () => { const t = w.sets.find((x) => x.id === inp.dataset.load); t.loadKg = inp.value === "" ? null : Number(inp.value); save(); });
  $$("[data-reps]").forEach((inp) => inp.onchange = () => { const t = w.sets.find((x) => x.id === inp.dataset.reps); t.reps = inp.value === "" ? null : Number(inp.value); save(); });
  $$("[data-done]").forEach((b) => b.onclick = () => { const t = w.sets.find((x) => x.id === b.dataset.done); t.done = !t.done;
    if (t.done && t.reps == null) t.reps = t.targetMax; save(); render(); if (t.done) startTimer(t.restSec); });
  if (!ui.showList && visible.length) {
    $("#w-add-set").onclick = () => { const g = visible[ui.exoIdx]; const last = g.sets[g.sets.length - 1];
      w.sets.push({ id: uid(), exerciseId: g.exerciseId, exerciseName: g.name, sortOrder: g.sortOrder, setIndex: g.sets.length, targetMin: last.targetMin, targetMax: last.targetMax, restSec: last.restSec, loadKg: last.loadKg, reps: null, done: false, removedToday: false, todayOnly: g.todayOnly });
      renumberGroup(w); save(); render(); };
    $("#w-remove-set").onclick = () => { const g = visible[ui.exoIdx];
      const idx = [...g.sets].reverse().findIndex((t) => !t.done);
      if (idx === -1) { toast("Toutes les séries sont validées : décoche-en une d'abord si tu veux la retirer."); return; }
      if (g.sets.length <= 1) { toast("Un exercice garde toujours au moins une série."); return; }
      const target = g.sets[g.sets.length - 1 - idx]; w.sets = w.sets.filter((x) => x.id !== target.id); sbDelete("workout_sets", target.id);
      renumberGroup(w); save(); render(); };
    $("#w-prev").onclick = () => { ui.exoIdx--; stopTimer(); render(); };
    $("#w-next").onclick = () => { ui.exoIdx++; stopTimer(); render(); };
    $("#w-replace").onclick = () => replaceExerciseInWorkout(w, visible[ui.exoIdx]);
    $("#w-remove-exo").onclick = () => removeExerciseFromWorkout(w, visible[ui.exoIdx].key);
    const tp = $("#timer-plus"); if (tp) tp.onclick = () => { ui.timerLeft += 30; };
    const ts = $("#timer-stop"); if (ts) ts.onclick = () => { stopTimer(); $("#timer-box").hidden = true; };
  }
}
async function removeExerciseFromWorkout(w, groupKey) {
  const g = workoutGroups(w).find((x) => x.key === groupKey); if (!g) return;
  openModal("Supprimer l'exercice", `<p>Retirer <strong>${esc(g.name)}</strong> de la séance ?<br>
    <span class="muted">Les séries déjà validées restent dans ton historique, quoi qu'il arrive.</span></p>
    <button class="btn btn-block" id="rm-today" style="margin-bottom:8px">Juste pour aujourd'hui</button>
    <button class="btn btn-danger btn-block" id="rm-forever">Définitivement, dans la séance</button>`);
  $("#rm-today").onclick = () => { g.sets.forEach((t) => t.removedToday = true); closeModal(); save(); render(); };
  $("#rm-forever").onclick = async () => { closeModal();
    if (await confirmBox("Supprimer définitivement ?", "L'exercice sort du modèle de séance. Tes séries validées restent dans l'historique.", "Supprimer")) {
      g.sets.forEach((t) => t.removedToday = true);
      state.sessionExercises = state.sessionExercises.filter((x) => !(x.sessionId === w.sessionId && x.exerciseId === g.exerciseId));
      save(); render(); } };
}
function pickExercise(title, onPick) {
  openModal(title, `<input type="search" id="pk-search" placeholder="Rechercher un exercice…">
    <div class="chips" style="margin-bottom:10px">${["Tous", ...new Set(state.exercises.map((e) => e.muscle))].map((m) => `<button class="chip" data-pk-muscle="${esc(m)}">${esc(m)}</button>`).join("")}</div>
    <div id="pk-list"></div>`);
  let muscle = "Tous";
  const draw = () => { const q = ($("#pk-search").value || "").toLowerCase();
    $("#pk-list").innerHTML = state.exercises.filter((e) => (muscle === "Tous" || e.muscle === muscle) && e.name.toLowerCase().includes(q))
      .map((e) => `<div class="exo-row"><div class="exo-thumb" style="color:var(--text)">${exerciseSVG(e, 72)}</div>
        <div class="grow"><div class="exo-name">${esc(e.name)}</div><div class="exo-meta">${esc(e.muscle)} · ${esc(e.equipment)}</div></div>
        <button class="btn" data-pk="${e.id}">Choisir</button></div>`).join("") || '<p class="muted">Aucun exercice trouvé.</p>';
    $$("[data-pk]").forEach((b) => b.onclick = () => onPick(exoById(b.dataset.pk))); };
  $("#pk-search").oninput = draw;
  $$("[data-pk-muscle]").forEach((b) => b.onclick = () => { muscle = b.dataset.pkMuscle; draw(); });
  draw();
}
function chooseMode(title) {
  return new Promise((res) => { openModal(title, `<button class="btn btn-block" id="md-today" style="margin-bottom:8px">Juste pour aujourd'hui</button>
    <button class="btn btn-primary btn-block" id="md-forever">Définitivement, dans le modèle de séance</button>`);
    $("#md-today").onclick = () => { closeModal(); res("today"); };
    $("#md-forever").onclick = () => { closeModal(); res("forever"); }; });
}
async function addExerciseToWorkout(w) {
  pickExercise("Ajouter un exercice", async (e) => {
    if (!e) return; const mode = await chooseMode("Ajouter « " + e.name + " »");
    touchRecent(e.id);
    const groups = workoutGroups(w); const order = groups.length;
    const sug = suggestLoad(e);
    for (let i = 0; i < 3; i++) w.sets.push({ id: uid(), exerciseId: e.id, exerciseName: e.name, sortOrder: order, setIndex: i,
      targetMin: 8, targetMax: 12, restSec: 60, loadKg: sug ? sug.load : null, reps: null, done: false, removedToday: false, todayOnly: mode === "today" });
    if (mode === "forever" && w.sessionId) state.sessionExercises.push({ id: uid(), sessionId: w.sessionId, exerciseId: e.id, sortOrder: order, sets: 3, repMin: 8, repMax: 12, restSec: 60 });
    save(); ui.showList = true; render(); toast("Exercice ajouté à la séance");
  });
}
async function replaceExerciseInWorkout(w, g) {
  pickExercise("Remplacer par…", async (e) => {
    if (!e) return; const mode = await chooseMode("Remplacer « " + g.name + " »");
    g.sets.forEach((t) => { t.exerciseId = e.id; t.exerciseName = e.name; if (mode === "today") t.todayOnly = true; });
    if (mode === "forever" && w.sessionId) state.sessionExercises.forEach((x) => { if (x.sessionId === w.sessionId && x.exerciseId === g.exerciseId) x.exerciseId = e.id; });
    touchRecent(e.id); save(); render(); toast("Exercice remplacé");
  });
}

/* ---------- Onglet SÉANCES ---------- */
function renderSeances(v) {
  const block = activeBlock(); const sessions = block ? blockSessions(block.id) : [];
  const archived = state.blocks.filter((b) => b.archived);
  v.innerHTML = `<h1>Mes séances</h1>
  <p class="muted">${block ? esc(block.name) + " — bloc de 6 semaines. Varie les exercices à chaque nouveau bloc pour relancer la progression." : ""}</p>
  ${sessions.map((s) => { const items = sessionItems(s.id);
    return `<div class="card"><div class="row"><div class="grow"><div class="exo-name">${esc(s.name)}</div>
    <div class="exo-meta">${items.length} exercices · ${items.reduce((a, x) => a + x.sets, 0)} séries</div></div>
    <button class="mini-btn" data-s-up="${s.id}" aria-label="Monter la séance">↑</button>
    <button class="mini-btn" data-s-down="${s.id}" aria-label="Descendre la séance">↓</button></div>
    <div class="row" style="margin-top:10px"><button class="btn grow" data-s-edit="${s.id}">Modifier</button>
    <button class="btn grow" data-s-dup="${s.id}">Dupliquer</button>
    <button class="btn btn-danger grow" data-s-del="${s.id}">Supprimer</button></div></div>`; }).join("")}
  <button class="btn btn-primary btn-block" id="s-new">＋ Nouvelle séance</button>
  <button class="btn btn-block" id="s-newblock" style="margin-top:10px">↻ Passer au bloc suivant (archiver ${block ? esc(block.name) : ""})</button>
  ${archived.length ? `<h2>Blocs archivés</h2>${archived.map((b) => `<div class="card flat"><strong>${esc(b.name)}</strong> <span class="muted">· ${state.sessions.filter((s) => s.blockId === b.id).length} séances</span></div>`).join("")}` : ""}`;
  $$("[data-s-up]").forEach((b) => b.onclick = () => moveSession(b.dataset.sUp, -1));
  $$("[data-s-down]").forEach((b) => b.onclick = () => moveSession(b.dataset.sDown, 1));
  $$("[data-s-dup]").forEach((b) => b.onclick = () => { const s = sesById(b.dataset.sDup); if (!s) return;
    const copy = { id: uid(), blockId: s.blockId, name: s.name + " (copie)", sortOrder: s.sortOrder + 1 };
    state.sessions.push(copy); sessionItems(s.id).forEach((it, i) => state.sessionExercises.push({ ...it, id: uid(), sessionId: copy.id, sortOrder: i }));
    save(); render(); });
  $$("[data-s-del]").forEach((b) => b.onclick = async () => { const s = sesById(b.dataset.sDel);
    if (await confirmBox("Supprimer la séance ?", "« " + esc(s.name) + " » sera supprimée du bloc. Ton historique de séances réalisées, lui, reste intact.", "Supprimer")) {
      state.sessionExercises.filter((x) => x.sessionId === s.id).forEach((x) => sbDelete("session_exercises", x.id));
      state.sessionExercises = state.sessionExercises.filter((x) => x.sessionId !== s.id);
      state.sessions = state.sessions.filter((x) => x.id !== s.id); sbDelete("sessions", s.id); save(); render(); } });
  $$("[data-s-edit]").forEach((b) => b.onclick = () => { ui.editSessionId = b.dataset.sEdit; renderSessionEditor(); });
  $("#s-new").onclick = () => { const s = { id: uid(), blockId: block.id, name: "Nouvelle séance", sortOrder: sessions.length };
    state.sessions.push(s); save(); ui.editSessionId = s.id; renderSessionEditor(); };
  $("#s-newblock").onclick = async () => { if (!block) return;
    if (await confirmBox("Passer au bloc suivant ?", "Le bloc actuel est archivé (consultable, non modifiable). Le nouveau bloc reprend tes séances : varie ensuite les exercices via « Modifier ».", "Créer le bloc " + (block.number + 1))) {
      block.archived = true; block.endsOn = fmtDate(new Date());
      const nb = { id: uid(), number: block.number + 1, name: "Bloc " + (block.number + 1), startsOn: fmtDate(new Date()), endsOn: null, archived: false };
      state.blocks.push(nb);
      blockSessions(block.id).forEach((s, i) => { const ns = { id: uid(), blockId: nb.id, name: s.name, sortOrder: i }; state.sessions.push(ns);
        sessionItems(s.id).forEach((it, j) => state.sessionExercises.push({ ...it, id: uid(), sessionId: ns.id, sortOrder: j })); });
      state.activeBlockId = nb.id; save(); render(); toast("Nouveau bloc créé — à toi de varier les exercices"); } };
}
function moveSession(id, dir) { const block = activeBlock(); const ss = blockSessions(block.id);
  const i = ss.findIndex((s) => s.id === id); const j = i + dir; if (i < 0 || j < 0 || j >= ss.length) return;
  [ss[i], ss[j]] = [ss[j], ss[i]]; ss.forEach((s, idx) => s.sortOrder = idx); save(); render(); }
function renderSessionEditor() {
  const s = sesById(ui.editSessionId); if (!s) return;
  const items = sessionItems(s.id);
  openModal("Modifier la séance", `
    <label>Nom de la séance<input id="ed-name" value="${esc(s.name)}"></label>
    ${items.map((it, i) => { const e = exoById(it.exerciseId); return e ? `<div class="exo-row">
      <div class="exo-thumb" style="color:var(--text)">${exerciseSVG(e, 72)}</div>
      <div class="grow"><div class="exo-name">${esc(e.name)}</div>
      <div class="row" style="gap:6px"><input type="number" min="1" value="${it.sets}" data-ed-sets="${it.id}" style="width:64px" aria-label="Séries">
      <span class="muted small">×</span><input type="number" min="1" value="${it.repMin}" data-ed-min="${it.id}" style="width:64px" aria-label="Reps min">
      <span class="muted small">–</span><input type="number" min="1" value="${it.repMax}" data-ed-max="${it.id}" style="width:64px" aria-label="Reps max">
      <input type="number" min="0" step="15" value="${it.restSec}" data-ed-rest="${it.id}" style="width:76px" aria-label="Repos en secondes"><span class="muted small">s repos</span></div></div>
      <button class="mini-btn" data-ed-up="${it.id}" ${i === 0 ? "disabled" : ""}>↑</button>
      <button class="mini-btn" data-ed-down="${it.id}" ${i === items.length - 1 ? "disabled" : ""}>↓</button>
      <button class="mini-btn" data-ed-del="${it.id}">🗑</button></div>` : ""; }).join("")}
    <button class="btn btn-block" id="ed-add" style="margin:10px 0">＋ Ajouter un exercice</button>
    <button class="btn btn-primary btn-block" id="ed-save">Enregistrer</button>`);
  const read = () => { s.name = $("#ed-name").value.trim() || s.name;
    $$("[data-ed-sets]").forEach((inp) => { const it = state.sessionExercises.find((x) => x.id === inp.dataset.edSets); if (it) it.sets = Math.max(1, Number(inp.value) || 1); });
    $$("[data-ed-min]").forEach((inp) => { const it = state.sessionExercises.find((x) => x.id === inp.dataset.edMin); if (it) it.repMin = Number(inp.value) || 1; });
    $$("[data-ed-max]").forEach((inp) => { const it = state.sessionExercises.find((x) => x.id === inp.dataset.edMax); if (it) it.repMax = Number(inp.value) || 1; });
    $$("[data-ed-rest]").forEach((inp) => { const it = state.sessionExercises.find((x) => x.id === inp.dataset.edRest); if (it) it.restSec = Number(inp.value) || 0; }); };
  $$("[data-ed-up]").forEach((b) => b.onclick = () => { read(); moveItem(s.id, b.dataset.edUp, -1); renderSessionEditor(); });
  $$("[data-ed-down]").forEach((b) => b.onclick = () => { read(); moveItem(s.id, b.dataset.edDown, 1); renderSessionEditor(); });
  $$("[data-ed-del]").forEach((b) => b.onclick = () => { read(); sbDelete("session_exercises", b.dataset.edDel);
    state.sessionExercises = state.sessionExercises.filter((x) => x.id !== b.dataset.edDel); save(); renderSessionEditor(); });
  $("#ed-add").onclick = () => { read(); pickExercise("Ajouter à la séance", (e) => { if (!e) return;
    state.sessionExercises.push({ id: uid(), sessionId: s.id, exerciseId: e.id, sortOrder: sessionItems(s.id).length, sets: 3, repMin: 8, repMax: 12, restSec: 60 });
    save(); renderSessionEditor(); }); };
  $("#ed-save").onclick = () => { read(); save(); closeModal(); render(); toast("Séance enregistrée"); };
}
function moveItem(sessionId, itemId, dir) { const items = sessionItems(sessionId);
  const i = items.findIndex((x) => x.id === itemId); const j = i + dir; if (i < 0 || j < 0 || j >= items.length) return;
  [items[i], items[j]] = [items[j], items[i]]; items.forEach((x, idx) => x.sortOrder = idx); save(); }

/* ---------- Onglet BIBLIOTHÈQUE ---------- */
function renderBiblio(v) {
  const muscles = ["Tous", ...new Set(state.exercises.map((e) => e.muscle))];
  const equips = ["Tous", ...new Set(state.exercises.map((e) => e.equipment))];
  let list = state.exercises.filter((e) =>
    (ui.biblioMuscle === "Tous" || e.muscle === ui.biblioMuscle) &&
    (ui.biblioEquip === "Tous" || e.equipment === ui.biblioEquip) &&
    (!ui.biblioFav || e.favorite) &&
    e.name.toLowerCase().includes(ui.biblioSearch.toLowerCase()));
  const recents = ui.biblioSearch === "" && ui.biblioMuscle === "Tous" ? state.recents.map(exoById).filter(Boolean) : [];
  function exoRow(e) { return `<div class="exo-row"><div class="exo-thumb" style="color:var(--text)">${exerciseSVG(e, 84)}</div>
    <div class="grow"><div class="exo-name">${esc(e.name)}</div><div class="exo-meta">${esc(e.muscle)} · ${esc(e.equipment)}${e.custom ? " · perso" : ""}</div></div>
    <button class="mini-btn" data-b-star="${e.id}" aria-label="Favori">${e.favorite ? "★" : "☆"}</button></div>`; }
  v.innerHTML = `<h1>Bibliothèque</h1>
  <input type="search" id="b-search" placeholder="Rechercher un exercice…" value="${esc(ui.biblioSearch)}">
  <div class="chips" style="margin-bottom:8px">${muscles.map((m) => `<button class="chip ${ui.biblioMuscle === m ? "selected" : ""}" data-b-muscle="${esc(m)}">${esc(m)}</button>`).join("")}</div>
  <div class="chips" style="margin-bottom:8px">${equips.map((m) => `<button class="chip ${ui.biblioEquip === m ? "selected" : ""}" data-b-equip="${esc(m)}">${esc(m)}</button>`).join("")}
    <button class="chip ${ui.biblioFav ? "selected" : ""}" id="b-fav">★ Favoris</button></div>
  ${recents.length ? `<h2>Récents</h2>${recents.map((e) => exoRow(e)).join("")}<h2>Tous les exercices</h2>` : ""}
  ${list.map((e) => exoRow(e)).join("") || '<p class="muted">Aucun exercice ne correspond.</p>'}
  <button class="btn btn-primary btn-block" id="b-new" style="margin-top:12px">＋ Créer un exercice</button>`;
  $("#b-search").oninput = (e) => { ui.biblioSearch = e.target.value; const pos = e.target.selectionStart; render(); const s = $("#b-search"); s.focus(); s.setSelectionRange(pos, pos); };
  $$("[data-b-muscle]").forEach((b) => b.onclick = () => { ui.biblioMuscle = b.dataset.bMuscle; render(); });
  $$("[data-b-equip]").forEach((b) => b.onclick = () => { ui.biblioEquip = b.dataset.bEquip; render(); });
  $("#b-fav").onclick = () => { ui.biblioFav = !ui.biblioFav; render(); };
  $$("[data-b-star]").forEach((b) => b.onclick = () => { const e = exoById(b.dataset.bStar); e.favorite = !e.favorite; save(); render(); });
  $("#b-new").onclick = () => { openModal("Créer un exercice", `
    <label>Nom<input id="ne-name" placeholder="Ex. Curl à la poulie basse"></label>
    <label>Groupe musculaire<select id="ne-muscle">${MUSCLES.map((m) => `<option>${m}</option>`).join("")}</select></label>
    <label>Matériel<select id="ne-equip">${["Haltères", "Barre", "Poulie", "Machine", "Poids du corps", "Accessoire"].map((m) => `<option>${m}</option>`).join("")}</select></label>
    <label>Type<select id="ne-kind"><option value="isolation">Isolation (+1 kg)</option><option value="compose">Composé (+2,5 kg)</option><option value="jambes">Jambes (+5 kg)</option></select></label>
    <button class="btn btn-primary btn-block" id="ne-save">Créer</button>`);
    $("#ne-save").onclick = () => { const name = $("#ne-name").value.trim(); if (!name) { toast("Donne un nom à l'exercice"); return; }
      state.exercises.push({ id: uid(), name, muscle: $("#ne-muscle").value, equipment: $("#ne-equip").value, kind: $("#ne-kind").value, custom: true, favorite: false });
      save(); closeModal(); render(); toast("Exercice créé"); }; };
}

/* ---------- Onglet PROGRÈS ---------- */
function renderProgres(v) {
  const stats = yearStats(2027);
  const doneExos = [...new Set(state.workouts.flatMap((w) => w.sets.filter((t) => t.done).map((t) => t.exerciseId)))].map(exoById).filter(Boolean);
  if (!ui.progresExo && doneExos.length) ui.progresExo = doneExos[0].id;
  const sel = exoById(ui.progresExo);
  let chart = '<p class="muted">Valide des séries pour voir ta progression ici.</p>';
  if (sel) {
    const byDate = {};
    historyFor(sel.id).forEach((h) => { if (h.loadKg != null) byDate[h.date] = Math.max(byDate[h.date] ?? 0, h.loadKg); });
    const pts = Object.entries(byDate).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    if (pts.length) {
      const max = Math.max(...pts.map((p) => p[1])) * 1.15 || 1; const W = 600, H = 180, pad = 26;
      const xy = pts.map((p, i) => [pad + i * ((W - 2 * pad) / Math.max(1, pts.length - 1 || 1)), H - pad - (p[1] / max) * (H - 2 * pad)]);
      chart = `<svg class="chart" viewBox="0 0 ${W} ${H}"><line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="var(--border)"/>
        <polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${xy.map((p) => p.join(",")).join(" ")}"/>
        ${xy.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--accent)"/>`).join("")}
        ${pts.map((p, i) => `<text x="${xy[i][0]}" y="${H - 6}" font-size="10" fill="var(--muted)" text-anchor="middle">${p[0].slice(5)}</text>`).join("")}
        ${pts.map((p, i) => `<text x="${xy[i][0]}" y="${xy[i][1] - 9}" font-size="11" fill="var(--text)" text-anchor="middle">${p[1]} kg</text>`).join("")}</svg>`;
    } else chart = '<p class="muted">Pas encore de charge enregistrée pour cet exercice (poids du corps ?).</p>';
  }
  const hist = state.workouts.filter((w) => w.finished).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);
  v.innerHTML = `<h1>Progrès</h1>
  <div class="card"><h2 style="margin-top:0">Année 2027</h2>
    <p><strong>${stats.sessions}</strong> / 156 séances validées · <strong>${stats.weeks}</strong> semaines validées</p>
    <div class="progressbar"><div style="width:${Math.min(100, stats.sessions / 156 * 100)}%"></div></div></div>
  <div class="card"><h2 style="margin-top:0">Courbe de charges</h2>
    <label>Exercice<select id="p-exo">${doneExos.map((e) => `<option value="${e.id}" ${sel && e.id === sel.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></label>
    ${chart}</div>
  <div class="card"><h2 style="margin-top:0">Historique des séances</h2>
    ${hist.map((w) => { const c = workoutCounts(w); return `<div class="exo-row"><div class="grow"><div class="exo-name">${esc(w.sessionName)}</div>
      <div class="exo-meta">${esc(w.date.split("-").reverse().join("/"))} · ${c.done}/${c.total} séries · ${workoutCounted(w) ? "Validée" : "Partielle"}</div>
      <div class="exo-meta">${workoutGroups(w).filter((g) => !g.removedToday).map((g) => { const best = Math.max(...g.sets.filter((t) => t.done).map((t) => t.loadKg ?? 0)); return esc(g.name) + (best ? ` (${best} kg)` : ""); }).join(" · ")}</div></div></div>`; }).join("") || '<p class="muted">Aucune séance terminée pour le moment.</p>'}
  </div>`;
  const selEl = $("#p-exo"); if (selEl) selEl.onchange = () => { ui.progresExo = selEl.value; render(); };
}

/* ---------- Réglages, export / import ---------- */
function exportData() {
  const payload = { app: "muscu-2027", format: 1, exportedAt: new Date().toISOString(), data: state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "muscu-2027-export-" + fmtDate(new Date()) + ".json"; a.click(); URL.revokeObjectURL(a.href);
}
function normalizeImport(raw) {
  /* Accepte notre format {app, data:{...}} et, au mieux, les exports
     d'autres versions dont les champs portent des noms proches. */
  const d = raw && raw.data ? raw.data : raw;
  if (!d || !Array.isArray(d.exercises) || !Array.isArray(d.workouts)) throw new Error("format inconnu");
  const s = Object.assign(seedState(), d);
  s.settings = Object.assign({ theme: "auto" }, d.settings || {});
  s.weekPlans = d.weekPlans || {}; s.recents = d.recents || [];
  s.activeBlockId = d.activeBlockId || (s.blocks.find((b) => !b.archived) || s.blocks[0] || {}).id;
  // Séries intégrées aux workouts (notre format) — rien d'autre à convertir.
  s.workouts.forEach((w) => { w.sets = (w.sets || []).map((t) => ({ todayOnly: false, removedToday: false, ...t })); });
  return s;
}
function openSettings() {
  openModal("Réglages", `
    <h3>Apparence</h3>
    <div class="seg" id="set-theme">
      <button data-theme-val="clair" class="${state.settings.theme === "clair" ? "on" : ""}">Clair</button>
      <button data-theme-val="sombre" class="${state.settings.theme === "sombre" ? "on" : ""}">Sombre</button>
      <button data-theme-val="auto" class="${state.settings.theme === "auto" ? "on" : ""}">Automatique</button>
    </div>
    <h3 style="margin-top:18px">Mes données</h3>
    <p class="muted small">${sb && sbUser
      ? "Mode connecté : tes données sont dans ton projet Supabase, liées à ton compte. Elles te suivent sur tous tes appareils."
      : "Mode local : tes données vivent dans CE navigateur (localStorage). Elles ne sont ni synchronisées ni sauvegardées ailleurs — pense à exporter régulièrement. Pour passer en mode connecté, remplis config.js avec ton URL Supabase et ta clé anon (voir README), puis republie."}</p>
    <button class="btn btn-block" id="set-export" style="margin-bottom:8px">⬇ Exporter mes données (JSON)</button>
    <label class="btn btn-block" style="text-align:center;cursor:pointer">⬆ Importer un export…<input type="file" id="set-import" accept="application/json" hidden></label>
    <p class="muted small">L'import remplace les données actuelles par celles du fichier (notamment l'export de la version Muse de l'appli). Exporte d'abord tes données actuelles si tu veux une copie de secours.</p>
    <h3 style="margin-top:18px">Sur l'écran d'accueil de l'iPhone</h3>
    <p class="muted small">Ouvre l'adresse de l'appli dans Safari → bouton Partager → « Sur l'écran d'accueil » → Ajouter. L'icône « Muscu 2027 » lancera l'appli en plein écran.</p>
    ${sb && sbUser ? '<button class="btn btn-danger btn-block" id="set-logout">Se déconnecter</button>' : ""}`);
  $$("#set-theme [data-theme-val]").forEach((b) => b.onclick = () => { state.settings.theme = b.dataset.themeVal; save(); applyTheme(); openSettings(); });
  $("#set-export").onclick = exportData;
  $("#set-import").onchange = async (e) => { const f = e.target.files[0]; if (!f) return;
    try { const raw = JSON.parse(await f.text()); state = normalizeImport(raw); save(); if (sb && sbUser) await sbSyncAll();
      closeModal(); ui.workoutId = null; render(); toast("Données importées ✔"); }
    catch (err) { toast("Import impossible : fichier non reconnu"); } };
  const lo = $("#set-logout"); if (lo) lo.onclick = async () => { await sb.auth.signOut(); location.reload(); };
}
$("#btn-settings").addEventListener("click", openSettings);

/* ---------- Démarrage ---------- */
async function init() {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    try { await navigator.serviceWorker.register("sw.js"); } catch (e) {}
  }
  if (sb) {
    const { data } = await sb.auth.getSession();
    if (!data.session) {
      $("#login-screen").hidden = false;
      $("#login-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const { error } = await sb.auth.signInWithPassword({ email: $("#login-email").value.trim(), password: $("#login-password").value });
        if (error) { $("#login-error").textContent = "Connexion refusée : " + error.message; return; }
        location.reload();
      });
      return;
    }
    sbUser = data.session.user;
    try {
      const rows = await sbLoadAll();
      if (!rows.exercises.length && !rows.workouts.length) { state = seedState(); await sbSyncAll(); }
      else { state = stateFromRows(rows); }
    } catch (e) { console.warn(e); state = loadLocal() || seedState(); toast("Supabase injoignable : mode local temporaire"); }
  } else {
    state = loadLocal() || seedState();
  }
  if (!state.activeBlockId) { const b = activeBlock(); state.activeBlockId = b ? b.id : null; }
  save(); render();
}
init();
