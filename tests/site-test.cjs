const { spawn } = require('child_process');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/cis-tools/';
const port = 9300 + Math.floor(Math.random()*500);
const chrome = spawn('google-chrome', ['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port='+port,'--user-data-dir=/tmp/cisweb-'+Date.now(),'about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const out = []; const check = (n, c, extra) => out.push((c?'PASS ':'FAIL ')+n+(c?'':' :: '+(extra||'')));
(async()=>{
  let targets; for (let i=0;i<60;i++){ try{ targets = await (await fetch('http://127.0.0.1:'+port+'/json')).json(); if (targets.find(t=>t.type==='page')) break;}catch(e){} await sleep(200);}
  const pg = targets.find(t=>t.type==='page'); const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend={}; let errs=[];
  ws.onmessage = m => { const d=JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } if (d.method==='Runtime.exceptionThrown') errs.push(JSON.stringify(d.params.exceptionDetails).slice(0,300)); if (d.method==='Runtime.consoleAPICalled' && d.params.type==='error') errs.push('console: '+JSON.stringify(d.params.args).slice(0,200)); if (d.method==='Log.entryAdded' && d.params.entry.level==='error') errs.push('log: '+d.params.entry.text+' '+(d.params.entry.url||'')); if (d.method==='Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog',{accept:true}); };
  const send = (method, params={}) => new Promise(r=>{ const i=++id; pend[i]=r; ws.send(JSON.stringify({id:i,method,params})); });
  const ev = async e => { const r = await send('Runtime.evaluate',{expression:e,returnByValue:true}); if (r.result.exceptionDetails) return 'EXC '+JSON.stringify(r.result.exceptionDetails).slice(0,200); return r.result.result.value; };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  const nav = async u => { errs=[]; await send('Page.navigate',{url:BASE+u}); await sleep(900); };
  const set = (idv, v) => ev("(function(){var e=document.getElementById('"+idv+"');e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  const txt = idv => ev("document.getElementById('"+idv+"').innerText");
  const urls = require('fs').readFileSync(__dirname+'/../urls.txt','utf8').trim().split('\n').map(u=>u.replace('https://bestgrok.github.io/cis-tools/',''));
  for (const u of urls) { await nav(u); const t = await ev('document.title'); const ov = await ev('document.documentElement.scrollWidth > window.innerWidth + 2'); const h1 = await ev("document.querySelectorAll('h1').length"); const desc = await ev("!!document.querySelector('meta[name=description]')"); check('page '+(u||'/')+' loads clean', errs.length===0 && t && h1===1 && desc, errs.join(' | ')+' title='+t); check('page '+(u||'/')+' no horizontal overflow on mobile', !ov); }
  await nav('cis-deduction-calculator/');
  let o = await txt('dOut'); check('deduction default 1500/500/20', o.includes('£200.00') && o.includes('£1,300.00'), o);
  await set('dRate','30'); o = await txt('dOut'); check('deduction 30%', o.includes('£300.00') && o.includes('£1,200.00'), o);
  await set('dMode','net'); await set('dRate','20'); await set('dAmt','1300'); o = await txt('dOut'); check('net to gross', o.includes('£1,500.00'), o);
  await set('dAmt','abc'); o = await txt('dOut'); check('bad input msg', o.includes('Enter amounts'), o);
  await nav('cis-payment-and-deduction-statement/');
  await set('cName','Test Builders Ltd'); await set('cRef','123/AB45678'); await set('sName','Pat Roofer'); await set('sUtr','1122334455'); await set('pDate','2026-06-06'); await set('pGross','1000'); await set('pMat','200');
  o = await txt('doc'); check('statement content', o.includes('5 July 2026') && o.includes('£160.00') && o.includes('£840.00') && o.includes('1122334455'), o.slice(0,300));
  await set('sRate','30'); o = await txt('stMsg'); check('statement 30% needs vnum', o.includes('verification number'), o);
  await set('sVer','v1234567890/a'); o = await txt('doc'); check('vnum shown', o.includes('V1234567890/A') && o.includes('£240.00'), o.slice(0,400));
  await nav('cis-tax-month-calculator/');
  await set('tDate','2026-07-10'); o = await txt('tOut'); check('tax month Aug', o.includes('6 July 2026 to 5 August 2026') && o.includes('19 August 2026') && o.includes('Friday 21 August 2026') && o.includes('Month 4'), o);
  await nav('cis-tax-refund-calculator/');
  await set('rGross','30000'); await set('rExp','5000'); await set('rCis','6000'); o = await txt('rOut'); check('refund', o.includes('£25,000.00') && o.includes('£2,486.00') && o.includes('£745.80') && o.includes('£2,768.20'), o);
  await nav('reverse-charge-invoice-generator/');
  o = await txt('iDoc'); check('invoice default RC', o.includes('£2,100.00') && o.includes('£500.00') && o.toLowerCase().includes('reverse charge') && o.includes('-£400.00'), o);
  await set('iVat','standard20'); o = await txt('iDoc'); check('invoice std', o.includes('£2,600.00'), o);
  await ev('addLine()'); o = await ev("document.querySelectorAll('#iLines tr').length"); check('add line', o===3);
  await nav('construction-payment-dates-calculator/');
  await set('pdEnd','2026-10-02'); o = await txt('pdOut'); check('scheme dates', o.includes('Friday 9 October 2026') && o.includes('Monday 26 October 2026') && o.includes('Monday 19 October 2026') && o.includes('Tuesday 3 November 2026'), o);
  await set('pdMode','contract'); await set('pdDue','7'); await set('pdFinal','30'); o = await txt('pdOut'); check('contract dates', o.includes('8 November 2026'), o);
  await nav('late-payment-interest-calculator/');
  await set('lDue','2026-10-01'); await set('lPaid','2026-11-15'); await set('lAmt','2400'); await set('lBase','4'); o = await txt('lOut'); check('late interest', o.includes('45') && o.includes('£35.50') && o.includes('£70.00') && o.includes('£105.50'), o);

  await nav('cis-verification-checker/');
  await set('vStart','2026-12-16'); await set('vLast',''); o = await txt('vOut'); check('verify never -> yes', o.includes('Yes: verify'), o);
  await set('vLast','2024-05-05'); o = await txt('vOut'); check('verify in window -> no', o.includes("No: you don") && o.includes('6 April 2024'), o);
  await set('vLast','2024-04-05'); o = await txt('vOut'); check('verify before window -> yes', o.includes('Yes: verify'), o);
  await set('vLast',''); await ev("document.getElementById('vGroup').click()"); o = await txt('vOut'); check('verify group -> no', o.includes("No: you don"), o);
  // internal links resolve
  const fsx = require('fs'), pathx = require('path'); const root = pathx.join(__dirname, '..');
  const htmls = []; (function walk(d){ for (const f of fsx.readdirSync(d)) { if (f === '.git' || f === 'node_modules') continue; const fp = pathx.join(d, f); if (fsx.statSync(fp).isDirectory()) walk(fp); else if (f.endsWith('.html')) htmls.push(fp); } })(root);
  let broken = [];
  for (const fp of htmls) { const h = fsx.readFileSync(fp, 'utf8'); for (const mm of h.matchAll(/href="\/cis-tools\/([^"#]*)"/g)) { let t = pathx.join(root, mm[1]); if (mm[1] === '' || mm[1].endsWith('/')) t = pathx.join(t, 'index.html'); if (!fsx.existsSync(t)) broken.push(pathx.relative(root, fp) + ' -> ' + mm[1]); } }
  check('internal links resolve (' + htmls.length + ' html files)', broken.length === 0, broken.slice(0, 10).join(', '));
  const smx = fsx.readFileSync(pathx.join(root, 'sitemap.xml'), 'utf8'); check('sitemap has 26 urls', (smx.match(/<loc>/g) || []).length === 26, (smx.match(/<loc>/g) || []).length);
  const prods = {}; for (const fp of htmls) { const h = fsx.readFileSync(fp, 'utf8'); const m = h.match(/See the (CIS Contractor Kit|CIS Subbie Kit|Construction Get Paid Kit)/); if (m) prods[pathx.relative(root, fp)] = m[1]; }
  console.log('CTA map:', JSON.stringify(prods));
  out.forEach(l=>console.log(l)); console.log(out.filter(l=>l.startsWith('FAIL')).length+' failures of '+out.length);
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e=>{ console.log('ERR', e); chrome.kill(); process.exit(1); });
