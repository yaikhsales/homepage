// Site-wide presentation strings for the /experience demo (everything outside CE, YTM and the PA panels).
// Rows: English → [Khmer, Chinese, Vietnamese, Tagalog, Malay]; "" = not translated yet (falls back).
// Sources, later wins: the t() key tables (eng/kh/ch), the YQMS rows, then the site rows.
import engTranslations from './eng';
import khTranslations from './kh';
import chTranslations from './ch';
import { qualityTranslations } from '../yqms/qualityTranslations';
import siteRows1 from './siteTranslations1.json';
import siteRows2 from './siteTranslations2.json';
import siteRows3 from './siteTranslations3.json';
import siteRows4 from './siteTranslations4.json';
import siteRows5 from './siteTranslations5.json';
import siteRows6 from './siteTranslations6.json';
import siteRows7 from './siteTranslations7.json';
import siteRowsVTM from './siteTranslationsVTM.json';
import siteRows8 from './siteTranslations8.json';
import siteRows9 from './siteTranslations9.json';
import siteRowsATT from './siteTranslationsATT.json';
import siteRowsESG from './siteTranslationsESG.json';
import siteRowsPAY from './siteTranslationsPAY.json';
import siteRowsLVM from './siteTranslationsLVM.json';
import siteRowsOTM from './siteTranslationsOTM.json';
import siteRowsCOMP from './siteTranslationsCOMP.json';
import siteRowsCAD from './siteTranslationsCAD.json';
import siteRowsICOM from './siteTranslationsICOM.json';
import siteRowsBEN from './siteTranslationsBEN.json';
import siteRowsORG from './siteTranslationsORG.json';
import siteRowsTITLE from './siteTranslationsTITLE.json';
import siteRowsHCH from './siteTranslationsHCH.json';
import siteRowsMIN from './siteTranslationsMIN.json';
import siteRowsDEV from './siteTranslationsDEV.json';
import siteRowsDESK from './siteTranslationsDESK.json';
import siteRowsYHRD from './siteTranslationsYHRD.json';
import siteRowsDOM from './siteTranslationsDOM.json';
import siteRowsQCW from './siteTranslationsQCW.json';

const LANGS = ['km', 'zh', 'vi', 'tl', 'ms'];
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

const dict = Object.fromEntries(LANGS.map((l) => [l, {}]));
const put = (en, values) => {
  const k = norm(en);
  if (!k) return;
  LANGS.forEach((l, i) => { const v = values[i]; if (v) dict[l][k] = v; });
};
for (const key of Object.keys(engTranslations)) {
  const en = engTranslations[key];
  if (typeof en !== 'string') continue;
  const km = khTranslations[key], zh = chTranslations[key];
  if (typeof km === 'string' && km !== en) put(en, [km, typeof zh === 'string' ? zh : '']);
  else if (typeof zh === 'string' && zh !== en) put(en, ['', zh]);
}
for (const l of LANGS) Object.assign(dict[l], qualityTranslations[l] || {});
// DOM first (compliance workspaces), HCH next: its generic words (All, Done, View …) never override the rows other pages already use.
for (const rows of [siteRowsQCW, siteRowsDOM, siteRowsYHRD, siteRowsDESK, siteRowsDEV, siteRowsMIN, siteRowsHCH, siteRowsORG, siteRowsVTM, siteRows1, siteRows2, siteRows3, siteRows4, siteRows5, siteRows6, siteRows7, siteRows8, siteRows9, siteRowsATT, siteRowsESG, siteRowsPAY, siteRowsLVM, siteRowsCOMP, siteRowsCAD, siteRowsICOM, siteRowsOTM, siteRowsBEN, siteRowsTITLE]) {
  for (const [en, values] of Object.entries(rows)) put(en, values);
}
const lower = Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(Object.entries(dict[l]).map(([k, v]) => [k.toLowerCase(), v]))]));

const hasScript = /[\u1780-\u17FF\u3400-\u9FFF]/;

function lookup(language, core) {
  const d = dict[language];
  if (!d) return null;
  if (d[core]) return d[core];
  const l = lower[language][core.toLowerCase()];
  if (l) return /^[^a-z]*$/.test(core) && /[A-Z]/.test(core) && !hasScript.test(l) ? l.toUpperCase() : l;
  return null;
}

/** One label: exact, then "Label:", "Label (3)", "Label 3", "3 Label", "Label…", then parts split on · — | /. */
function translateCore(language, core) {
  const direct = lookup(language, core);
  if (direct) return direct;
  let m = core.match(/^(.+?)(\s*[:：…]|\s*\.\.\.|\s*→|\s*›|\s*\*)$/);
  if (m) { const t = lookup(language, m[1]); if (t) return t + m[2]; }
  m = core.match(/^([←→↑↓+✓✔✕×•·⚠️✅❌❓🔴🟢🟡]+\s*)(.+)$/u);
  if (m) { const t = translateCore(language, m[2]); if (t !== m[2]) return m[1] + t; }
  m = core.match(/^(.+?)\s*(\(\s*[\d.,%$/ ]+\s*\))$/);
  if (m) { const t = lookup(language, m[1]); if (t) return `${t} ${m[2]}`; }
  m = core.match(/^(.+?)\s+([\d.,%$]+)$/);
  if (m) { const t = lookup(language, m[1]); if (t) return `${t} ${m[2]}`; }
  m = core.match(/^([\d.,%$]+)\s+(.+)$/);
  if (m) { const t = lookup(language, m[2]); if (t) return `${m[1]} ${t}`; }
  // Trailing / leading codes stay as written: "Line L01", "Supervisor L01–L02", "YAIBB44 polo shirt".
  m = core.match(/^(.+?)\s+([A-Z]{1,6}[-\w–]*\d[-\w–/]*)$/);
  if (m) { const t = translateCore(language, m[1]); if (t !== m[1]) return `${t} ${m[2]}`; }
  m = core.match(/^([A-Z]{1,6}[-\w–]*\d[-\w–/]*)\s+(.+)$/);
  if (m) { const t = translateCore(language, m[2]); if (t !== m[2]) return `${m[1]} ${t}`; }
  if (/\s(·|—|–|\||\/)\s|,\s/.test(core)) {
    const parts = core.split(/(\s(?:·|—|–|\||\/)\s|,\s)/);
    let hit = false;
    const out = parts.map((p, i) => {
      if (i % 2) return p;
      const t = translateCore(language, p.trim());
      if (t !== p.trim()) { hit = true; return t; }
      return p;
    });
    if (hit) return out.join('');
  }
  return core;
}

export function translateSiteText(language, value) {
  if (!language || language === 'en' || typeof value !== 'string') return value;
  const core = norm(value);
  if (!core || !/[A-Za-z]/.test(core) || core.length > 700) return value;
  const translated = translateCore(language, core);
  if (translated === core) return value;
  const leading = value.match(/^\s*/)[0];
  const trailing = value.match(/\s*$/)[0];
  return leading + translated + trailing;
}

export const siteDictionarySize = Object.fromEntries(LANGS.map((l) => [l, Object.keys(dict[l]).length]));
