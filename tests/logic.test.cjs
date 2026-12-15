const C = require("../assets/cis.js");
let pass = 0, fail = 0;
function t(name, got, exp){ const ok = JSON.stringify(got) === JSON.stringify(exp); ok ? pass++ : fail++; if (!ok) console.log("FAIL", name, "got", JSON.stringify(got), "expected", JSON.stringify(exp)); }
const D = C.parseDate;
// CIS340-style example: £1,000 labour + £500 materials, 20%
let r = C.calc(150000, 50000, 20); t("calc 20%", [r.liable, r.deduction, r.net], [100000, 20000, 130000]);
r = C.calc(12345, 0, 20); t("round down", r.deduction, 2469);
r = C.calc(33333, 1111, 30); t("30% round down", r.deduction, 9666);
t("gross 0%", C.calc(100000, 0, 0).deduction, 0);
t("mat > gross err", !!C.calc(100, 200, 20).error, true);
t("toPence", [C.toPence("£1,234.56"), C.toPence("0.1"), isNaN(C.toPence("1.234")), isNaN(C.toPence("-"))], [123456, 10, true, true]);
t("fmt", [C.fmt(123456), C.fmt(-5), C.fmt(0)], ["£1,234.56", "-£0.05", "£0.00"]);
// tax months
t("tm 5 Jun", C.iso(C.taxMonthEnd(D("2026-06-05"))), "2026-06-05");
t("tm 6 Jun", C.iso(C.taxMonthEnd(D("2026-06-06"))), "2026-07-05");
t("tm 20 Dec", C.iso(C.taxMonthEnd(D("2026-12-20"))), "2027-01-05");
t("tm month no Jan", C.taxMonthNo(D("2027-01-05")), 9);
t("tm month no May", C.taxMonthNo(D("2026-05-05")), 1);
t("tm month no Apr", C.taxMonthNo(D("2027-04-05")), 12);
t("tax year", [C.taxYear(D("2026-04-05")), C.taxYear(D("2026-04-06"))], [2025, 2026]);
// deadlines: GOV.UK example 6 May-5 June -> 19 June
let dl = C.deadlines(D("2026-06-05")); t("return 19 Jun", C.iso(dl.returnDue), "2026-06-19");
t("pay 22 Jun 2026 (Mon)", C.iso(dl.payElectronic), "2026-06-22");
dl = C.deadlines(D("2026-08-05")); t("22 Aug 2026 Sat -> Fri 21", C.iso(dl.payElectronic), "2026-08-21");
dl = C.deadlines(D("2026-11-05")); t("22 Nov 2026 Sun -> Fri 20", C.iso(dl.payElectronic), "2026-11-20");
// gross from net
let g = C.grossFromNet(130000, 50000, 20); t("gross from net", g.gross, 150000);
g = C.grossFromNet(10000, 0, 20); t("gross from net 100", g.gross, 12500);
for (let i = 0; i < 2000; i++) { const gross = Math.floor(Math.random()*500000), m = Math.floor(Math.random()*gross); for (const rate of [20, 30]) { const c = C.calc(gross, m, rate), b = C.grossFromNet(c.net, m, rate); if (b.error || b.net !== c.net) { fail++; console.log("FAIL roundtrip", gross, m, rate); } } } pass++;
// invoice: TaxEase example £2,000 labour + £500 materials, reverse charge, 20% CIS -> VAT 500 info, deduction 400, due 2100
let inv = C.invoiceTotals([{kind:"labour",qty:1,unit:200000},{kind:"materials",qty:1,unit:50000}], {vatMode:"reverse", cisRate:20});
t("rc invoice", [inv.net, inv.vatReverse, inv.vatCharged, inv.cisDeduction, inv.payable], [250000, 50000, 0, 40000, 210000]);
inv = C.invoiceTotals([{kind:"labour",qty:1,unit:200000},{kind:"materials",qty:1,unit:50000}], {vatMode:"standard", cisRate:20});
t("std vat invoice", [inv.vatCharged, inv.payable], [50000, 260000]);
inv = C.invoiceTotals([{kind:"labour",qty:2.5,unit:18000}], {vatMode:"none", cisRate:30});
t("qty decimal", [inv.net, inv.cisDeduction, inv.payable], [45000, 13500, 31500]);
// tax estimate 2026/27
t("IT 30k", C.incomeTax(3000000, 2026).tax, 348600);
t("IT 60k", C.incomeTax(6000000, 2026).tax, 1143200);
t("IT 110k PA", C.incomeTax(11000000, 2026).personalAllowance, 757000);
t("IT 130k", C.incomeTax(13000000, 2026).tax, Math.floor(3770000*0.2) + Math.floor((12514000-3770000)*0.4) + Math.floor((13000000-12514000)*0.45));
t("C4 30k", C.class4(3000000, 2026), 104580);
t("C4 60k", C.class4(6000000, 2026), 226200 + 19460);
let e = C.refundEstimate({ turnover: 3000000, expenses: 500000, cisDeducted: 600000 }, 2026);
t("refund est", [e.profit, e.incomeTax, e.class4, e.refund], [2500000, 248600, 74580, 600000 - 248600 - 74580]);
// Scheme dates. Lode example: due 9 Oct -> final 26 Oct, pay less 19 Oct (no bank hols)
let s = C.schemeDates(D("2026-10-02"), null); t("scheme due", C.iso(s.due), "2026-10-09");
t("scheme final", C.iso(s.finalDate), "2026-10-26"); t("scheme payless", C.iso(s.payLessNotice), "2026-10-19"); t("scheme notice", C.iso(s.paymentNotice), "2026-10-14");
t("suspend", [C.iso(s.suspendNoticeFrom), C.iso(s.suspendEarliest)], ["2026-10-27", "2026-11-03"]);
s = C.schemeDates(D("2026-10-02"), D("2026-10-12")); t("claim later", C.iso(s.due), "2026-10-12");
// subbypaid example: due 7 Jul 2027 -> notice 12 Jul, payless 17 Jul, final 24 Jul
s = C.schemeDates(D("2027-06-30"), null); t("subbypaid ex", [C.iso(s.due), C.iso(s.paymentNotice), C.iso(s.payLessNotice), C.iso(s.finalDate)], ["2027-07-07","2027-07-12","2027-07-17","2027-07-24"]);
// across Christmas: period end 20 Dec 2026, +7 days skipping 25 & 28 Dec -> 29 Dec
s = C.schemeDates(D("2026-12-20"), null); t("xmas skip", C.iso(s.due), "2026-12-29");
// late interest: GOV.UK example 1000, base 0.5, 50 days -> ~£11.64 exact (GOV.UK rounds daily to 23p = 11.50)
let li = C.lateInterest(100000, D("2026-01-01"), D("2026-02-20"), 0.5); t("interest", [li.days, li.interest, li.compensation], [50, 1164, 7000]);
t("comp bands", [C.fixedCompensation(99999), C.fixedCompensation(100000), C.fixedCompensation(999999), C.fixedCompensation(1000000)], [4000, 7000, 7000, 10000]);
t("ref date", [C.iso(C.referenceDate(D("2027-03-01"))), C.iso(C.referenceDate(D("2027-08-01")))], ["2026-12-31", "2027-06-30"]);
console.log("pass", pass, "fail", fail); process.exit(fail ? 1 : 0);
