const fs = require('fs'), path = require('path');
const C = require('../assets/cis.js');
const ROOT = path.join(__dirname, '..');
const BASE = 'https://bestgrok.github.io/cis-tools';
const P = '/cis-tools';
const SHOP = 'https://charlienuk.gumroad.com';
const UPDATED = '2026-12-18';
/* When products 2 and 3 are live on Gumroad, put their URLs here and re-run: node tools/gen.cjs */
const PRODUCTS = {
  kit: { name: 'CIS Contractor Kit', price: '£19', url: 'https://charlienuk.gumroad.com/l/cis-contractor-kit',
    pitch: 'Paying subcontractors every month? The <b>CIS Contractor Kit</b> keeps your subcontractor and payment records, prints every payment and deduction statement for the month in one go, and lays out your CIS300 return figures. It\'s one file that runs offline in your browser, for a one-off £19.' },
  subbie: { name: 'CIS Subbie Kit', price: '£12', url: 'https://charlienuk.gumroad.com/l/cis-subbie-kit',
    pitch: 'Working as a CIS subcontractor? The <b>CIS Subbie Kit</b> makes CIS and reverse-charge invoices, logs every deduction against your statements, tracks expenses and estimates your Self Assessment refund through the year. It\'s offline, with no subscription.' },
  paid: { name: 'Construction Get Paid Kit', price: '£15', url: 'https://charlienuk.gumroad.com/l/construction-get-paid-kit',
    pitch: 'Chasing money on a job? The <b>Construction Get Paid Kit</b> tracks each application for payment, works out every Construction Act deadline, and drafts your payment applications, notices of intention to suspend and late-payment interest claims, with a retention tracker. It\'s offline, with no subscription.' }
};
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function cta(key){
  const p = PRODUCTS[key]; if (!p) return '';
  const link = p.url ? '<a class="btn" href="' + p.url + '" rel="noopener">See the ' + esc(p.name) + ' (' + p.price + ')</a>'
                     : '<a class="btn" href="' + SHOP + '" rel="noopener">Browse the shop on Gumroad</a>';
  return '<aside class="cta"><p>' + p.pitch + '</p>' + link + '<p class="hint">Made by an independent UK seller. Not affiliated with HMRC.</p></aside>';
}
const NAV = [['', 'Home'], ['cis-deduction-calculator/', 'Deduction calculator'], ['cis-payment-and-deduction-statement/', 'Statement generator'], ['cis-tax-month-calculator/', 'Tax months & deadlines'], ['cis-tax-refund-calculator/', 'Refund estimate'], ['reverse-charge-invoice-generator/', 'Invoice generator'], ['construction-payment-dates-calculator/', 'Payment dates'], ['late-payment-interest-calculator/', 'Late payment interest'], ['late-payment-demand-letter/', 'Late payment letter']];
/* ---- Search engine ownership verification (fill in, then run: node tools/gen.cjs) ----
   Google Search Console: choose the "HTML tag" method and paste only the content value here,
   e.g. GOOGLE_VERIFY = 'abc123...'. Or use the HTML file method: put the googleXXXX.html file in the repo root.
   Bing Webmaster Tools: choose the "Meta tag" option and paste only the content value here,
   e.g. BING_VERIFY = '1A2B3C...'. Or use the XML file option: put BingSiteAuth.xml in the repo root.
   The tags are added to every page. */
const GOOGLE_VERIFY = '';
const BING_VERIFY = '';
const VERIFY_TAGS = (GOOGLE_VERIFY ? '<meta name="google-site-verification" content="' + esc(GOOGLE_VERIFY) + '">' : '') + (BING_VERIFY ? '<meta name="msvalidate.01" content="' + esc(BING_VERIFY) + '">' : '');

