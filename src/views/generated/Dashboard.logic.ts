// @ts-nocheck
// Generated from design/Dashboard.html by design/convert.mjs. Edit the design template, not this file.
import { DCLogic } from "@/lib/dc";
import __DATA__ from "@/lib/ansr/dashboard.json";
const IND = __DATA__;
const PILL = { booked: 'Booked', order: 'Order taken', urgent: 'Urgent', message: 'Message', quote: 'Quote', answered: 'Answered', declined: 'Declined' };
const phoneFor = (seed) => { let h = 7; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 1000003; const p = ['083', '085', '086', '087', '089'][h % 5]; const a = String(200 + (h % 700)); const b = String(1000 + ((h * 7) % 9000)); return p + ' ' + a + ' ' + b; };
const TIMES = ['09:42', '09:15', '08:58', '08:31', '08:05'];
const LENS = ['1:42', '2:15', '0:58', '1:20', '0:34'];
const DID = { booked: 'Booked it into your calendar and emailed the caller a confirmation.', order: 'Took the full order, read it back and confirmed the total and time.', urgent: 'Flagged it as urgent and put an alert at the top of your dashboard.', message: 'Took a message with their name, number and details.', quote: 'Took their details and what they need for a quote.', answered: 'Answered from your setup page. No follow-up needed.', declined: 'Politely declined the call.' };
const NEXT = { booked: 'Nothing. It is in your calendar.', order: 'Prepare the order.', urgent: 'Call them back now.', message: 'Reply when you get a minute.', quote: 'Send them a price.', answered: 'Nothing needed.', declined: 'Nothing needed.' };
const DIARY = { takeaway: 'Orders', resto: 'Bookings', hotel: 'Bookings', taxi: 'Bookings', garage: 'Jobs', lock: 'Jobs', plumber: 'Jobs', electric: 'Jobs', clean: 'Jobs', courier: 'Collections', laundry: 'Collections', homecare: 'Visits', nursing: 'Tours', cardealer: 'Test drives', carhire: 'Hires', removals: 'Moves', skips: 'Jobs', coach: 'Trips', scaffold: 'Hires', eventhire: 'Hires', pest: 'Jobs', boiler: 'Jobs', solar: 'Surveys', repair: 'Jobs', carpet: 'Jobs', chimney: 'Jobs', security: 'Jobs', landscaper: 'Jobs', painter: 'Jobs', roofer: 'Jobs', builder: 'Jobs', valeting: 'Jobs', bikes: 'Jobs', pub: 'Bookings', holiday: 'Bookings', tours: 'Bookings', parking: 'Bookings', kennels: 'Bookings', venue: 'Show-rounds', golf: 'Tee times', florist: 'Orders', caterer: 'Orders', print: 'Orders', agri: 'Jobs', farmmach: 'Jobs', it: 'Jobs', propmgmt: 'Jobs', petsitter: 'Visits', photo: 'Shoots', tutor: 'Lessons', counsel: 'Sessions', therapy: 'Sessions', tyres: 'Jobs', property: 'Viewings' };
export class Logic extends DCLogic {
constructor(props) { super(props); this.state = { ind: 'dental', plan: 'pro', view: 'home', done: {}, src: 'ansr', day: 0, playing: null, open: {}, bal: 18.4, auto: true, pack: 25, limit: 100, paid: 0 }; }
renderVals() {
const t = IND.find((x) => x.id === this.state.ind) || IND[0];
const D = t.dash;
const dn = this.state.done[t.id] || {};
const ui = D.c.findIndex((c) => c[2] === 'urgent');
const uPhone = (title, i) => (i === 0 && ui >= 0) ? phoneFor(t.id + D.c[ui][0]) : phoneFor(t.id + title);
const urgent = D.u.map(([title, detail, ago], i) => ({ i, title, detail, ago, phone: uPhone(title, i), tel: 'tel:' + uPhone(title, i).replace(/ /g, ''), done: () => this.setState({ done: { ...this.state.done, [t.id]: { ...dn, [i]: true } } }) })).filter((u) => !dn[u.i]);
const counts = [23, 17, 12, 9, 6];
const evs = (D.cal || D.t[2].filter((r) => /^\d{1,2}:\d{2}$/.test(r[0])).map((r) => [r[0], r[1].replace(/^@/, '') + ' – ' + r[2], r[3]]));
const hourOf = (t) => parseInt(t.split(':')[0], 10);
const today = this.state.day === 6 ? [] : evs;
const hs = evs.map((e) => hourOf(e[0]));
const start = Math.min(9, ...hs), end = Math.max(17, ...hs.map((x) => x + 1));
const hours = [];
for (let h = start; h <= end; h++) {
const events = today.filter((e) => hourOf(e[0]) === h).map(([time, title, who]) => ({ time, title, who }));
hours.push({ label: String(h).padStart(2, '0') + ':00', events, free: events.length === 0 });
}
const names = ['Today', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const sample = [evs.length, evs.length, evs.length, evs.length, evs.length, evs.length, 0];
const week = names.map((day, i) => ({ day, date: String(7 + i), count: i === 6 ? 'Closed' : sample[i] + ' booked', on: this.state.day === i, off: this.state.day !== i, pick: () => this.setState({ day: i }) }));
const lastMin = evs.length ? Math.max(...evs.map((e) => hourOf(e[0]) * 60 + parseInt(e[0].split(':')[1], 10))) : 585;
const callTime = (i) => { const m = Math.max(0, Math.min(lastMin, 21 * 60) - [2, 14, 31, 47, 66][i]); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const src = this.state.src;
const G = t.ins;
const PEAK = { day: [8, 1, [4, 9, 14, 12, 8, 6, 9, 11, 10, 7, 3, 1]], morning: [7, 1, [6, 14, 16, 12, 9, 7, 6, 7, 8, 5, 3, 1]], eve: [12, 1, [3, 5, 4, 3, 4, 6, 14, 22, 19, 12, 7, 3]], emerg: [0, 2, [3, 2, 4, 9, 8, 7, 9, 12, 10, 8, 6, 4]] };
const pk = PEAK[G.peak] || PEAK.day;
const mx = Math.max(...pk[2]);
const bars = pk[2].map((v, i) => { const hr = (pk[0] + i * pk[1]) % 24; return { label: String(hr).padStart(2, '0'), h: Math.round(v / mx * 100) + 'px', color: v === mx ? '#D4FF3F' : '#3F3F46' }; });
const topI = pk[2].indexOf(mx); const topH = (pk[0] + topI * pk[1]) % 24;
const tmax = Math.max(...G.top.map((x) => x[1]));
const growKpis = [
G.afterLabel ? { label: G.afterLabel, value: G.afterVal, sub: 'when you were too busy to pick up', color: '#FAFAF9' } : { label: 'Calls caught after hours', value: G.after, sub: 'would have gone to voicemail', color: '#FAFAF9' },
{ label: 'Calls that turned into work', value: G.conv, sub: G.convSub, color: '#D4FF3F' },
{ label: 'Value of work from calls', value: G.value, sub: G.value === '—' ? 'not tracked for medical practices' : 'bookings, orders and jobs this week', color: '#FAFAF9' },
{ label: 'Business you missed', value: G.miss, sub: G.missSub, color: '#FFB27A' }
];
const vol = Math.round(G.top.reduce((a, x) => a + x[1], 0) * 1.6);
const WK = { day: [16, 18, 17, 19, 21, 9, 0], morning: [18, 17, 16, 18, 20, 11, 0], eve: [10, 12, 13, 15, 24, 22, 14], emerg: [13, 14, 14, 15, 16, 15, 13] };
const wk = WK[G.peak] || WK.day; const wsum = wk.reduce((a, b) => a + b, 0);
const wn = wk.map((x) => Math.round(x / wsum * vol)); const wmax = Math.max(...wn);
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const weekBars = wn.map((n, i) => ({ label: days[i], n: n || '–', h: Math.max(2, Math.round(n / wmax * 140)) + 'px', color: n === wmax ? '#D4FF3F' : '#3F3F46' }));
const TR = [0.62, 0.7, 0.66, 0.77, 0.81, 0.86, 0.93, 1];
const tn = TR.map((f) => Math.round(vol * f)); const tmx = Math.max(...tn);
const trendBars = tn.map((n, i) => ({ label: i === 7 ? 'Now' : '-' + (7 - i) + 'w', n, h: Math.round(n / tmx * 140) + 'px', color: i === 7 ? '#D4FF3F' : '#3F3F46' }));
const conv = parseInt(G.conv, 10) || 50;
const rest = 100 - conv;
const outcomes = [[G.win, conv, '#D4FF3F'], ['Messages for you', Math.round(rest * 0.35), '#A1A1AA'], ['Quotes to send', Math.round(rest * 0.25), '#A1A1AA'], ['Answered, nothing needed', Math.round(rest * 0.22), '#A1A1AA'], ['Urgent alerts', Math.round(rest * 0.08), '#FF8A3D'], ['Sales calls declined', Math.max(1, Math.round(rest * 0.1)), '#52525B']].map(([name, p, color]) => ({ name, pct: p + '%', w: p + '%', color }));
const vw = this.state.view;
const valNum = parseInt(String(G.value).replace(/[^0-9]/g, ''), 10) || 0;
const won = Math.max(1, Math.round(vol * conv / 100));
const avg = valNum ? valNum / won : 0;
const afterN = parseInt(G.after, 10) || parseInt(G.afterVal, 10) || 0;
const afterVal = avg ? '€' + Math.round(afterN * avg * conv / 100).toLocaleString('en-IE') : '—';
const DB = { emerg: [44, 31, 17, 8], eve: [58, 27, 11, 4], day: [49, 30, 14, 7], morning: [52, 29, 13, 6] };
const db = (t.id === 'steel' || t.id === 'courier') ? [21, 26, 28, 25] : (DB[G.peak] || DB.day);
const dmax = Math.max(...db);
const wmaxN = Math.max(...G.why.map((x) => x[1]));
const statKpis = [
{ label: 'Calls this week', value: String(vol), sub: 'every one answered', color: '#FAFAF9' },
{ label: 'Average job value', value: avg ? '€' + Math.round(avg).toLocaleString('en-IE') : '—', sub: avg ? 'per booking, order or job' : 'not tracked for medical practices', color: '#FAFAF9' },
{ label: 'Work won after hours', value: afterVal, sub: afterVal === '—' ? 'calls handled while closed' : 'from calls while you were closed or busy', color: '#D4FF3F' },
{ label: 'Repeat callers', value: (100 - G.newPct) + '%', sub: 'have called you before', color: '#FAFAF9' }
];
const isPro = this.state.plan === 'pro';
const PLAN = isPro ? { incl: this.state.elite ? 400 : 250, rate: 0.15, fee: this.state.elite ? 249 : 149 } : { incl: 100, rate: 0.15, fee: 99 };
const OUT = { incl: 100, rate: 0.23 };
const outUsed = this.state.elite ? Math.round(vol * 0.9) : 0;
const DAY = 7, MDAYS = 31;
const usedMin = Math.round(vol * 1.6 * DAY / 7);
const projMin = Math.round(usedMin * MDAYS / DAY);
const extraNow = Math.max(0, usedMin - PLAN.incl);
const extraProj = Math.max(0, projMin - PLAN.incl);
const fmtE = (n) => '€' + n.toFixed(2).replace(/\.00$/, '');
const { bal, auto, pack, limit } = this.state;
const BONUS = { 100: 10 };
const perDay = usedMin / DAY;
const needLeft = Math.max(0, (extraProj - extraNow)) * PLAN.rate;
const allowed = auto ? (limit ? Math.floor(limit / pack) : 99) : 0;
const topupsNeeded = Math.max(0, Math.ceil((needLeft - bal) / pack));
const runsOut = topupsNeeded > allowed;
const coverMin = (bal + allowed * (pack + (BONUS[pack] || 0))) / PLAN.rate;
const runDay = runsOut ? Math.min(MDAYS, Math.max(DAY, Math.ceil((Math.max(usedMin, PLAN.incl) + coverMin) / perDay))) : 0;
const projCost = PLAN.fee + (extraNow * PLAN.rate) + Math.min(needLeft, bal + allowed * pack);
const starterCost = 99 + Math.max(0, projMin - 100) * 0.15;
const proCost = 149 + Math.max(0, projMin - 250) * 0.15;
const uPct = Math.min(100, Math.round(usedMin / PLAN.incl * 100));
return {
isPro, isStarter: !isPro,
uPlanNote: (this.state.elite ? 'Elite' : isPro ? 'Pro' : 'Starter') + ' · ' + PLAN.incl + ' answering minutes included, then ' + Math.round(PLAN.rate * 100) + 'c a minute · resets on 1 January',
hasOut: !!this.state.elite,
oUsed: outUsed.toLocaleString('en-IE'), oIncl: String(OUT.incl),
oPct: String(Math.min(100, Math.round(outUsed / OUT.incl * 100))), oW: Math.min(100, Math.round(outUsed / OUT.incl * 100)) + '%',
oColor: outUsed >= OUT.incl ? '#FF8A3D' : outUsed >= OUT.incl * 0.8 ? '#FFB27A' : '#D4FF3F',
oNote: 'Calls ANSR makes to remind your customers · ' + OUT.incl + ' minutes included, then ' + Math.round(OUT.rate * 100) + 'c a minute',
uRates: [{ label: 'Answering calls (inbound)', value: Math.round(PLAN.rate * 100) + 'c a minute', sub: 'after your ' + PLAN.incl + ' included minutes' }].concat(this.state.elite ? [{ label: 'Reminder calls (outbound)', value: Math.round(OUT.rate * 100) + 'c a minute', sub: 'after your ' + OUT.incl + ' included minutes' }] : []),
uUsed: usedMin.toLocaleString('en-IE'), uIncl: String(PLAN.incl), uPct: String(uPct), uW: uPct + '%',
uColor: usedMin >= PLAN.incl ? '#FF8A3D' : usedMin >= PLAN.incl * 0.8 ? '#FFB27A' : '#D4FF3F',
uMini: [
{ label: 'Left', value: Math.max(0, PLAN.incl - usedMin).toLocaleString('en-IE') + ' min', color: usedMin >= PLAN.incl ? '#FFB27A' : '#FAFAF9' },
{ label: 'Credit', value: fmtE(bal), color: bal < 5 ? '#FF8A3D' : '#D4FF3F' },
{ label: 'Needed this month', value: fmtE(needLeft), color: '#FAFAF9' }
],
uStats: [
{ label: 'Minutes left', value: Math.max(0, PLAN.incl - usedMin).toLocaleString('en-IE'), sub: extraNow ? '+' + extraNow.toLocaleString('en-IE') + ' extra (' + fmtE(extraNow * PLAN.rate) + ')' : 'resets 1 Jan', color: usedMin >= PLAN.incl ? '#FFB27A' : '#FAFAF9' },
{ label: 'Credit', value: fmtE(bal), sub: '≈' + Math.floor(bal / PLAN.rate).toLocaleString('en-IE') + ' extra min', color: bal < 5 ? '#FF8A3D' : '#D4FF3F' },
{ label: 'Needed', value: fmtE(needLeft), sub: 'this month', color: '#FAFAF9' }
],
buyOpts: [10, 25, 50, 100].map((k) => ({ label: '€' + k + (BONUS[k] ? ' (+€' + BONUS[k] + ' free)' : ''), buy: () => this.setState({ bal: Math.round((this.state.bal + k + (BONUS[k] || 0)) * 100) / 100, paid: k }) })),
justPaid: this.state.paid > 0,
paidNote: 'Paid €' + this.state.paid + ' by card. ' + fmtE(this.state.paid + (BONUS[this.state.paid] || 0)) + ' added to your credit.',
autoOn: auto, autoOff: !auto, toggleAuto: () => this.setState({ auto: !auto }),
autoNote: auto ? 'When your credit drops below €5, we charge your card €' + pack + (BONUS[pack] ? ' and add €' + (pack + BONUS[pack]) : '') + (limit ? ', up to €' + limit + ' a month.' : ', with no monthly limit.') : 'Off. You top up yourself. If your credit runs out, ANSR is completely suspended (not taking messages), and after 72 hours you lose access to your number.',
packOpts: [10, 25, 50, 100].map((k) => ({ label: '€' + k, on: pack === k, off: pack !== k, pick: () => this.setState({ pack: k }) })),
limitOpts: [[50, '€50'], [100, '€100'], [200, '€200'], [0, 'No limit']].map(([k, label]) => ({ label, on: limit === k, off: limit !== k, pick: () => this.setState({ limit: k }) })),
runNote: runsOut ? 'At this pace your credit runs out around ' + runDay + ' December. After that, ANSR is completely suspended and stops answering your calls. ' + (auto ? 'Raise your monthly limit or top up to keep every call answered.' : 'Turn on auto top-up or top up now to keep every call answered.') : (needLeft === 0 ? 'Your included minutes should cover this month. Your credit is there if you need it.' : auto && topupsNeeded ? 'Covered. About ' + topupsNeeded + ' automatic top-up' + (topupsNeeded > 1 ? 's' : '') + ' of €' + pack + ' this month at your current pace.' : 'Covered. Your credit should last the month at your current pace.'),
runColor: runsOut ? '#FFB27A' : '#D4FF3F',
uUpgrade: !isPro && proCost < starterCost,
uUpText: 'At this pace, Pro would cost you ' + fmtE(starterCost - proCost) + ' less this month (' + fmtE(proCost) + ' instead of ' + fmtE(starterCost) + '), with recordings, statistics and calendar booking included.',
planOpts: [['starter', 'Starter €99'], ['pro', 'Pro €149']].map(([k, label]) => ({ label, on: this.state.plan === k, off: this.state.plan !== k, pick: () => this.setState({ plan: k }) })),
goPro: () => this.setState({ plan: 'pro' }),
starterUrgent: D.u.length ? D.u[0][0] + ' · ' + D.u[0][2] : 'none today',
upTitle: vw === 'stats' ? 'See what your calls are telling you' : 'Turn your calls into business',
upText: 'Pro books callers straight into your calendar, records every call, and shows you where your business is growing and where it is losing work.',
proPerks: ['Books straight into your calendar', 'Every call recorded, with transcripts', 'Your dashboard with urgent alerts', 'Statistics and ideas to grow', 'Full knowledge base and call rules', 'Urgent calls handed straight to you', 'Team logins for your staff', 'Priority support'],
views: [['home', 'Dashboard'], ['usage', 'Usage'], ['stats', 'Statistics']].map(([k, label]) => ({ label, on: vw === k, off: vw !== k, pick: () => this.setState({ view: k }) })),
vHome: vw === 'home', vUsage: vw === 'usage', vStats: vw === 'stats', goUsage: () => this.setState({ view: 'usage' }), goStats: () => this.setState({ view: 'stats' }),
teaser: G.conv + ' of calls turned into work · ' + (G.value === '—' ? G.top[0][0] + ' most in demand' : G.value + ' this week'),
weekBars, weekNote: vol + ' calls this week · busiest on ' + days[wn.indexOf(wmax)],
trendBars, trendNote: 'Up ' + Math.round((1 / TR[0] - 1) * 100) + '% since ANSR started answering',
outcomes, statKpis,
newW: G.newPct + '%', repW: (100 - G.newPct) + '%',
nrNote: G.newPct >= 50 ? 'Most of your callers are new to you. ANSR makes the first impression count.' : 'Most of your callers have rung before. Loyal customers are your base.',
dist: [['Under 5 km', db[0]], ['5–15 km', db[1]], ['15–30 km', db[2]], ['Further', db[3]]].map(([name, p]) => ({ name, pct: p + '%', w: Math.round(p / dmax * 100) + '%', color: p === dmax ? '#D4FF3F' : '#52525B' })),
why: G.why.map(([name, n]) => ({ name, n, w: Math.round(n / wmaxN * 100) + '%' })),
whyNote: G.why.reduce((a, x) => a + x[1], 0) + ' callers this week. Fix the top reason first.',
xTitle: G.x.title, xSub: G.x.sub,
xBars: (() => { const m = Math.max(...G.x.rows.map((r) => r[1])); return G.x.rows.map(([label, n]) => ({ label, n, h: Math.round(n / m * 140) + 'px', color: n === m ? '#D4FF3F' : '#3F3F46' })); })(),
growKpis, bars, peakNote: 'Busiest around ' + String(topH).padStart(2, '0') + ':00' + (G.peak === 'emerg' ? ', and calls come in day and night' : ''),
demand: G.top.map(([name, n]) => ({ name, n, w: Math.round(n / tmax * 100) + '%' })),
tips: G.tips.map(([stat, idea]) => ({ stat, idea })),
calSources: [['ansr', 'ANSR calendar'], ['google', 'Google Calendar']].map(([k, label]) => ({ label, on: src === k, off: src !== k, pick: () => this.setState({ src: k }) })),
calNote: src === 'google' ? 'Synced with Google Calendar · bookings ANSR makes appear in both' : 'Built into your dashboard · ANSR books into it while you work',
week, hours,
trades: IND.map((x) => ({ label: x.l, active: x.id === t.id, inactive: x.id !== t.id, pick: () => this.setState({ ind: x.id }) })),
tradeGroups: (() => { const gs = []; IND.forEach((x) => { let g = gs.find((y) => y.name === x.g); if (!g) { g = { name: x.g, items: [] }; gs.push(g); } const on = x.id === t.id; g.items.push({ label: x.l, active: on, inactive: !on, pick: () => this.setState({ ind: x.id, menu: false }) }); }); return gs; })(),
tradeNow: (IND.find((x) => x.id === t.id) || IND[0]).l,
menuOpen: !!this.state.menu, menuOpenAria: this.state.menu ? 'true' : 'false', chevron: this.state.menu ? 'rotate(180deg)' : 'none',
toggleMenu: () => this.setState({ menu: !this.state.menu }), closeMenu: () => this.setState({ menu: false }),
tradeCount: IND.length,

tradeLabel: t.l,
bizLabel: '[' + t.l + ' name]',
diaryTab: 'Calendar',
urgent, noUrgent: urgent.length === 0,
...(() => { const F = { Urg: true, Cal: false, Day: false, Calls: false, Stats: false, Use: false, ...(this.state.fold || {}) }; const o = {}; Object.keys(F).forEach((k) => { o['f' + k + 'Open'] = !!F[k]; o['f' + k + 'Aria'] = F[k] ? 'true' : 'false'; o['f' + k + 'Rot'] = F[k] ? 'rotate(180deg)' : 'none'; o['f' + k + 'Toggle'] = () => this.setState({ fold: { ...F, [k]: !F[k] } }); }); return o; })(),
showSample: true, statsSample: 'Sample data', exToggle: false, exLabel: '', exPressed: 'false', exBg: 'transparent', exFg: '#D4FF3F', toggleEx: () => {}, noCalls: false, noToday: false, hasToday: true, hasAsked: true, hasGaps: true,
fUrgSum: urgent.length ? urgent.length + ' need' + (urgent.length === 1 ? 's' : '') + ' you now' : 'Nothing urgent right now',
fCalSum: src === 'google' ? 'Synced with Google Calendar' : 'ANSR books straight into it',
fDaySum: D.t[2].length + ' booked in today',
fCallsSum: D.c.length + ' calls today · tap to listen',
fStatsSum: D.k[0][0] + ' ' + D.k[0][1] + ' · most asked · ideas',
fUseSum: usedMin.toLocaleString('en-IE') + ' / ' + PLAN.incl + ' min · ' + fmtE(bal) + ' credit',
urgentCount: urgent.length ? urgent.length + ' need' + (urgent.length === 1 ? 's' : '') + ' you' : 'All clear',
kpis: D.k.map(([label, value, sub]) => ({ label, value, sub })),
todayTitle: D.t[0], todayCols: D.t[1], gridCols: 'repeat(' + D.t[1].length + ', minmax(0, 1fr))',
todayRows: D.t[2].map((cells) => ({ cells: cells.map((x) => x[0] === '@' ? x.slice(1) + '\n' + phoneFor(t.id + x.slice(1)) : x) })),
calls: D.c.map(([who, what, o, extra], i) => {
const key = t.id + ':' + i;
const playing = this.state.playing === key;
const open = !!this.state.open[key];
const name = who;
const phone = phoneFor(t.id + who);
return {
who: name, phone, tel: 'tel:' + phone.replace(/ /g, ''), what, pill: PILL[o] || o, good: o === 'booked' || o === 'order', hot: o === 'urgent', plain: !(o === 'booked' || o === 'order' || o === 'urgent'),
time: callTime(i), len: LENS[i], playing, paused: !playing, open, expanded: open ? 'true' : 'false',
sumLabel: open ? 'Hide summary' : 'Summary',
play: () => this.setState({ playing: playing ? null : key }),
toggle: () => this.setState({ open: { ...this.state.open, [key]: !open } }),
summary: [{ k: 'Caller', v: name + ' · ' + phone }, { k: 'What they wanted', v: what }, ...(extra || []).map(([k, v]) => ({ k, v })), { k: 'What ANSR did', v: DID[o] || 'Handled the call.' }, { k: 'Next step', v: NEXT[o] || 'Nothing needed.' }]
};
}),
asked: t.q.slice(0, 5).map((q, i) => ({ q, n: counts[i] + ' calls' })),
gaps: t.q.slice(-2)
};
}
}
