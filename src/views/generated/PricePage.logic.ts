// @ts-nocheck
// Generated from design/PricePage.html by design/convert.mjs. Edit the design template, not this file.
import { DCLogic } from "@/lib/dc";
import __DATA__ from "@/lib/ansr/trades.json";
const IND = __DATA__;
const ACT = { book: 'Book it in', put: 'Urgent alert to dashboard', msg: 'Message to dashboard', quote: 'Take details for a quote', block: 'Politely decline', emerg: 'Tell them to ring 112', order: 'Take the order' };
export class Logic extends DCLogic {
constructor(props) { super(props); this.state = { ind: IND[0].id, data: {}, sel: null, biz: {}, trade: {}, ans: {}, rule: {}, ruleOff: {}, web: '', scanned: false, weekly: true, cal: '', noPrices: {}, myq: {}, plan: 'pro', voice: 'female' }; }
cur() { return IND.find((x) => x.id === this.state.ind) || IND[0]; }
dataFor(ind) {
const s = this.state.data[ind.id];
if (s) return s;
return ind.c.map(([title, items]) => ({ title, items: items.map((name) => ({ name, price: '' })) }));
}
put(fn) {
const ind = this.cur();
const d = this.dataFor(ind).map((c) => ({ title: c.title, items: c.items.map((i) => ({ ...i })) }));
fn(d);
this.setState({ data: { ...this.state.data, [ind.id]: d } });
}
keyed(store, id, i, v) { const cur = { ...(this.state[store][id] || {}), [i]: v }; this.setState({ [store]: { ...this.state[store], [id]: cur } }); }
renderVals() {
const ind = this.cur();
const d = this.dataFor(ind);
const groups = [];
IND.forEach((x) => {
let g = groups.find((y) => y.name === x.g);
if (!g) { g = { name: x.g, items: [] }; groups.push(g); }
const active = x.id === ind.id;
g.items.push({ label: x.l, active, inactive: !active, pick: () => this.setState({ ind: x.id, sel: null }) });
});
let total = 0, done = 0;
const cats = d.map((c, ci) => {
const filled = c.items.filter((i) => String(i.price).trim()).length;
total += c.items.length; done += filled;
return {
title: c.title,
count: filled + ' of ' + c.items.length + ' priced',
add: () => this.put((x) => { x[ci].items.push({ name: 'New service', price: '' }); }),
rows: c.items.map((r, ii) => ({
name: r.name, price: r.price,
setName: (e) => { const v = e.target.value; this.put((x) => { x[ci].items[ii].name = v; }); },
setPrice: (e) => { const v = e.target.value; this.put((x) => { x[ci].items[ii].price = v; }); },
select: () => this.setState({ sel: [ci, ii] }),
remove: () => { this.put((x) => { x[ci].items.splice(ii, 1); }); this.setState({ sel: null }); }
}))
};
});
const biz = this.state.biz;
const fields = [
['name', 'Company name', 'Your business name'],
['phone', 'Business phone number', '+353 ...'],
['address', 'Address & Eircode', 'Street, town, Eircode'],
['hours', 'Opening hours', 'Mon–Fri 9–6, Sat 10–2'],
['web', 'Website or booking link', 'www.yourbusiness.ie'],
['lang', 'Languages your staff speak', 'English, Irish, Polish']
].map(([k, label, hint]) => ({ label, hint, value: biz[k] || '', set: (e) => { const v = e.target.value; this.setState({ biz: { ...this.state.biz, [k]: v } }); } }));
const tv = this.state.trade[ind.id] || {};
const tradeFields = ind.d.map(([label, hint], i) => ({ label, hint, value: tv[i] || '', set: (e) => this.keyed('trade', ind.id, i, e.target.value) }));
const av = this.state.ans[ind.id] || {};
const questions = ind.q.map(([label, hint], i) => ({ label, hint, value: av[i] || '', set: (e) => this.keyed('ans', ind.id, i, e.target.value) }));
const ownQs = (this.state.myq[ind.id] || []).filter((m) => String(m.q || '').trim());
// Every question counts: the trade's own plus the business's (and its website's) questions.
const answeredN = ind.q.filter((_, i) => String(av[i] || '').trim()).length + ownQs.filter((m) => String(m.a || '').trim()).length;
const questionsN = ind.q.length + ownQs.length;
const rv = this.state.rule[ind.id] || {};
const ro = this.state.ruleOff[ind.id] || {};
const rules = ind.r.map(([label, def, opts], i) => {
const now = rv[i] || def;
const off = !!ro[i];
return { label, on: !off, off, color: off ? '#71717A' : '#FAFAF9', toggle: () => this.keyed('ruleOff', ind.id, i, !off), opts: (opts || ['book', 'put', 'msg']).map((k) => ({ label: ACT[k], on: now === k, off: now !== k, pick: () => this.keyed('rule', ind.id, i, k) })) };
});
const sel = this.state.sel || [0, 0];
const item = (d[sel[0]] && d[sel[0]].items[sel[1]]) || (d.find((c) => c.items.length) || { items: [{ name: 'service', price: '' }] }).items[0];
const p = String(item.price).trim();
const nm = item.name.replace(/\b\w+\b/g, (w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase()));
const bn = (biz.name || '').trim();
const pOff = !!this.state.noPrices[ind.id];
const answer = (p && !pOff)
? 'Our ' + nm + ' is €' + p.replace(/^€/, '') + '. Would you like me to book that in for you?'
: 'For a ' + nm + ' we’ll give you an exact quote. Can I take your name and number so the team can send it today?';
const trades = IND.map((x) => ({ label: x.l, active: x.id === ind.id, inactive: x.id !== ind.id, pick: () => this.setState({ ind: x.id, sel: null }) }));
const webHost = (this.state.web || 'yourbusiness.ie').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const learned = [
['Services & prices', 'Matched to your price list below'],
['Opening hours', 'Checked against your business details'],
['FAQs', 'Added to what your callers ask'],
['Staff & team names', 'So callers can ask for someone by name'],
['Location, parking & directions', 'From your contact page'],
['Booking, deposit & cancellation policies', 'From your terms & booking pages'],
['Menus & price-list PDFs', 'Any linked files are read too'],
['Anything else on your site', 'News, offers, reviews, about us']
].map(([title, where]) => ({ title, where, ok: true, no: false }));
const cal = this.state.cal;
const STAFF = { dental: 'Dentists & hygienists', gp: 'Doctors & nurses', physio: 'Therapists', vet: 'Vets', salon: 'Stylists', barber: 'Barbers', beauty: 'Therapists', gym: 'Trainers & classes', garage: 'Mechanics / bays', tyres: 'Fitting bays', resto: 'Tables / areas', hotel: 'Rooms', taxi: 'Cars & drivers', driving: 'Instructors', solicitor: 'Solicitors', property: 'Agents', lock: 'Vans / locksmiths', plumber: 'Engineers', electric: 'Electricians', clean: 'Teams', laundry: 'Drivers & vans', courier: 'Drivers', takeaway: 'Collection slots' };
const staff = STAFF[ind.id] || 'Staff';
return {
isPro: this.state.plan === 'pro', isStarter: this.state.plan !== 'pro',
planOpts: [['starter', 'Starter'], ['pro', 'Pro']].map(([k, label]) => ({ label, on: this.state.plan === k, off: this.state.plan !== k, pick: () => this.setState({ plan: k }) })),
goPro: () => this.setState({ plan: 'pro' }),
weeklyText: this.state.plan === 'pro' ? 'Re-read my website every week, so new prices and changes are picked up' : 'Weekly re-reading comes with Pro. On Starter, read your website again any time with the button above.',
pricesOn: !pOff, pricesOff: pOff,
togglePrices: () => this.setState({ noPrices: { ...this.state.noPrices, [ind.id]: !pOff } }),
priceNote: pOff ? 'Prices are off. ANSR never gives a price on the phone. It tells callers what you offer and takes their details for a quote.' : 'ANSR tells callers these prices. Leave one blank and ANSR offers a quote for that service instead.',
calStatus: cal === 'google' ? 'Google Calendar connected' : cal === 'ansr' ? 'Using the ANSR calendar' : 'Not set up yet',
gOn: cal === 'google', gAccount: (biz.email || 'you@gmail.com'),
gBorder: cal === 'google' ? '#D4FF3F' : '#232328', aBorder: cal === 'ansr' ? '#D4FF3F' : '#232328',
gButton: cal === 'google' ? 'Connected' : 'Connect Google Calendar', aButton: cal === 'ansr' ? 'In use' : 'Use the ANSR calendar',
pickGoogle: () => this.setState({ cal: 'google' }), pickAnsr: () => this.setState({ cal: 'ansr' }),
staffCalLabel: 'Which Google calendar is each of your ' + staff.toLowerCase() + '?',
staffCalHint: 'e.g. one calendar per person or bay',
webUrl: this.state.web, setWeb: (e) => this.setState({ web: e.target.value }),
scan: () => this.setState({ scanned: true }), scanned: this.state.scanned, scanBusy: false, scanOpacity: 1, webError: '', webErrorOn: false,
readSummary: 'What ANSR read from ' + webHost + ':',
scanLabel: this.state.scanned ? 'Read it again' : 'Read my website',
webStatus: this.state.scanned ? 'Connected' : 'Not connected yet',
webHost, learned, weekly: this.state.weekly, notWeekly: !this.state.weekly,
toggleWeekly: () => this.setState({ weekly: !this.state.weekly }),
voices: [{ id: 'female', name: 'Female voice', blurb: 'Bright and friendly, with an English accent' }, { id: 'male', name: 'Male voice', blurb: 'Calm and assured, with an English accent' }].map(v => { const on = (this.state.voice || 'female') === v.id; return { ...v, border: on ? '#D4FF3F' : '#232328', label: on ? 'Chosen' : 'Use this voice', btnBg: on ? '#D4FF3F' : 'transparent', btnColor: on ? '#0A0A0B' : '#FAFAF9', btnBorder: on ? 'none' : '1px solid #3F3F46', pick: () => this.setState({ voice: v.id }) }; }),
voiceStatus: (this.state.voice === 'male' ? 'Male voice' : 'Female voice') + ' answers your calls',
groups, cats, fields, tradeFields, questions, rules, trades, tradeCount: IND.length,
clearIdle: true, clearAsk: false, askClear: () => {}, doClear: () => {}, cancelClear: () => {},
moreQs: [], moreQsOn: false, moreQsTitle: '', stdOn: true, ownTop: false, ownBottom: true, ownTitle: 'Your own questions', ownNote: 'Anything else callers ask. Add, change or remove these any time.',
stdTitle: 'Questions ' + ind.l.replace(/\b\w+\b/g, (w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())) + ' callers ask most', qIntro: 'The questions ' + ind.l.replace(/\b\w+\b/g, (w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())) + ' callers ask most. Answer in your own words and ANSR says it for you.',
myQs: (this.state.myq[ind.id] || []).map((m, i) => ({ q: m.q, a: m.a,
setQ: (e) => { const v = e.target.value; const l = [...(this.state.myq[ind.id] || [])]; l[i] = { ...l[i], q: v }; this.setState({ myq: { ...this.state.myq, [ind.id]: l } }); },
setA: (e) => { const v = e.target.value; const l = [...(this.state.myq[ind.id] || [])]; l[i] = { ...l[i], a: v }; this.setState({ myq: { ...this.state.myq, [ind.id]: l } }); },
remove: () => { const l = [...(this.state.myq[ind.id] || [])]; l.splice(i, 1); this.setState({ myq: { ...this.state.myq, [ind.id]: l } }); } })),
addQ: () => this.setState({ myq: { ...this.state.myq, [ind.id]: [...(this.state.myq[ind.id] || []), { q: '', a: '' }] } }),

tradeGroups: (() => { const gs = []; IND.forEach((x) => { let g = gs.find((y) => y.name === x.g); if (!g) { g = { name: x.g, items: [] }; gs.push(g); } const on = x.id === ind.id; g.items.push({ label: x.l, active: on, inactive: !on, pick: () => this.setState({ ind: x.id, sel: null, menu: false }) }); }); return gs; })(),
tradeNow: (IND.find((x) => x.id === ind.id) || IND[0]).l,
tradeMenuLabel: 'Trade template · ' + IND.length,
menuOpen: !!this.state.menu, menuOpenAria: this.state.menu ? 'true' : 'false', chevron: this.state.menu ? 'rotate(180deg)' : 'none',
toggleMenu: () => this.setState({ menu: !this.state.menu }), closeMenu: () => this.setState({ menu: false }),

rulesOn: ind.r.filter((_, i) => !ro[i]).length + ' of ' + ind.r.length + ' on',
indLower: ind.l.replace(/\b\w+\b/g, (w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())),
bizName: bn || '[Your business name]',
indLabel: ind.l,
question: 'Hi, how much would a ' + nm + ' cost?',
answer: (bn ? 'Thanks for calling ' + bn + '. ' : '') + answer,
filled: pOff ? 'Off' : done + ' / ' + total,
answered: answeredN + ' / ' + questionsN,
qCount: answeredN + ' of ' + questionsN + ' answered',
notesHint: 'e.g. ' + ind.n
};
}
}
