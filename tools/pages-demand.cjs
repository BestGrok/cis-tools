/* Added 17 Dec 2026: late payment demand letter generator + related-links footer on every page */
module.exports = function (page, X) {
const { P, BASE, S } = X;

const form = '<form class="card noprint" onsubmit="return false"><div class="grid">' +
  '<div><label for="dFrom">Your business name</label><input id="dFrom" value="Your Business Ltd"></div>' +
  '<div><label for="dFromAddr">Your address</label><textarea id="dFromAddr" rows="2">1 Example Street&#10;Town&#10;AB1 2CD</textarea></div>' +
  '<div><label for="dTo">Customer (business) name</label><input id="dTo" value="Main Contractor Ltd"></div>' +
  '<div><label for="dToAddr">Customer address</label><textarea id="dToAddr" rows="2">2 Site Road&#10;Town&#10;EF3 4GH</textarea></div>' +
  '<div><label for="dStage">Type of letter</label><select id="dStage"><option value="1">1. Polite reminder (payment overdue)</option><option value="2" selected>2. Formal demand claiming interest</option><option value="3">3. Final demand before further action</option></select></div>' +
  '<div><label for="dInv">Invoice number(s)</label><input id="dInv" value="INV-1042"></div>' +
  '<div><label for="dJob">Job or site (optional)</label><input id="dJob" value="Plot 4, Oak Rise"></div>' +
  '<div><label for="dAmt">Amount outstanding, including VAT (£)</label><input id="dAmt" inputmode="decimal" value="2400"></div>' +
  '<div><label for="dDue">Date payment was due</label><input id="dDue" type="date"></div>' +
  '<div><label for="dDate">Date of letter</label><input id="dDate" type="date"></div>' +
  '<div><label for="dBase">Bank of England base rate (%)</label><input id="dBase" inputmode="decimal" value="4.00"><div class="hint" id="dRef"></div></div>' +
  '<div><label for="dDays">Days allowed to pay</label><input id="dDays" inputmode="numeric" value="7"></div>' +
  '<div><label for="dInt">Claim statutory interest and the fixed sum?</label><select id="dInt"><option value="1" selected>Yes (business customer)</option><option value="0">No, just the invoice</option></select></div>' +
  '<div><label for="dPay">How to pay (bank details or payment link)</label><textarea id="dPay" rows="2">Bank transfer to Your Business Ltd, sort code 00-00-00, account 00000000</textarea></div>' +
  '<div><label for="dSign">Signed by</label><input id="dSign" value="Your Name"></div>' +
  '</div><p><button type="button" onclick="window.print()">Print or save as PDF</button></p><div id="dMsg"></div></form><div id="dDoc" class="doc"></div>';

const script = "$('dDate').value=todayIso(); (function(){ var d=new Date(); d.setDate(d.getDate()-45); $('dDue').value=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); })(); " +
"function letter(){ var a=pv('dAmt'), due=CIS.parseDate($('dDue').value), ld0=CIS.parseDate($('dDate').value), b=parseFloat($('dBase').value), n=parseInt($('dDays').value,10), st=+$('dStage').value, wantInt=$('dInt').value==='1'; " +
"if (isNaN(a)||a<=0||!due||!ld0||!(b>=0)||!(n>=1)) { $('dDoc').innerHTML='<p class=\"err\">Check the amount, dates, base rate and days allowed.</p>'; return; } " +
"$('dRef').textContent='Use the rate in force on '+CIS.longDate(CIS.referenceDate(due))+' (the reference date for this debt).'; " +
"var r=CIS.lateInterest(a,due,ld0,b), late=ld0>due, claim=wantInt&&late, total=a+(claim?r.interest+r.compensation:0), by=CIS.addDays(ld0,n); " +
"$('dMsg').innerHTML = late ? '' : '<p class=\"warn\">The letter date is not after the due date, so the invoice isn\\'t overdue and no interest is added.</p>'; " +
"var title = st===1 ? 'Payment overdue: invoice ' : st===2 ? 'Formal demand for payment: invoice ' : 'Final demand before further action: invoice '; " +
"" +
"var job = $('dJob').value ? ' for ' + h($('dJob').value) : ''; " +
"var p1 = '<p>Dear Sir or Madam,</p><p>' + (st===1 ? 'I hope you are well. This is a reminder that ' : 'I am writing about ') + 'invoice <b>' + h($('dInv').value) + '</b>' + job + ' for <b>' + CIS.fmt(a) + '</b>, which was due on <b>' + CIS.longDate(due) + '</b>' + (late ? ' and is now <b>' + r.days + ' days</b> overdue' : '') + '. Our records show it has not been paid.</p>'; " +
"var tbl = '<table><tr><th>Invoice ' + h($('dInv').value) + ' outstanding</th><td class=\"n\">' + CIS.fmt(a) + '</td></tr>' + (claim ? '<tr><th>Statutory interest at ' + r.ratePct.toFixed(2) + '% a year (' + r.days + ' days to ' + CIS.longDate(ld0) + ')</th><td class=\"n\">' + CIS.fmt(r.interest) + '</td></tr><tr><th>Fixed debt recovery sum</th><td class=\"n\">' + CIS.fmt(r.compensation) + '</td></tr>' : '') + '<tr><th><b>Total due</b></th><td class=\"n\"><b>' + CIS.fmt(total) + '</b></td></tr></table>'; " +
"var pInt = claim ? '<p>Under the Late Payment of Commercial Debts (Interest) Act 1998, we are entitled to claim statutory interest on this debt at 8% plus the Bank of England base rate, together with a fixed sum towards debt recovery costs. ' + (st===1 ? 'We would rather not add these, so we would be grateful for payment straight away.' : 'These amounts are included above, and interest continues to accrue daily until payment.') + '</p>' : ''; " +
"if (claim && st===1) { tbl = '<table><tr><th>Invoice ' + h($('dInv').value) + ' outstanding</th><td class=\"n\">' + CIS.fmt(a) + '</td></tr></table><p class=\"hint\">If it stays unpaid, statutory interest of ' + CIS.fmt(r.interest) + ' and a fixed sum of ' + CIS.fmt(r.compensation) + ' can be added.</p>'; total=a; } " +
"var p2 = '<p>Please pay <b>' + CIS.fmt(total) + '</b> within <b>' + n + ' days</b>, by <b>' + CIS.longDate(by) + '</b>. ' + h($('dPay').value) + '.</p>'; " +
"var p3 = st===3 ? '<p>If payment is not received by that date, we will consider further steps to recover the debt without further notice. These may include suspending performance under the Housing Grants, Construction and Regeneration Act 1996 where it applies, adjudication, or a court claim. Any court claim may include statutory interest, the fixed recovery sum and court fees.</p>' : st===2 ? '<p>If there is a reason for the delay, or you dispute any part of this invoice, please tell us in writing before the date above. Otherwise, we may take further steps to recover the debt.</p>' : '<p>If you have already paid, please ignore this letter and accept our thanks. If there is a query on the invoice, please let us know.</p>'; " +
"var pQ = '<p>If this invoice is disputed, please say so in writing and explain which part.</p>'; " +
"$('dDoc').innerHTML = '<p>' + h($('dFrom').value) + '<br>' + h($('dFromAddr').value).replace(/\\n/g,'<br>') + '</p><p>' + h($('dTo').value) + '<br>' + h($('dToAddr').value).replace(/\\n/g,'<br>') + '</p><p>' + CIS.longDate(ld0) + '</p><h2>' + title + h($('dInv').value) + '</h2>' + p1 + tbl + pInt + p2 + p3 + '<p>Yours faithfully,</p><p style=\"margin-top:36px\">' + h($('dSign').value) + '<br>' + h($('dFrom').value) + '</p>'; } " +
"bind(['dFrom','dFromAddr','dTo','dToAddr','dStage','dInv','dJob','dAmt','dDue','dDate','dBase','dDays','dInt','dPay','dSign'], letter);";

const q = [
  ['Can I charge interest on a late invoice from another business?', 'Yes, if the debt is between businesses and your contract doesn\'t give its own substantial remedy for late payment. Statutory interest is 8% plus the Bank of England base rate, and you can also claim a fixed sum of £40, £70 or £100 depending on the size of the debt.'],
  ['Does this apply to domestic customers?', 'No. The Late Payment of Commercial Debts (Interest) Act 1998 covers business-to-business debts only. For a homeowner, choose "No, just the invoice" and give a reasonable deadline. Court claims against individuals follow the pre-action protocol for debt claims, which has its own letter and forms.'],
  ['Is a letter before action required?', 'For a business debtor, a clear written demand is good practice and helps show the court you tried to resolve it. Claims against individuals or sole traders follow the pre-action protocol, which expects a letter of claim and 30 days to respond.'],
  ['Should I send a reminder first?', 'Usually, yes. A polite reminder often gets paid without damaging the relationship. Move to the formal demand if it is ignored, then the final demand before adjudication or court.']
];
const faqHtml = qs => '<h2>Questions</h2>' + qs.map(x => '<h3>' + x[0] + '</h3><p>' + x[1] + '</p>').join('');
page({ path: 'late-payment-demand-letter/', title: 'Late Payment Demand Letter Generator UK: Free Reminder, Demand and Final Notice | CIS Tools UK',
  desc: 'Free late payment letter generator for UK trades and builders. Fill in the invoice, and it adds statutory interest (8% + base rate) and the fixed sum, then prints a reminder, formal demand or final demand as a PDF.',
  h1: 'Late payment demand letter generator', crumb: 'Late payment letter',
  lead: 'Fill in the overdue invoice and print a polite reminder, a formal demand or a final demand. Statutory interest and the fixed recovery sum are worked out for you.',
  body: form + '<h2>How to use the three letters</h2><ol><li><b>Polite reminder</b>, a few days after the due date. It asks for the invoice and mentions that interest can be claimed, without adding it yet.</li><li><b>Formal demand</b>, if the reminder is ignored. It adds statutory interest and the fixed sum, and asks for payment by a set date.</li><li><b>Final demand before further action</b>. It sets a last deadline and says what you may do next, such as suspension, adjudication or a court claim.</li></ol>' +
    '<h2>What goes in the total</h2><p>Interest = amount owed × (8% + reference base rate) × days late ÷ 365, plus a fixed sum of £40 (under £1,000), £70 (£1,000 to £9,999.99) or £100 (£10,000 or more). It uses the same method as the <a href="' + P + '/late-payment-interest-calculator/">late payment interest calculator</a>. Interest runs to the date of the letter, so if payment comes later you can add the extra days.</p>' +
    '<p>On construction contracts, you may also have the right to suspend work for non-payment after giving notice. See <a href="' + P + '/guides/pay-less-notice/">payment and pay less notices</a> and the <a href="' + P + '/construction-payment-dates-calculator/">payment dates calculator</a>. This letter is a template, not legal advice.</p>' + faqHtml(q),
  cta: 'paid', script: script,
  jsonld: [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Late payment demand letter generator', description: 'Create a printable late payment reminder, formal demand or final demand with statutory interest.', url: X.BASE + '/late-payment-demand-letter/', applicationCategory: 'BusinessApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' }, inLanguage: 'en-GB' },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: q.map(x => ({ '@type': 'Question', name: x[0], acceptedAnswer: { '@type': 'Answer', text: x[1] } })) }],
  sources: [S.late, S.latecost, S.boe, S.act] });
};
