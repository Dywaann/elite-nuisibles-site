#!/usr/bin/env node
// Contrôle des contenus avant publication : articles (src/content/articles) et pages locales (src/content/locales).
// Lancé par `npm run check:content`, par l'automatisation quotidienne et par GitHub avant toute fusion automatique.
// Il bloque : les doublons (mot-clé, titre ou texte trop proches d'un contenu existant), les fiches incomplètes,
// les liens internes cassés, les prix ou numéros de téléphone qui ne figurent pas dans les données du site.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parse as parseYaml } from 'yaml';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file} : ${msg}`);
const warn = (file, msg) => warnings.push(`${file} : ${msg}`);

// ---------- Chargement ----------
function loadMd(dir) {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full).filter((f) => f.endsWith('.md')).map((f) => {
    const raw = readFileSync(join(full, f), 'utf8');
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const file = `${dir}/${f}`;
    if (!m) { err(file, 'en-tête YAML introuvable (le fichier doit commencer par ---)'); return null; }
    let fm = {};
    try { fm = parseYaml(m[1]) || {}; } catch (e) { err(file, `en-tête YAML invalide : ${e.message.split('\n')[0]}`); }
    return { file, slug: basename(f, '.md'), fm, body: m[2] };
  }).filter(Boolean);
}
const articles = loadMd('src/content/articles');
const locales = loadMd('src/content/locales');
const legacy = JSON.parse(read('src/content/articles-wordpress.json'));

