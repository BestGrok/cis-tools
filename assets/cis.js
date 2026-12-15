/* cis.js: shared CIS / construction payment logic. Plain ES5 so it can be inlined in offline tools.
   Sources: HMRC CIS340; GOV.UK CIS contractor guide; VATREVCON37100; Housing Grants, Construction and
   Regeneration Act 1996 ss.110-116 and the Scheme for Construction Contracts (England and Wales) 1998;
   Late Payment of Commercial Debts (Interest) Act 1998. All money is held in whole pence. */
(function (root) {
var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
var DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
/* England & Wales bank holidays from GOV.UK bank-holidays.json (2025-2029) */
var BANK_HOLS = ["2025-01-01","2025-04-18","2025-04-21","2025-05-05","2025-05-26","2025-08-25","2025-12-25","2025-12-26","2026-01-01","2026-04-03","2026-04-06","2026-05-04","2026-05-25","2026-08-31","2026-12-25","2026-12-28","2027-01-01","2027-03-26","2027-03-29","2027-05-03","2027-05-31","2027-08-30","2027-12-27","2027-12-28","2028-01-03","2028-04-14","2028-04-17","2028-05-01","2028-05-29","2028-08-28","2028-12-25","2028-12-26","2029-01-01","2029-03-30","2029-04-02","2029-05-07","2029-05-28","2029-08-27","2029-12-25","2029-12-26"];
var BH = {}; for (var i = 0; i < BANK_HOLS.length; i++) BH[BANK_HOLS[i]] = 1;

function toPence(v){
  if (v === null || v === undefined) return 0;
  var s = String(v).replace(/[£,\s]/g, "");
  if (s === "") return 0;
  if (!/^-?\d*(\.\d{0,2})?$/.test(s) || s === "-" || s === ".") return NaN;
  var neg = s.charAt(0) === "-"; if (neg) s = s.slice(1);
  var parts = s.split("."); var p = parseInt(parts[0] || "0", 10) * 100 + parseInt(((parts[1] || "") + "00").slice(0, 2), 10);
  return neg ? -p : p;
}
function fmt(p){
  var neg = p < 0; p = Math.abs(Math.round(p));
  var s = (Math.floor(p / 100)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + ("0" + (p % 100)).slice(-2);
  return (neg ? "-£" : "£") + s;
}
function plain(p){ p = Math.round(p); return (p < 0 ? "-" : "") + Math.floor(Math.abs(p) / 100) + "." + ("0" + (Math.abs(p) % 100)).slice(-2); }
function parseDate(s){ var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; var d = new Date(Date.UTC(+m[1], +m[2]-1, +m[3])); return (d.getUTCMonth() === +m[2]-1) ? d : null; }
function iso(d){ return d.toISOString().slice(0, 10); }
function longDate(d){ return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear(); }
function dayName(d){ return DAYS[d.getUTCDay()]; }
function addDays(d, n){ return new Date(d.getTime() + n * 86400000); }
function daysBetween(a, b){ return Math.round((b.getTime() - a.getTime()) / 86400000); }
function isBankHol(d){ return !!BH[iso(d)]; }
function isWorkingDay(d){ var w = d.getUTCDay(); return w !== 0 && w !== 6 && !isBankHol(d); }
function lastWorkingDayOnOrBefore(d){ while (!isWorkingDay(d)) d = addDays(d, -1); return d; }
function bankHolsKnown(d){ var y = d.getUTCFullYear(); return y >= 2025 && y <= 2029; }

/* ---- CIS ---- */
var RATES = { gross: 0, net: 20, higher: 30 };
/* Tax month runs 6th to 5th. Returns the 5th that ends the tax month containing d. */
function taxMonthEnd(d){
  var y = d.getUTCFullYear(), m = d.getUTCMonth();
  if (d.getUTCDate() >= 6) { m += 1; if (m > 11) { m = 0; y += 1; } }
  return new Date(Date.UTC(y, m, 5));
}
function taxMonthStart(end){ var y = end.getUTCFullYear(), m = end.getUTCMonth() - 1; if (m < 0) { m = 11; y -= 1; } return new Date(Date.UTC(y, m, 6)); }
/* Tax year 2026 means 6 April 2026 to 5 April 2027 */
function taxYear(d){ var y = d.getUTCFullYear(); return (d.getUTCMonth() > 3 || (d.getUTCMonth() === 3 && d.getUTCDate() >= 6)) ? y : y - 1; }
function tyLabel(y){ return y + "/" + String(y + 1).slice(-2); }
/* Month number within the tax year: 6 Apr-5 May = month 1 */
function taxMonthNo(end){ var n = end.getUTCMonth() - 4 + 1; if (n <= 0) n += 12; return n; }
/* Deadlines for the tax month ending on 'end' (the 5th). Return and statements by the 19th; payment by the 22nd
   (cleared electronic funds, moved back to the last working day if the 22nd is a weekend/bank holiday) or 19th by post. */
function deadlines(end){
  var y = end.getUTCFullYear(), m = end.getUTCMonth();
  var d19 = new Date(Date.UTC(y, m, 19)), d22 = new Date(Date.UTC(y, m, 22));
  return { returnDue: d19, statementsDue: d19, payElectronic: lastWorkingDayOnOrBefore(d22), payElectronicNominal: d22, payPost: d19 };
}
/* Deduction = rate x (gross excl. VAT - materials), rounded DOWN to the penny. */
function calc(grossP, matP, rate){
  if (!(grossP >= 0)) return { error: "Enter the gross amount (excluding VAT)." };
  if (!(matP >= 0)) return { error: "Materials can't be negative." };
  if (matP > grossP) return { error: "Materials can't be more than the gross amount." };
  var liable = grossP - matP;
  var ded = Math.floor(liable * rate / 100);
  return { gross: grossP, materials: matP, liable: liable, deduction: ded, net: grossP - ded, rate: rate };
}
/* Work backwards from the net amount received to the gross (for subcontractors checking a payment). */
function grossFromNet(netP, matP, rate){
  if (!(netP >= 0) || !(matP >= 0)) return { error: "Enter positive amounts." };
  if (rate === 0) return calc(netP, Math.min(matP, netP), 0);
  /* net = g - floor((g-m)*r/100). Search near the exact answer. */
  var g0 = Math.round((netP * 100 - matP * rate) / (100 - rate));
  for (var g = g0 + 2; g >= g0 - 2; g--) { if (g < matP) continue; var c = calc(g, matP, rate); if (c.net === netP) return c; }
  return { error: "No exact gross matches that net figure. Check the materials amount and rate." };
}
function utrOk(u){ return /^\d{10}$/.test(String(u || "").replace(/\s/g, "")); }
function vnumOk(v){ return /^V\d{10}(\/?[A-Z]{1,2})?$/i.test(String(v || "").replace(/\s/g, "")); }

/* ---- Reverse charge VAT (construction) ---- */
/* VAT on the VAT-exclusive price at rate% (20 standard, 5 reduced), shown for information only. HMRC rounding: to the nearest penny overall (half up). */
function vatOn(netP, rate){ return Math.round(netP * rate / 100); }
/* A subcontractor invoice: labour and materials lines (pence), VAT treatment and CIS rate. */
function invoiceTotals(lines, opts){
  opts = opts || {}; var vatMode = opts.vatMode || "none"; /* none | standard | reverse */
  var cisRate = opts.cisRate || 0, labour = 0, materials = 0;
  for (var i = 0; i < lines.length; i++) {
    var L = lines[i], amt = Math.round(L.qty * L.unit);
    if (!(amt >= 0)) return { error: "Line " + (i + 1) + " needs a quantity and price." };
    if (L.kind === "materials") materials += amt; else labour += amt;
  }
  var net = labour + materials, vatRate = opts.vatRate == null ? 20 : opts.vatRate;
  var vat = vatMode === "none" ? 0 : vatOn(net, vatRate);
  var vatCharged = vatMode === "standard" ? vat : 0;
  var cis = calc(net, materials, cisRate);
  var payable = net + vatCharged - (cisRate ? cis.deduction : 0);
  return { labour: labour, materials: materials, net: net, vatRate: vatRate, vat: vat, vatCharged: vatCharged, vatReverse: vatMode === "reverse" ? vat : 0, cisDeduction: cisRate ? cis.deduction : 0, payable: payable };
}
var RC_WORDING = "Reverse charge: customer to pay the VAT to HMRC (VAT Act 1994 Section 55A applies).";

/* ---- Subcontractor tax estimate (England, Wales & NI rates, sole trader) ---- */
var TAX_YEARS = {
  2025: { pa: 1257000, basic: 3770000, addl: 12514000, taper: 10000000, rates: [20, 40, 45], c4lower: 1257000, c4upper: 5027000, c4main: 6, c4add: 2 },
  2026: { pa: 1257000, basic: 3770000, addl: 12514000, taper: 10000000, rates: [20, 40, 45], c4lower: 1257000, c4upper: 5027000, c4main: 6, c4add: 2 }
};
function incomeTax(totalIncomeP, ty){
  var T = TAX_YEARS[ty]; if (!T) return null;
  var pa = T.pa; if (totalIncomeP > T.taper) pa = Math.max(0, pa - Math.floor((totalIncomeP - T.taper) / 2));
  var taxable = Math.max(0, totalIncomeP - pa);
  var b = Math.min(taxable, T.basic), h = Math.min(Math.max(0, taxable - T.basic), Math.max(0, T.addl - T.basic)), a = Math.max(0, taxable - T.addl);
  /* additional-rate threshold applies to taxable income over 125,140 (as total income); with no PA, basic band 37,700 then higher to 125,140 */
  return { personalAllowance: pa, taxable: taxable, basicBand: b, higherBand: h, addlBand: a, tax: Math.floor(b * T.rates[0] / 100) + Math.floor(h * T.rates[1] / 100) + Math.floor(a * T.rates[2] / 100) };
}
function class4(profitP, ty){
  var T = TAX_YEARS[ty]; if (!T) return null;
  var main = Math.max(0, Math.min(profitP, T.c4upper) - T.c4lower), add = Math.max(0, profitP - T.c4upper);
  return Math.floor(main * T.c4main / 100) + Math.floor(add * T.c4add / 100);
}
/* inputs (pence): turnover (gross CIS + other self-employed income, excl VAT), expenses, cisDeducted, payeIncome, payeTax */
function refundEstimate(x, ty){
  var profit = Math.max(0, (x.turnover || 0) - (x.expenses || 0));
  var total = profit + (x.payeIncome || 0);
  var it = incomeTax(total, ty); if (!it) return { error: "Unsupported tax year." };
  var nic = class4(profit, ty);
  var bill = it.tax + nic, paid = (x.cisDeducted || 0) + (x.payeTax || 0);
  return { profit: profit, totalIncome: total, incomeTax: it.tax, personalAllowance: it.personalAllowance, class4: nic, bill: bill, paid: paid, refund: paid - bill };
}

/* ---- Construction Act payment timetable ---- */
/* s116: periods run from the day after the start date and exclude Christmas Day, Good Friday and bank holidays. */
function addActDays(d, n){ var step = n < 0 ? -1 : 1, left = Math.abs(n); while (left > 0) { d = addDays(d, step); if (!isBankHol(d)) left--; } return d; }
/* Scheme (E&W) Part II: due = later of (end of period + 7 days) and the claim date; final date = due + 17 days;
   payer's payment notice within 5 days after due date; pay less notice no later than 7 days before final date. */
function schemeDates(periodEnd, claimDate){
  var due7 = addActDays(periodEnd, 7);
  var due = claimDate && claimDate > due7 ? claimDate : due7;
  var finalDate = addActDays(due, 17);
  return { due: due, paymentNotice: addActDays(due, 5), finalDate: finalDate, payLessNotice: addActDays(finalDate, -7), suspendNoticeFrom: addActDays(finalDate, 1), suspendEarliest: addActDays(addActDays(finalDate, 1), 7) };
}
/* Contract-defined: due = days after the application/period end; final = days after due; pay less = days before final */
function contractDates(start, dueAfter, finalAfter, payLessBefore, noticeAfter){
  var due = addActDays(start, dueAfter), fin = addActDays(due, finalAfter);
  return { due: due, paymentNotice: addActDays(due, noticeAfter == null ? 5 : noticeAfter), finalDate: fin, payLessNotice: addActDays(fin, -payLessBefore), suspendNoticeFrom: addActDays(fin, 1), suspendEarliest: addActDays(addActDays(fin, 1), 7) };
}

/* ---- Late Payment of Commercial Debts (Interest) Act 1998 ---- */
function fixedCompensation(debtP){ return debtP >= 1000000 ? 10000 : debtP >= 100000 ? 7000 : 4000; }
/* interest = debt x (8% + reference base rate) x days late / 365, simple interest, rounded down to the penny */
function lateInterest(debtP, dueDate, paidDate, baseRatePct){
  var days = Math.max(0, daysBetween(dueDate, paidDate));
  var rate = 8 + baseRatePct;
  var daily = debtP * rate / 100 / 365;
  return { days: days, ratePct: rate, dailyP: daily, interest: Math.floor(daily * days), compensation: days > 0 ? fixedCompensation(debtP) : 0 };
}
/* Reference rate: base rate in force on 31 Dec (for 1 Jan-30 Jun) or 30 Jun (for 1 Jul-31 Dec) */
function referenceDate(dueDate){ var y = dueDate.getUTCFullYear(); return dueDate.getUTCMonth() < 6 ? new Date(Date.UTC(y - 1, 11, 31)) : new Date(Date.UTC(y, 5, 30)); }

var api = { MONTHS: MONTHS, RATES: RATES, BANK_HOLS: BANK_HOLS, toPence: toPence, fmt: fmt, plain: plain, parseDate: parseDate, iso: iso, longDate: longDate, dayName: dayName, addDays: addDays, daysBetween: daysBetween, isBankHol: isBankHol, isWorkingDay: isWorkingDay, lastWorkingDayOnOrBefore: lastWorkingDayOnOrBefore, bankHolsKnown: bankHolsKnown, taxMonthEnd: taxMonthEnd, taxMonthStart: taxMonthStart, taxYear: taxYear, tyLabel: tyLabel, taxMonthNo: taxMonthNo, deadlines: deadlines, calc: calc, grossFromNet: grossFromNet, utrOk: utrOk, vnumOk: vnumOk, vatOn: vatOn, invoiceTotals: invoiceTotals, RC_WORDING: RC_WORDING, TAX_YEARS: TAX_YEARS, incomeTax: incomeTax, class4: class4, refundEstimate: refundEstimate, addActDays: addActDays, schemeDates: schemeDates, contractDates: contractDates, fixedCompensation: fixedCompensation, lateInterest: lateInterest, referenceDate: referenceDate };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CIS = api;
})(this);
