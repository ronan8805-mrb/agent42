// @ts-nocheck
// Generated from design/Admin.html by design/convert.mjs. Edit the design template, not this file.
import { DCLogic } from "@/lib/dc";
import __DATA__ from "@/lib/ansr/trades-slim.json";
const IND = __DATA__;
const CUST = [
{ id: 1, biz: "Bright Smile Dental", trade: "dental", town: "Rathmines, Dublin 6", plan: "Pro", status: "Live", setup: 92, calls: 412, mins: 1180, joined: "3 Nov", line: "041 •• •• 412", access: "" },
{ id: 2, biz: "Corrib Lock & Key", trade: "lock", town: "Galway", plan: "Starter", status: "Live", setup: 78, calls: 236, mins: 520, joined: "10 Nov", line: "041 •• •• 236", access: "" },
{ id: 3, biz: "Studio Aoife Hair", trade: "salon", town: "Cork", plan: "Pro", status: "Live", setup: 100, calls: 388, mins: 940, joined: "28 Oct", line: "041 •• •• 388", access: "Granted until 9 Dec" },
{ id: 4, biz: "Naas Road Motors", trade: "garage", town: "Dublin 12", plan: "Pro", status: "Live", setup: 85, calls: 297, mins: 860, joined: "5 Nov", line: "041 •• •• 297", access: "" },
{ id: 5, biz: "Ballymun Pizza Co.", trade: "takeaway", town: "Dublin 9", plan: "Pro", status: "Live", setup: 70, calls: 1240, mins: 2210, joined: "14 Nov", line: "041 •• •• 124", access: "" },
{ id: 6, biz: "The Quay Kitchen", trade: "resto", town: "Waterford", plan: "Starter", status: "Setting up", setup: 45, calls: 0, mins: 0, joined: "4 Dec", line: "Assigned after payment", access: "" },
{ id: 7, biz: "Kildare Steel Fabrication", trade: "steel", town: "Co. Kildare", plan: "Pro", status: "Trial", setup: 30, calls: 18, mins: 41, joined: "6 Dec", line: "041 •• •• 018", access: "" },
{ id: 8, biz: "Lee Valley Joinery", trade: "carpenter", town: "Cork", plan: "Starter", status: "Live", setup: 88, calls: 64, mins: 150, joined: "22 Nov", line: "041 •• •• 064", access: "" },
{ id: 9, biz: "Treaty City Cabs", trade: "taxi", town: "Limerick", plan: "Pro", status: "Live", setup: 95, calls: 2104, mins: 3980, joined: "1 Oct", line: "041 •• •• 210", access: "" },
{ id: 10, biz: "Boyne Vets", trade: "vet", town: "Navan", plan: "Pro", status: "Paused", setup: 90, calls: 0, mins: 0, joined: "12 Oct", line: "041 •• •• 090", access: "" },
{ id: 11, biz: "Dunboyne Plumbing & Heating", trade: "plumber", town: "Co. Meath", plan: "Starter", status: "Live", setup: 80, calls: 143, mins: 380, joined: "19 Nov", line: "041 •• •• 143", access: "" },
{ id: 12, biz: "Ryan & Daly Solicitors", trade: "solicitor", town: "Limerick", plan: "Pro", status: "Trial", setup: 55, calls: 22, mins: 60, joined: "5 Dec", line: "041 •• •• 022", access: "" }
];
const PRICE = { Starter: 99, Pro: 149 };
const INCL = { Starter: 100, Pro: 250 };
const RATE = { Starter: 0.15, Pro: 0.15 };
const TRIAL_MIN = 60;
const BONUS = { 100: 10 };
const CREDIT = {
1: { bal: 42.10, auto: true, pack: 25, limit: 100 }, 2: { bal: 8.40, auto: true, pack: 25, limit: 100 }, 3: { bal: 61.00, auto: true, pack: 50, limit: 200 },
4: { bal: 3.20, auto: false, pack: 25, limit: 0 }, 5: { bal: 0, auto: true, pack: 25, limit: 100, failed: true }, 6: { bal: 0, auto: false, pack: 10, limit: 0 },
7: { bal: 0, auto: false, pack: 10, limit: 0 }, 8: { bal: 25.00, auto: true, pack: 25, limit: 50 }, 9: { bal: 118.60, auto: true, pack: 100, limit: 0 },
10: { bal: 0, auto: false, pack: 25, limit: 0 }, 11: { bal: 14.75, auto: false, pack: 10, limit: 0 }, 12: { bal: 0, auto: false, pack: 10, limit: 0 }
};
const TOPUPS = [
{ id: 9, date: '6 Dec', amt: 100, how: 'Auto top-up', st: 'Paid' }, { id: 1, date: '6 Dec', amt: 25, how: 'Auto top-up', st: 'Paid' },
{ id: 5, date: '5 Dec', amt: 25, how: 'Auto top-up', st: 'Failed' }, { id: 3, date: '4 Dec', amt: 50, how: 'Auto top-up', st: 'Paid' },
{ id: 9, date: '3 Dec', amt: 100, how: 'Auto top-up', st: 'Paid' }, { id: 2, date: '3 Dec', amt: 25, how: 'Auto top-up', st: 'Paid' },
{ id: 11, date: '2 Dec', amt: 10, how: 'Bought in dashboard', st: 'Paid' }, { id: 4, date: '2 Dec', amt: 50, how: 'Bought in dashboard', st: 'Paid' },
{ id: 8, date: '1 Dec', amt: 25, how: 'Auto top-up', st: 'Paid' }
];
const BILL = {
1: { sid: 'cus_Q8x2Lm', cycle: 'Monthly', since: '3 Nov', renews: '3 Jan', method: 'Visa •••• 4242', st: 'Active' },
2: { sid: 'cus_Q9a7Rt', cycle: 'Monthly', since: '10 Nov', renews: '10 Dec', method: 'SEPA Direct Debit', st: 'Active' },
3: { sid: 'cus_Q6c1Wd', cycle: 'Monthly', since: '28 Oct', renews: '28 Dec', method: 'Mastercard •••• 1881', st: 'Active' },
4: { sid: 'cus_Q8f4Kp', cycle: 'Monthly', since: '5 Nov', renews: '5 Jan', method: 'Visa •••• 0007', st: 'Active' },
5: { sid: 'cus_QAh3Nz', cycle: 'Monthly', since: '14 Nov', renews: '14 Dec', method: 'Visa •••• 3220', st: 'Past due' },
6: { sid: 'cus_QCj8Ue', cycle: 'Monthly', since: '4 Dec', renews: '4 Jan', method: 'Not added yet', st: 'Incomplete' },
7: { sid: 'cus_QCm2Yb', cycle: 'Monthly', since: '6 Dec', renews: 'Free trial ends today', method: 'Not added yet', st: 'Trialing' },
8: { sid: 'cus_QBk5Hs', cycle: 'Monthly', since: '22 Nov', renews: '22 Dec', method: 'SEPA Direct Debit', st: 'Active' },
9: { sid: 'cus_Q5p9Ga', cycle: 'Monthly', since: '1 Oct', renews: '1 Jan', method: 'Invoice · bank transfer', st: 'Active' },
10: { sid: 'cus_Q7r6Vc', cycle: 'Monthly', since: '12 Oct', renews: 'Paused', method: 'Visa •••• 5590', st: 'Paused (unpaid)' },
11: { sid: 'cus_QBt1Dm', cycle: 'Monthly', since: '19 Nov', renews: 'Ends 19 Dec', method: 'Mastercard •••• 7714', st: 'Cancels 19 Dec' },
12: { sid: 'cus_QCw4Jr', cycle: 'Monthly', since: '6 Dec', renews: 'Free trial ends today', method: 'Not added yet', st: 'Trialing' }
};
const INV = [
{ no: 'INV-1048', id: 9, date: '1 Dec', st: 'Due', due: 'Due 15 Dec', extra: 3980, issue: 'Bank transfer, invoice sent 1 Dec' },
{ no: 'INV-1047', id: 1, date: '3 Dec', st: 'Paid', extra: 1180 },
{ no: 'INV-1046', id: 8, date: '22 Nov', st: 'Paid', extra: 150 },
{ no: 'INV-1045', id: 11, date: '19 Nov', st: 'Paid', extra: 380 },
{ no: 'INV-1044', id: 5, date: '14 Nov', st: 'Overdue', due: '23 days overdue', extra: 2210, issue: 'Card declined 3 times · Stripe retries stopped' },
{ no: 'INV-1043', id: 10, date: '12 Nov', st: 'Overdue', due: '25 days overdue', extra: 900, issue: 'Card expired · account paused' },
{ no: 'INV-1042', id: 2, date: '10 Nov', st: 'Paid', extra: 520 },
{ no: 'INV-1041', id: 4, date: '5 Nov', st: 'Paid', extra: 860 },
{ no: 'INV-1040', id: 1, date: '3 Nov', st: 'Paid', extra: 1050 },
{ no: 'INV-1039', id: 9, date: '1 Nov', st: 'Paid', extra: 3640 },
{ no: 'INV-1038', id: 3, date: '28 Oct', st: 'Paid', extra: 940 }
];
const eur = (n) => '€' + n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const STC = { Paid: ['#D4FF3F', '#0A0A0B', '#D4FF3F'], Due: ['transparent', '#D4FF3F', '#D4FF3F'], Overdue: ['#FF8A3D', '#0A0A0B', '#FF8A3D'], Active: ['#D4FF3F', '#0A0A0B', '#D4FF3F'], Trialing: ['transparent', '#D4FF3F', '#D4FF3F'] };
const SC = { Live: ['#D4FF3F', '#0A0A0B', '#D4FF3F'], Trial: ['transparent', '#D4FF3F', '#D4FF3F'], 'Setting up': ['transparent', '#D4D4D8', '#3F3F46'], Paused: ['#FF8A3D', '#0A0A0B', '#FF8A3D'] };
export class Logic extends DCLogic {
constructor(props) { super(props); this.state = { status: 'All', trade: 'all', open: null, ov: {}, view: 'billing', invF: 'All', invOpen: null, iv: {} }; }
renderVals() {
const ov = this.state.ov;
const all = CUST.map((c) => ({ ...c, ...(ov[c.id] || {}) }));
const lab = (id) => (IND.find((t) => t.id === id) || { l: id }).l;
const set = (id, patch) => this.setState({ ov: { ...ov, [id]: { ...(ov[id] || {}), ...patch } } });
const shown = all.filter((c) => (this.state.status === 'All' || c.status === this.state.status) && (this.state.trade === 'all' || c.trade === this.state.trade));
const mrr = all.filter((c) => c.status === 'Live' && PRICE[c.plan]).reduce((a, c) => a + PRICE[c.plan], 0);
const iv = this.state.iv;
const invAll = INV.map((x) => {
const c = all.find((y) => y.id === x.id); const b = BILL[x.id];
const base = x.trial ? 5 : (PRICE[c.plan] || 0);
const lines = [{ what: x.trial ? 'Free trial, then ' + c.plan + ' plan' : c.plan + ' plan, monthly', amt: eur(base) }];
const over = Math.max(0, (x.extra || 0) - (INCL[c.plan] || 0)); const rate = RATE[c.plan] || 0;
if (x.extra) lines.push({ what: Math.min(x.extra, INCL[c.plan] || 0).toLocaleString('en-IE') + ' included minutes used' + (over ? ' · ' + over.toLocaleString('en-IE') + ' extra minutes paid from prepaid credit' : ''), amt: eur(0) });
const gross = Math.round(base * 100) / 100; const net = Math.round(gross / 1.23 * 100) / 100; const vat = Math.round((gross - net) * 100) / 100;
return { ...x, ...(iv[x.no] || {}), overN: Math.round(over * rate * 100) / 100, biz: c.biz, method: b.method, lines, net, vatN: vat, totalN: gross };
});
const owingList = invAll.filter((x) => x.st === 'Overdue' || x.st === 'Due').sort((a, b) => (a.st === 'Overdue' ? -1 : 1));
const owedSum = owingList.reduce((a, x) => a + x.totalN, 0);
const overSum = owingList.filter((x) => x.st === 'Overdue').reduce((a, x) => a + x.totalN, 0);
const paidDec = invAll.filter((x) => x.st === 'Paid' && / Dec$/.test(x.date)).reduce((a, x) => a + x.totalN, 0);
const mrrAll = all.filter((c) => !['Trialing', 'Incomplete', 'Paused (unpaid)'].includes(BILL[c.id].st)).reduce((a, c) => a + (PRICE[c.plan] || 0), 0);
const setInv = (no, patch) => this.setState({ iv: { ...iv, [no]: { ...(iv[no] || {}), ...patch } } });
const colors = (k) => STC[k] || ['transparent', '#D4D4D8', '#3F3F46'];
return {
topups: TOPUPS.map((t) => ({ biz: all.find((c) => c.id === t.id).biz, date: t.date, amt: eur(t.amt) + (BONUS[t.amt] ? ' (+€' + BONUS[t.amt] + ')' : ''), how: t.how, st: t.st, bg: t.st === 'Paid' ? '#D4FF3F' : '#FF8A3D' })),
lowNote: (() => { const n = Object.entries(CREDIT).filter(([id, k]) => ['Active', 'Past due'].includes(BILL[id].st) && k.bal < 5 && (k.auto === false || k.failed)).length; return n + ' paying customer' + (n === 1 ? '' : 's') + ' low on credit with no working auto top-up'; })(),
lowColor: '#FFB27A',
views: [['customers', 'Customers'], ['billing', 'Billing']].map(([k, label]) => ({ label, on: this.state.view === k, off: this.state.view !== k, pick: () => this.setState({ view: k }) })),
vCust: this.state.view === 'customers', vBill: this.state.view === 'billing',
bk: [
{ label: 'Monthly recurring revenue', value: eur(mrrAll), sub: 'plans only, incl. VAT', color: '#FAFAF9' },
{ label: 'Collected in December', value: eur(paidDec), sub: 'incl. VAT', color: '#FAFAF9' },
{ label: 'Owed to us', value: eur(owedSum), sub: owingList.length + ' unpaid invoices', color: owedSum ? '#FFB27A' : '#FAFAF9' },
{ label: 'Overdue', value: eur(overSum), sub: owingList.filter((x) => x.st === 'Overdue').length + ' past due date', color: overSum ? '#FF8A3D' : '#FAFAF9' },
{ label: 'Credit top-ups in December', value: eur(TOPUPS.filter((t) => t.st === 'Paid').reduce((a, t) => a + t.amt, 0)), sub: 'paid before the minutes are used', color: '#D4FF3F' },
{ label: 'Credit held for customers', value: eur(Object.values(CREDIT).reduce((a, x) => a + x.bal, 0)), sub: 'unused prepaid credit', color: '#FAFAF9' },
{ label: 'Free trials ending today', value: String(Object.values(BILL).filter((b) => b.st === 'Trialing').length), sub: 'after 24 hours or ' + TRIAL_MIN + ' minutes', color: '#FAFAF9' }
],
owedTotal: owingList.length ? eur(owedSum) + ' outstanding' : 'All paid',
noOwed: owingList.length === 0,
owing: owingList.map((x) => ({
biz: x.biz, no: x.no, total: eur(x.totalN), due: x.due, dueColor: x.st === 'Overdue' ? '#FF8A3D' : '#D4FF3F',
issue: x.issue + (x.retried ? ' · retry sent to Stripe' : '') + (x.reminded ? ' · reminder emailed' : ''),
retryLabel: x.retried ? 'Retrying…' : 'Retry payment', retry: () => setInv(x.no, { retried: true }),
remindLabel: x.reminded ? 'Reminder sent' : 'Send reminder', remind: () => setInv(x.no, { reminded: true }),
paid: () => setInv(x.no, { st: 'Paid' })
})),
subs: all.map((c) => { const b = BILL[c.id]; const k = b.st === 'Active' ? 'Active' : b.st === 'Trialing' ? 'Trialing' : b.st === 'Past due' ? 'Overdue' : 'x'; const col = colors(k);
return { biz: c.biz, sid: b.sid, plan: c.plan, price: eur(PRICE[c.plan] || 0) + '/mo', cycle: b.cycle, since: b.since, renews: b.renews, method: b.method, status: b.st, bg: col[0], fg: col[1], bd: col[2] }; }),
invFilters: ['All', 'Paid', 'Due', 'Overdue'].map((f) => ({ label: f, on: this.state.invF === f, off: this.state.invF !== f, pick: () => this.setState({ invF: f }) })),
invs: invAll.filter((x) => this.state.invF === 'All' || x.st === this.state.invF).map((x) => { const col = colors(x.st); const open = this.state.invOpen === x.no;
return { no: x.no, biz: x.biz, date: x.date, net: eur(x.net), vat: eur(x.vatN), total: eur(x.totalN), status: x.st, bg: col[0], fg: col[1], bd: col[2], lines: x.lines,
payLine: x.st === 'Paid' ? 'Paid by ' + x.method + ' · receipt sent by Stripe' : (x.due || '') + ' · ' + x.method,
open, expanded: open ? 'true' : 'false', btn: open ? 'Close' : 'View', toggle: () => this.setState({ invOpen: open ? null : x.no }) }; }),
kpis: [
{ label: 'Customers', value: String(all.length) },
{ label: 'Live', value: String(all.filter((c) => c.status === 'Live').length) },
{ label: 'On trial', value: String(all.filter((c) => c.status === 'Trial').length) },
{ label: 'Calls this month', value: all.reduce((a, c) => a + c.calls, 0).toLocaleString('en-IE') },
{ label: 'Monthly revenue', value: '€' + mrr.toLocaleString('en-IE') + ' incl. VAT' }
],
statuses: ['All', 'Live', 'Trial', 'Setting up', 'Paused'].map((s) => ({ label: s, on: this.state.status === s, off: this.state.status !== s, pick: () => this.setState({ status: s }) })),
tradeOpts: [{ id: 'all', label: 'All trades' }].concat(IND.map((t) => ({ id: t.id, label: t.l }))),
setTrade: (e) => this.setState({ trade: e.target.value }),
noRows: shown.length === 0,
rows: shown.map((c) => {
const open = this.state.open === c.id;
const sc = SC[c.status] || SC.Live;
return {
biz: c.biz, town: c.town, tradeLabel: lab(c.trade), plan: c.plan, status: c.status, sBg: sc[0], sFg: sc[1], sBd: sc[2],
setup: c.setup + '%', calls: c.calls.toLocaleString('en-IE'), mins: c.mins.toLocaleString('en-IE') + ' / ' + (c.status === 'Trial' ? TRIAL_MIN : (INCL[c.plan] || 0)), joined: c.joined, line: c.line,
open, expanded: open ? 'true' : 'false', btn: open ? 'Close' : 'Manage',
toggle: () => this.setState({ open: open ? null : c.id }),
plans: ['Starter', 'Pro'].map((p) => ({ label: p + ' €' + PRICE[p] + ' incl. VAT', on: c.plan === p, off: c.plan !== p, pick: () => set(c.id, { plan: p }) })),
pauseLabel: c.status === 'Paused' ? 'Resume account' : 'Pause account',
pause: () => set(c.id, { status: c.status === 'Paused' ? 'Live' : 'Paused' }),
access: c.access || 'Not granted', accColor: c.access ? '#D4FF3F' : '#A1A1AA',
billLine: eur(PRICE[c.plan]) + '/mo incl. VAT · ' + INCL[c.plan] + ' min included, then ' + Math.round(RATE[c.plan] * 100) + 'c a minute from prepaid credit · renews ' + BILL[c.id].renews,
method: BILL[c.id].method + ' · Stripe ' + BILL[c.id].sid,
credit: (() => { const k = CREDIT[c.id] || { bal: 0 }; return 'Prepaid credit ' + eur(k.bal) + (k.failed ? ' · auto top-up failed, messages only' : k.auto ? ' · auto top-up €' + k.pack + (k.limit ? ' up to €' + k.limit + '/mo' : ', no limit') : ' · auto top-up off'); })(),
creditColor: (CREDIT[c.id] || {}).failed || !(CREDIT[c.id] || {}).bal ? '#FFB27A' : '#D4FF3F',
owed: (() => { const o = invAll.filter((x) => x.id === c.id && (x.st === 'Overdue' || x.st === 'Due')).reduce((a, x) => a + x.totalN, 0); return o ? 'Owes ' + eur(o) : 'Nothing owed'; })(),
owedColor: invAll.some((x) => x.id === c.id && x.st === 'Overdue') ? '#FF8A3D' : '#A1A1AA',
askLabel: c.access ? 'Remove access' : (c.asked ? 'Request sent' : 'Ask customer for access'),
ask: () => set(c.id, c.access ? { access: '' } : { asked: true })
};
}),
templates: IND.map((t) => ({ label: t.l, group: t.g, customers: String(all.filter((c) => c.trade === t.id).length), nd: t.nd, nc: t.nc, nq: t.nq, nr: t.nr }))
};
}
}