const pestsSrc = read('src/data/pests.ts');
const siteSrc = read('src/data/site.ts');
const pestKeys = [...pestsSrc.matchAll(/^  ([a-z]+): \{$/gm)].map((m) => m[1]);
const pestPaths = [...pestsSrc.matchAll(/path: '([^']+)'/g)].map((m) => m[1]);
const staticPaths = ['/', '/blog/', ...readdirSync(join(ROOT, 'src/pages')).filter((f) => f.endsWith('.astro') && !f.startsWith('[') && !['index.astro', '404.astro'].includes(f)).map((f) => `/${f.replace('.astro', '')}/`)];
const redirectSources = read('public/_redirects').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter((s) => s && s.startsWith('/'));
const phone = (siteSrc.match(/phone: '([^']+)'/) || [])[1] || '';
const allowedPrices = new Set([...`${siteSrc}\n${pestsSrc}`.matchAll(/(\d[\d  ]*)(?:[  ]?)€/g)].map((m) => m[1].replace(/\D/g, '')));

const slugOwners = new Map();
const claim = (slug, owner) => { if (slugOwners.has(slug)) err(owner, `l'adresse /${slug}/ est déjà utilisée par ${slugOwners.get(slug)}`); else slugOwners.set(slug, owner); };
for (const p of [...staticPaths, ...pestPaths]) if (p !== '/') slugOwners.set(p.replace(/\//g, ''), `la page ${p}`);
for (const a of legacy) slugOwners.set(a.slug, 'un article repris de l’ancien site');
for (const a of articles) claim(a.slug, a.file);
for (const l of locales) claim(l.slug, l.file);
const knownPaths = new Set(['/', ...[...slugOwners.keys()].map((s) => `/${s}/`)]);

// ---------- Outils de comparaison ----------
const STOP = new Set('a au aux avec ce ces cette comment dans de des du elle en est et eux il ils je la le les leur lui ma mais me meme mes moi mon ne nos notre nous on ou où par pas pour qu que quel quelle quels qui sa se ses son sur ta te tes toi ton tu un une vos votre vous y d l s n c j m t qu faut faire fait plus tout tous toute toutes tres bien chez comme sans sous vers entre apres avant quand si ou donc or ni car the'.split(' '));
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const stem = (w) => (w.length > 4 ? w.replace(/(es|s|x)$/, '') : w);
const tokens = (s) => norm(s).split(' ').filter((w) => w && !STOP.has(w)).map(stem);
const jaccard = (a, b) => { const A = new Set(a), B = new Set(b); if (!A.size || !B.size) return 0; let i = 0; for (const x of A) if (B.has(x)) i++; return i / (A.size + B.size - i); };
const plain = (md) => md.replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, ' ').replace(/[#>*_`|]/g, ' ');
const words = (md) => plain(md).split(/\s+/).filter((w) => /[a-zA-ZÀ-ÿ0-9]/.test(w));
const shingles = (md, n = 5) => { const w = norm(plain(md)).split(' ').filter(Boolean); const out = []; for (let i = 0; i + n <= w.length; i++) out.push(w.slice(i, i + n).join(' ')); return out; };
const isIso = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
const isoOf = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
const tomorrow = new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);

// ---------- Règles communes ----------
function checkText(file, fm, body) {
  const all = `${JSON.stringify(fm)}\n${body}`;
  if (/[—]/.test(all)) err(file, 'tiret cadratin (—) interdit : utiliser une virgule, deux-points ou des parenthèses');
  if (/ – /.test(all)) err(file, 'tiret demi-cadratin ( – ) interdit dans les phrases');
  if (/<(script|iframe|style|form|object|embed)\b/i.test(body)) err(file, 'balise HTML interdite dans le contenu');
  if (/^# /m.test(body)) err(file, 'pas de titre de niveau 1 (#) dans le texte : le titre vient de l’en-tête');
  if (/\b(lorem ipsum|TODO|XXX|à compléter)\b/i.test(all)) err(file, 'texte de remplissage détecté');
  // Liens
  const links = [...body.matchAll(/\]\(([^)\s]+)[^)]*\)/g)].map((m) => m[1]);
  const internal = links.filter((l) => l.startsWith('/'));
  for (const l of internal) { const p = l.split('#')[0].split('?')[0]; if (!knownPaths.has(p)) err(file, `lien interne cassé : ${l}`); }
  for (const l of links.filter((x) => !x.startsWith('/') && !x.startsWith('#'))) {
    if (!l.startsWith('https://')) err(file, `lien externe non sécurisé ou invalide : ${l}`);
    if (/elite-nuisibles-idf\.fr/.test(l)) err(file, `lien interne écrit en absolu, utiliser un chemin relatif : ${l}`);
  }
  if (links.filter((l) => l.startsWith('https://')).length > 4) err(file, 'trop de liens externes (4 maximum)');
  // Prix et téléphone : uniquement ceux des données du site
  for (const m of all.matchAll(/(\d[\d  ]*)(?:[  ]?)€/g)) { const v = m[1].replace(/\D/g, ''); if (!allowedPrices.has(v)) err(file, `prix « ${m[0].trim()} » absent des tarifs du site (src/data/site.ts, src/data/pests.ts)`); }
  for (const m of all.matchAll(/\b0[1-9](?:[ .]?\d{2}){4}\b/g)) if (m[0].replace(/\D/g, '') !== phone.replace(/\D/g, '')) err(file, `numéro de téléphone « ${m[0]} » différent de celui du site (${phone})`);
  return { internal, h2: (body.match(/^## /gm) || []).length };
}
function checkFaq(file, faq, min = 3, max = 6) {
  if (!Array.isArray(faq) || faq.length < min || faq.length > max) return err(file, `la FAQ doit contenir ${min} à ${max} questions`);
  for (const i of faq) {
    if (!i || typeof i.q !== 'string' || typeof i.a !== 'string') { err(file, 'chaque question de FAQ doit avoir « q » et « a »'); continue; }
    if (!i.q.trim().endsWith('?')) err(file, `question de FAQ sans point d'interrogation : « ${i.q} »`);
    if (i.a.length < 40 || i.a.length > 320) err(file, `réponse de FAQ trop courte ou trop longue (40 à 320 caractères) : « ${i.q} »`);
  }
}
const len = (file, name, v, min, max) => { if (typeof v !== 'string' || v.length < min || v.length > max) err(file, `« ${name} » doit faire ${min} à ${max} caractères (${typeof v === 'string' ? v.length : 'absent'})`); };
const slugOk = (file, slug) => { if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 75) err(file, 'nom de fichier invalide : minuscules, chiffres et tirets, 75 caractères maximum'); if (redirectSources.includes(`/${slug}/`) || redirectSources.includes(`/${slug}`)) err(file, `l'adresse /${slug}/ est une ancienne adresse redirigée (public/_redirects)`); };

// ---------- Articles ----------
for (const a of articles) {
  const { file, fm, body, slug } = a;
  slugOk(file, slug);
  len(file, 'title', fm.title, 25, 85);
  len(file, 'seoTitle', fm.seoTitle, 25, 65);
  len(file, 'seoDescription', fm.seoDescription, 110, 175);
  len(file, 'excerpt', fm.excerpt, 60, 220);
  len(file, 'keyword', fm.keyword, 5, 60);
  if (!fm.date || !isIso(fm.date)) err(file, 'date absente ou invalide (AAAA-MM-JJ)'); else if (isoOf(fm.date) > tomorrow) err(file, 'date dans le futur');
  if (!fm.image || !existsSync(join(ROOT, 'public', fm.image))) err(file, `image introuvable dans public : ${fm.image}`);
  checkFaq(file, fm.faq);
  const t = checkText(file, fm, body);
  const n = words(body).length;
  // Les articles publiés depuis la mise en place de l'automatisation suivent des règles un peu plus strictes.
  const strict = fm.date && isoOf(fm.date) >= '2026-12-07';
  // Depuis le 15 décembre 2026 : articles plus fouillés, avec un premier paragraphe qui répond à la question.
  const deep = fm.date && isoOf(fm.date) >= '2026-12-15';
  const minWords = deep ? 600 : strict ? 450 : 380;
  if (n < minWords) err(file, `texte trop court : ${n} mots (${minWords} minimum)`);
  if (n > 1200) err(file, `texte trop long : ${n} mots (1200 maximum)`);
  if (t.h2 < 3) err(file, 'au moins 3 intertitres de niveau 2 (##)');
  if (t.internal.length < (deep ? 3 : strict ? 2 : 1)) err(file, `au moins ${deep ? 3 : strict ? 2 : 1} lien(s) interne(s)`);
  if (deep) {
    const first = body.trim().split(/\n\s*\n/)[0] || '';
    if (/^#/.test(first) || !/\*\*[^*]+\*\*/.test(first)) err(file, 'le premier paragraphe doit répondre à la question du titre, avec la réponse en gras');
    if (fm.theme !== undefined && !['rongeurs', 'punaises', 'cafards', 'fourmis', 'mites', 'professionnels', 'general'].includes(fm.theme)) err(file, 'theme invalide');
  }
  if (!t.internal.some((l) => pestPaths.includes(l.split('#')[0]) || /^\/(tarifs|demander-un-devis|professionnels|services)/.test(l))) err(file, 'au moins un lien vers une page de service, les tarifs ou le devis');
}

// ---------- Pages locales ----------
const seenLocal = new Map();
for (const l of locales) {
  const { file, fm, body, slug } = l;
  slugOk(file, slug);
  if (!pestKeys.includes(fm.service)) err(file, `service inconnu « ${fm.service} » (attendu : ${pestKeys.join(', ')})`);
  for (const k of ['city', 'cityIn', 'department']) if (typeof fm[k] !== 'string' || !fm[k].trim()) err(file, `champ « ${k} » obligatoire`);
  if (fm.postalCode !== undefined && fm.postalCode !== '' && !/^\d{5}$/.test(String(fm.postalCode))) err(file, 'postalCode : 5 chiffres, entre guillemets');
  len(file, 'h1', fm.h1, 12, 60);
  len(file, 'seoTitle', fm.seoTitle, 25, 65);
  len(file, 'seoDescription', fm.seoDescription, 110, 175);
  len(file, 'lead', fm.lead, 40, 140);
  len(file, 'keyword', fm.keyword, 5, 60);
  if (typeof fm.city === 'string' && typeof fm.h1 === 'string' && !norm(fm.h1).includes(norm(fm.city))) err(file, 'le h1 doit contenir le nom de la ville');
  if (typeof fm.city === 'string' && typeof fm.cityIn === 'string' && !norm(fm.cityIn).includes(norm(fm.city))) err(file, 'cityIn doit contenir le nom de la ville, avec sa préposition');
  if (!fm.date || !isIso(fm.date)) err(file, 'date absente ou invalide (AAAA-MM-JJ)'); else if (isoOf(fm.date) > tomorrow) err(file, 'date dans le futur');
  if (!Array.isArray(fm.areas) || fm.areas.length > 10) err(file, 'areas : liste de 0 à 10 quartiers ou communes');
  checkFaq(file, fm.faq);
  const t = checkText(file, fm, body);
  const n = words(body).length;
  if (n < 230) err(file, `texte trop court : ${n} mots (230 minimum)`);
  if (n > 700) err(file, `texte trop long : ${n} mots (700 maximum)`);
  if (t.h2 < 3) err(file, 'au moins 3 intertitres de niveau 2 (##)');
  if (t.internal.length < 2) err(file, 'au moins 2 liens internes');
  if (typeof fm.city === 'string' && !norm(body).includes(norm(fm.city).split(' ')[0])) err(file, 'le texte ne cite jamais la ville');
  const key = `${fm.service}|${norm(fm.city || '')}`;
  if (seenLocal.has(key)) err(file, `doublon : ${seenLocal.get(key)} couvre déjà ce service dans cette ville`); else seenLocal.set(key, file);
}

// ---------- Doublons ----------
const docs = [
  ...articles.map((a) => ({ file: a.file, kind: 'article', title: a.fm.title, keyword: a.fm.keyword, body: a.body })),
  ...locales.map((l) => ({ file: l.file, kind: 'locale', title: l.fm.h1, keyword: l.fm.keyword, body: l.body })),
  ...legacy.map((a) => ({ file: `ancien article /${a.slug}/`, kind: 'article', title: a.title, keyword: null, body: String(a.html || '').replace(/<[^>]+>/g, ' ') })),
];
const report = [];
for (let i = 0; i < docs.length; i++) for (let j = i + 1; j < docs.length; j++) {
  const a = docs[i], b = docs[j];
  if (a.keyword && b.keyword) {
    const ka = tokens(a.keyword).sort().join(' '), kb = tokens(b.keyword).sort().join(' ');
    if (ka === kb) err(b.file, `même mot-clé que ${a.file} (« ${b.keyword} »)`);
  }
  const tj = jaccard(tokens(a.title || ''), tokens(b.title || ''));
  if (tj >= 0.7) err(b.file, `titre trop proche de ${a.file} (similarité ${Math.round(tj * 100)} %)`);
  const bj = jaccard(shingles(a.body), shingles(b.body));
  const limit = a.kind === 'locale' && b.kind === 'locale' ? 0.22 : 0.12;
  if (bj >= limit) err(b.file, `texte trop proche de ${a.file} (similarité ${Math.round(bj * 100)} %, maximum ${Math.round(limit * 100)} %)`);
  report.push([bj, tj, a.file, b.file]);
}

// ---------- Résultat ----------
if (process.argv.includes('--stats')) {
  console.log('Paires les plus proches (texte, titre) :');
  for (const [bj, tj, a, b] of report.sort((x, y) => y[0] - x[0]).slice(0, 8)) console.log(`  ${Math.round(bj * 100)} % | ${Math.round(tj * 100)} % | ${a} <> ${b}`);
  for (const d of [...articles, ...locales]) console.log(`  ${words(d.body).length} mots | ${d.file}`);
}
for (const w of warnings) console.log(`Avertissement : ${w}`);
if (errors.length) {
  console.error(`\n${errors.length} problème(s) à corriger avant publication :`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Contenus valides : ${articles.length} articles, ${locales.length} pages locales, ${legacy.length} anciens articles comparés.`);
