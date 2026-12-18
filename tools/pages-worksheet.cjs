/* Added 18 Dec 2026: CIS300 monthly return worksheet */
module.exports = function (page, X) {
const { P, BASE, S, app, faq, faqHtml } = X;

const row = (n, name, utr, vn, g, m, r) => '<tr>' +
  '<td><input class="wName" aria-label="Subcontractor ' + n + ' name" value="' + name + '"></td>' +
  '<td><input class="wUtr" aria-label="Subcontractor ' + n + ' UTR" inputmode="numeric" value="' + utr + '"></td>' +
  '<td><input class="wVn" aria-label="Subcontractor ' + n + ' verification number" value="' + vn + '"></td>' +
  '<td><input class="wGross" aria-label="Subcontractor ' + n + ' gross paid" inputmode="decimal" value="' + g + '"></td>' +
  '<td><input class="wMat" aria-label="Subcontractor ' + n + ' materials" inputmode="decimal" value="' + m + '"></td>' +
  '<td><select class="wRate" aria-label="Subcontractor ' + n + ' deduction rate"><option value="20"' + (r === 20 ? ' selected' : '') + '>20%</option><option value="30"' + (r === 30 ? ' selected' : '') + '>30%</option><option value="0"' + (r === 0 ? ' selected' : '') + '>0% (gross)</option></select></td>' +
  '<td class="noprint"><button type="button" class="wDel" aria-label="Remove subcontractor ' + n + '">Remove</button></td></tr>';

const form = '<form class="card noprint" onsubmit="return false" id="wForm"><div class="grid">' +
  '<div><label for="wCon">Contractor name</label><input id="wCon" value="Your Business Ltd"></div>' +
  '<div><label for="wRef">Employer tax reference (optional)</label><input id="wRef" placeholder="123/AB45678"></div>' +
  '<div><label for="wDay">Any day in the tax month you\'re reporting</label><input id="wDay" type="date"></div>' +
  '<div><label for="wNil"><input id="wNil" type="checkbox" style="width:auto"> No payments to subcontractors this month (nil return)</label></div>' +
  '</div>' +
  '<div style="overflow-x:auto"><table class="tbl" id="wTbl"><thead><tr><th>Subcontractor</th><th>UTR</th><th>Verification no. (30% only)</th><th>Gross paid, excl. VAT (£)</th><th>Materials (£)</th><th>Rate</th><th class="noprint"></th></tr></thead><tbody>' +
  row(1, 'A Builder', '1234567890', '', '2000', '500', 20) +
  row(2, 'B Groundworks Ltd', '2234567890', 'V1234567890', '1500', '0', 30) +
  row(3, 'C Electrical', '3234567890', '', '1000', '200', 0) +
  '</tbody></table></div>' +
  '<p><button type="button" id="wAdd">+ Add subcontractor</button> <button type="button" id="wCsv">Download CSV</button> <button type="button" onclick="window.print()">Print or save as PDF</button></p>' +
  '<div class="hint">Rows are only in this page while it\'s open. Download the CSV to keep them.</div></form>' +
  '<div id="wOut" class="out" aria-live="polite"></div><div id="wDoc" class="doc"></div>';

const script = [
"(function(){",
"  var tb = document.querySelector('#wTbl tbody'), csvText = '';",
"  (function(){ var d = new Date(); d.setMonth(d.getMonth() - 1); $('wDay').value = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })();",
"  function num(v){ return CIS.toPence(v); }",
"  function calcRows(){",
"    var nil = $('wNil').checked, out = [], errs = [], warns = [];",
"    var t = { gross: 0, mat: 0, ded: 0, net: 0, n: 0, by: { 20: 0, 30: 0, 0: 0 } };",
"    if (nil) return { rows: out, errs: errs, warns: warns, t: t, nil: true };",
"    Array.prototype.forEach.call(tb.rows, function(tr, i){",
"      var name = tr.querySelector('.wName').value.trim(), utr = tr.querySelector('.wUtr').value.trim(), vn = tr.querySelector('.wVn').value.trim();",
"      var g = num(tr.querySelector('.wGross').value), m = num(tr.querySelector('.wMat').value), r = +tr.querySelector('.wRate').value;",
"      if (!name && !utr && !tr.querySelector('.wGross').value.trim()) return;",
"      var k = 'Row ' + (i + 1) + (name ? ' (' + name + ')' : '') + ': ';",
"      if (!name) errs.push(k + 'enter the subcontractor\\'s name.');",
"      if (!CIS.utrOk(utr)) warns.push(k + 'the UTR should be 10 digits.');",
"      if (isNaN(g) || g < 0) { errs.push(k + 'enter the gross amount paid.'); return; }",
"      if (isNaN(m) || m < 0) m = 0;",
"      if (m > g) { errs.push(k + 'materials can\\'t be more than the gross amount.'); return; }",
"      if (r === 30 && !CIS.vnumOk(vn)) warns.push(k + 'a 30% deduction needs the verification number HMRC gave you (like V1234567890 or V1234567890/AB).');",
"      var c = CIS.calc(g, m, r);",
"      out.push({ name: name, utr: utr, vn: r === 30 ? vn : '', gross: g, mat: m, rate: r, ded: c.deduction, net: c.net });",
"      t.gross += g; t.mat += m; t.ded += c.deduction; t.net += c.net; t.n++; t.by[r] += c.deduction;",
"    });",
"    return { rows: out, errs: errs, warns: warns, t: t, nil: false };",
"  }",
"  function render(){",
"    var d = CIS.parseDate($('wDay').value);",
"    if (!d) { $('wOut').innerHTML = '<p class=\"err\">Pick a day in the tax month.</p>'; $('wDoc').innerHTML = ''; return; }",
"    var end = CIS.taxMonthEnd(d), start = CIS.taxMonthStart(end), dl = CIS.deadlines(end), x = calcRows(), t = x.t;",
"    var period = CIS.longDate(start) + ' to ' + CIS.longDate(end);",
"    var head = '<h2>CIS300 worksheet: tax month ' + CIS.taxMonthNo(end) + ' of ' + CIS.tyLabel(CIS.taxYear(end)) + '</h2>' +",
"      '<p><b>' + h($('wCon').value) + '</b>' + ($('wRef').value ? ' · Employer tax reference ' + h($('wRef').value) : '') + '<br>Payments made ' + period + ' (month ending ' + CIS.longDate(end) + ')</p>';",
"    var dlh = '<table class=\"res\"><tr><th>Return (and statements) due</th><td>' + ld(dl.returnDue) + '</td></tr>' +",
"      '<tr><th>Pay HMRC by (electronic, cleared)</th><td>' + ld(dl.payElectronic) + (CIS.iso(dl.payElectronic) !== CIS.iso(dl.payElectronicNominal) ? ' (the 22nd is not a working day)' : '') + '</td></tr>' +",
"      '<tr><th>Pay HMRC by (cheque by post)</th><td>' + ld(dl.payPost) + '</td></tr></table>';",
"    var body;",
"    if (x.nil) body = '<p class=\"big\">Nil return: no payments to subcontractors in this tax month.</p><p>From 6 April 2026, mainstream contractors must file a nil return for a month with no payments, unless they\\'ve told HMRC in advance that they\\'re inactive.</p>';",
"    else if (!x.rows.length) body = '<p>Add at least one subcontractor, or tick the nil return box.</p>';",
"    else {",
"      body = '<table class=\"tbl\"><thead><tr><th>Subcontractor</th><th>UTR</th><th>Verification no.</th><th class=\"n\">Gross paid</th><th class=\"n\">Materials</th><th class=\"n\">Rate</th><th class=\"n\">Deducted</th><th class=\"n\">Net paid</th></tr></thead><tbody>' +",
"        x.rows.map(function(r){ return '<tr><td>' + h(r.name) + '</td><td>' + h(r.utr) + '</td><td>' + h(r.vn) + '</td><td class=\"n\">' + CIS.fmt(r.gross) + '</td><td class=\"n\">' + CIS.fmt(r.mat) + '</td><td class=\"n\">' + r.rate + '%</td><td class=\"n\">' + CIS.fmt(r.ded) + '</td><td class=\"n\">' + CIS.fmt(r.net) + '</td></tr>'; }).join('') +",
"        '</tbody><tfoot><tr><th colspan=\"3\">Totals (' + t.n + ' subcontractor' + (t.n === 1 ? '' : 's') + ')</th><th class=\"n\">' + CIS.fmt(t.gross) + '</th><th class=\"n\">' + CIS.fmt(t.mat) + '</th><th></th><th class=\"n\">' + CIS.fmt(t.ded) + '</th><th class=\"n\">' + CIS.fmt(t.net) + '</th></tr></tfoot></table>' +",
"        '<table class=\"res\"><tr><th>Deductions at 20%</th><td class=\"n\">' + CIS.fmt(t.by[20]) + '</td></tr><tr><th>Deductions at 30%</th><td class=\"n\">' + CIS.fmt(t.by[30]) + '</td></tr><tr class=\"tot\"><th>Total to pay HMRC for this month</th><td class=\"n\">' + CIS.fmt(t.ded) + '</td></tr></table>';",
"    }",
"    var msg = x.errs.map(function(e){ return '<p class=\"err\">' + h(e) + '</p>'; }).join('') + x.warns.map(function(e){ return '<p class=\"warn\">' + h(e) + '</p>'; }).join('');",
"    $('wOut').innerHTML = msg;",
"    $('wDoc').innerHTML = head + body + dlh + '<p class=\"hint\">Worksheet only: file the return itself in HMRC\\'s CIS online service or with CIS software. Figures are a guide and not tax advice.</p>';",
"    var q = function(s){ s = String(s); return /[\",\\n]/.test(s) ? '\"' + s.replace(/\"/g, '\"\"') + '\"' : s; };",
"    var p = function(v){ return (v / 100).toFixed(2); };",
"    csvText = 'CIS300 worksheet,' + q($('wCon').value) + '\\r\\nTax month,' + q(period) + '\\r\\n' + (x.nil ? 'Nil return,yes\\r\\n' :",
"      'Subcontractor,UTR,Verification number,Gross paid,Materials,Rate %,Deducted,Net paid\\r\\n' + x.rows.map(function(r){ return [q(r.name), q(r.utr), q(r.vn), p(r.gross), p(r.mat), r.rate, p(r.ded), p(r.net)].join(','); }).join('\\r\\n') +",
"      '\\r\\nTotals,,,' + p(t.gross) + ',' + p(t.mat) + ',,' + p(t.ded) + ',' + p(t.net) + '\\r\\n');",
"  }",
"  function hook(){ Array.prototype.forEach.call(tb.querySelectorAll('input,select'), function(el){ el.oninput = render; el.onchange = render; }); Array.prototype.forEach.call(tb.querySelectorAll('.wDel'), function(b){ b.onclick = function(){ b.closest('tr').remove(); render(); }; }); }",
"  $('wAdd').onclick = function(){ var tr = document.createElement('tr'); tr.innerHTML = '<td><input class=\"wName\" aria-label=\"Subcontractor name\"></td><td><input class=\"wUtr\" aria-label=\"Subcontractor UTR\" inputmode=\"numeric\"></td><td><input class=\"wVn\" aria-label=\"Verification number\"></td><td><input class=\"wGross\" aria-label=\"Gross paid\" inputmode=\"decimal\"></td><td><input class=\"wMat\" aria-label=\"Materials\" inputmode=\"decimal\"></td><td><select class=\"wRate\" aria-label=\"Deduction rate\"><option value=\"20\" selected>20%</option><option value=\"30\">30%</option><option value=\"0\">0% (gross)</option></select></td><td class=\"noprint\"><button type=\"button\" class=\"wDel\" aria-label=\"Remove subcontractor\">Remove</button></td>'; tb.appendChild(tr); hook(); render(); };",
"  $('wCsv').onclick = function(){ var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csvText], { type: 'text/csv' })); a.download = 'cis300-worksheet.csv'; document.body.appendChild(a); a.click(); a.remove(); };",
"  ['wCon', 'wRef', 'wDay', 'wNil'].forEach(function(id){ $(id).addEventListener('input', render); $(id).addEventListener('change', render); });",
"  hook(); render();",
"})();"
].join('\n');

const q = [
  ['What goes on a CIS300 monthly return?', 'For each subcontractor you paid in the tax month: their name, their UTR, the verification number if you deducted at 30%, the total paid, the cost of materials, and the amount deducted. You also make the declarations about employment status and verification. This worksheet lays out those figures so you can copy them into the return.'],
  ['Which payments go in which month?', 'CIS tax months run from the 6th to the 5th. A payment made on 5 December belongs to the month ending 5 December; one made on 6 December goes in the next month, which ends 5 January.'],
  ['When is the return due?', 'By the 19th of the same month the tax month ends in. Deductions must reach HMRC by the 22nd if paid electronically (brought forward if the 22nd is a weekend or bank holiday) or by the 19th by post.'],
  ['What if I paid no subcontractors?', 'From 6 April 2026, mainstream contractors must file a nil return for any month with no payments, unless they have told HMRC in advance that they will be inactive.'],
  ['Does this file the return for me?', 'No. It prepares and checks the figures. You still submit the CIS300 through HMRC\'s CIS online service or recognised CIS software.']
];
page({ path: 'cis300-monthly-return-worksheet/', title: 'CIS300 Monthly Return Worksheet: Free Figures, Totals and Deadlines | CIS Tools UK',
  desc: 'Free CIS300 monthly return worksheet for UK contractors. List the subcontractors you paid, and it works out each CIS deduction, the totals to report and pay HMRC, and the return and payment deadlines. Download as CSV or PDF.',
  h1: 'CIS300 monthly return worksheet', crumb: 'CIS300 worksheet',
  lead: 'List every subcontractor you paid in a tax month. The worksheet works out each deduction, the totals for your CIS300 return and the amount to pay HMRC, and shows the deadlines.',
  body: form +
    '<h2>How to use it for your return</h2><ol><li>Pick any day in the tax month you\'re reporting. Tax months run from the 6th to the 5th.</li><li>Add one row per subcontractor, with the <b>total</b> paid to them in that month, excluding VAT, and the materials they paid for.</li><li>Choose the rate HMRC gave you when you verified them: 20%, 30%, or 0% for gross payment status.</li><li>Check the warnings, then copy the figures into your CIS300 return. Download the CSV or print it for your records.</li></ol>' +
    '<h2>How each deduction is worked out</h2><p>Deduction = rate × (gross paid excluding VAT − materials), rounded down to the penny. For example, £2,000 gross with £500 of materials at 20% gives £300.00 deducted, and £1,500 gross with no materials at 30% gives £450.00. With the default rows, the total to pay HMRC is <b>£750.00</b>.</p>' +
    '<p>Need the detail on one subcontractor? Use the <a href="' + P + '/cis-deduction-calculator/">CIS deduction calculator</a>. To give each subcontractor their statement by the 19th, use the <a href="' + P + '/cis-payment-and-deduction-statement/">payment and deduction statement generator</a>. All the dates for the year are on the <a href="' + P + '/guides/cis300-deadline/">CIS300 deadlines</a> page, and months with no payments are covered in <a href="' + P + '/guides/cis-nil-return/">CIS nil returns</a>.</p>' +
    faqHtml(q),
  cta: 'kit', script: script,
  jsonld: [app('CIS300 monthly return worksheet', 'Prepare the subcontractor figures, deductions and deadlines for a CIS300 monthly return.', 'cis300-monthly-return-worksheet/'), faq(q)],
  sources: [S.returns, S.pay, S.simp, S.cis340] });
};