const REL = [
  ['cis-deduction-calculator/', 'CIS deduction calculator'], ['cis-payment-and-deduction-statement/', 'CIS statement generator'], ['cis-tax-month-calculator/', 'CIS tax month and deadline calculator'],
  ['cis-verification-checker/', 'CIS verification checker'], ['cis-tax-refund-calculator/', 'CIS refund estimator'], ['reverse-charge-invoice-generator/', 'CIS and reverse-charge invoice generator'],
  ['construction-payment-dates-calculator/', 'Construction Act payment dates calculator'], ['late-payment-interest-calculator/', 'Late payment interest calculator'], ['late-payment-demand-letter/', 'Late payment demand letter generator'], ['cis300-monthly-return-worksheet/', 'CIS300 monthly return worksheet'],
  ['guides/cis300-deadline/', 'CIS300 deadlines 2026/27'], ['guides/cis-nil-return/', 'CIS nil returns'], ['guides/construction-retention/', 'Construction retention'], ['guides/application-for-payment/', 'Applications for payment'], ['guides/', 'All guides']
];
function related(o){
  if (o.path === '404.html') return '';
  const links = REL.filter(r => r[0] !== o.path && !o.body.includes('href="' + P + '/' + r[0] + '"')).slice(0, 8);
  return '<nav class="related noprint" aria-label="Related tools"><h2>More free tools and guides</h2><ul>' + links.map(r => '<li><a href="' + P + '/' + r[0] + '">' + r[1] + '</a></li>').join('') + '</ul></nav>';
}
const pages = [];
function page(o){ pages.push(o); }
const ctx = { C, P, BASE, SHOP, PRODUCTS, cta, esc, UPDATED };
require('./pages-cis.cjs')(page, ctx);
require('./pages-extra.cjs')(page, ctx);
require('./pages-more.cjs')(page, ctx);
require('./pages-demand.cjs')(page, ctx);
require('./pages-worksheet.cjs')(page, ctx);
function render(o){
  const url = BASE + '/' + o.path;
  const crumbs = o.path ? '<div class="crumb"><a href="' + P + '/">CIS Tools UK</a> › ' + esc(o.crumb || o.h1) + '</div>' : '';
  const ld = [].concat(o.jsonld || []);
  if (o.path) ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'CIS Tools UK', item: BASE + '/' }, { '@type': 'ListItem', position: 2, name: o.crumb || o.h1, item: url }] });
  const sources = o.sources && o.sources.length ? '<h2>Sources</h2><ul class="src">' + o.sources.map(s => '<li><a href="' + s[1] + '" rel="noopener">' + esc(s[0]) + '</a></li>').join('') + '</ul><p class="src">Checked against these sources on ' + C.longDate(C.parseDate(UPDATED)) + '. Rules change, so check GOV.UK if you\'re unsure.</p>' : '';
  return '<!doctype html>\n<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(o.title) + '</title><meta name="description" content="' + esc(o.desc) + '"><link rel="canonical" href="' + url + '">' +
    '<meta property="og:type" content="website"><meta property="og:title" content="' + esc(o.title) + '"><meta property="og:description" content="' + esc(o.desc) + '"><meta property="og:url" content="' + url + '"><meta property="og:locale" content="en_GB">' +
    VERIFY_TAGS + '<meta name="theme-color" content="#12253f"><link rel="icon" href="' + P + '/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="' + P + '/assets/style.css">' +
    ld.map(j => '<script type="application/ld+json">' + JSON.stringify(j).replace(/</g, '\\u003c') + '<\/script>').join('') +
    '</head><body><header class="top"><div class="in"><a class="logo" href="' + P + '/">CIS Tools UK</a><nav>' + NAV.filter(n => n[0]).map(n => '<a href="' + P + '/' + n[0] + '">' + n[1] + '</a>').join(' ') + '</nav></div></header>' +
    '<main>' + crumbs + '<h1>' + esc(o.h1) + '</h1>' + (o.lead ? '<p class="lead">' + o.lead + '</p>' : '') + o.body + (o.cta ? cta(o.cta) : '') + (o.after || '') + related(o) + sources + '</main>' +
    '<footer><div class="in"><p>Free tools for UK construction businesses. These calculators are a guide, not tax or legal advice. They aren\'t affiliated with or endorsed by HMRC. Nothing you type is sent anywhere: the calculations run in your browser, and the site uses no cookies or tracking.</p><p><a href="' + P + '/guides/">Guides</a> · <a href="' + P + '/about/">About and sources</a> · <a href="' + SHOP + '" rel="noopener">Shop</a> · Last checked ' + C.longDate(C.parseDate(UPDATED)) + '</p></div></footer>' +
    (o.script ? '<script src="' + P + '/assets/cis.js"><\/script><script src="' + P + '/assets/ui.js"><\/script><script>' + o.script + '<\/script>' : '') +
    '</body></html>\n';
}
for (const o of pages) {
  const dir = path.join(ROOT, o.path); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(o));
}
fs.writeFileSync(path.join(ROOT, '404.html'), render({ path: '404.html', title: 'Page not found | CIS Tools UK', desc: 'Page not found.', h1: 'Page not found', body: '<p>Try the <a href="' + P + '/">home page</a>.</p>' }).replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">'));
const sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(o => '  <url><loc>' + BASE + '/' + o.path + '</loc><lastmod>' + UPDATED + '</lastmod></url>').join('\n') + '\n</urlset>\n';
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sm);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + BASE + '/sitemap.xml\n');
fs.writeFileSync(path.join(ROOT, 'urls.txt'), pages.map(o => BASE + '/' + o.path).join('\n') + '\n');
console.log('built', pages.length, 'pages');
