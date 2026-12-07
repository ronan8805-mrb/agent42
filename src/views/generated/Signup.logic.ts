// @ts-nocheck
// Generated from design/Signup.html by design/convert.mjs. Edit the design template, not this file.
import { DCLogic } from "@/lib/dc";
import __DATA__ from "@/lib/ansr/trades-slim.json";
const IND = __DATA__;
export class Logic extends DCLogic {
constructor(props) { super(props); this.state = { step: 1, trade: 'carpenter', biz: '', plan: 'Pro', area: '01', trial: true, sub: false }; }
renderVals() {
const st = this.state.step;
const cur = IND.find((x) => x.id === this.state.trade) || IND[0];
const groups = [];
IND.forEach((x) => {
let g = groups.find((y) => y.name === x.g);
if (!g) { g = { name: x.g, items: [] }; groups.push(g); }
g.items.push({ label: x.l, on: x.id === cur.id, off: x.id !== cur.id, pick: () => this.setState({ trade: x.id }) });
});
return {
showTrial: !this.state.sub,
introTag: this.state.sub ? 'Subscribe · ' + this.state.plan + ' ' + (this.state.plan === 'Pro' ? '€149' : '€99') + ' a month incl. VAT' : 'Free trial · 24 hours or 60 minutes · no card needed',
introTitle: this.state.sub ? 'Create your ANSR account.' : 'Start your free trial.',
introText: this.state.sub ? 'A few basic details, then pick your trade and pay securely with Stripe. Your number and knowledge base are ready the moment you pay.' : 'A few basic details and you are live in minutes. Your account is private to your business from the first minute.',
stepNum: st, s1: st === 1, s2: st === 2, s3: st === 3, s4: st === 4, s5: st === 5,
bars: [1, 2, 3, 4, 5].map((n) => ({ done: n <= st, todo: n > st })),
next: () => this.setState({ step: Math.min(5, st + 1) }),
plans: [['Starter', '€99', '100 minutes included · then 15c a minute from prepaid credit', 'Never miss a call. 24/7 answering in 25 languages, a basic knowledge base, messages and quotes, an email summary of every call, and urgent calls emailed straight away.'], ['Pro', '€149', '300 minutes included · then 12c a minute from prepaid credit', 'Turn calls into business. Everything in Starter, plus calendar booking, every call recorded with transcripts, your dashboard and statistics, the full knowledge base and call rules, team logins and priority support.']].map(([name, price, mins, what]) => ({ name, price, mins, what, on: this.state.plan === name, off: this.state.plan !== name, pick: () => this.setState({ plan: name }) })),
planName: this.state.plan, planPrice: this.state.plan === 'Pro' ? '€149' : '€99',
trial: this.state.trial, noTrial: !this.state.trial, toggleTrial: () => this.setState({ trial: !this.state.trial }),
trialNote: this.state.trial ? 'No card needed. Ends after 24 hours or 60 minutes of calls, whichever comes first. Then add your card to keep your number on the ' + this.state.plan + ' plan at ' + (this.state.plan === 'Pro' ? '€149' : '€99') + ' a month, with ' + (this.state.plan === 'Pro' ? '300' : '100') + ' minutes included.' : 'Skip the trial and start your ' + this.state.plan + ' plan now.',
payLabel: this.state.trial ? 'Start my free trial' : 'Pay ' + (this.state.plan === 'Pro' ? '€149' : '€99') + ' securely with Stripe',
paidLine: this.state.trial ? 'Your free trial has started: 24 hours or 60 minutes of calls' : this.state.plan + ' plan is active',
numNote: this.state.trial ? 'Assigned by Twilio when your trial starts. Add a card before the trial ends to keep it.' : 'Assigned by Twilio the moment payment clears.',
headline: (this.state.trial ? 'You\'re live. ' : 'Paid. ') + ((this.state.biz || '').trim() || 'Your workspace') + ' has its own ANSR number.',
areas: [['01', 'Dublin 01'], ['021', 'Cork 021'], ['091', 'Galway 091'], ['061', 'Limerick 061'], ['051', 'Waterford 051'], ['045', 'Kildare 045']].map(([code, label]) => ({ label, on: this.state.area === code, off: this.state.area !== code, pick: () => this.setState({ area: code }) })),
numberShow: '(' + this.state.area + ') XXX XXXX', numberDial: this.state.area + 'XXXXXXX',
back: () => this.setState({ step: Math.max(1, st - 1) }),
groups, tradeLabel: cur.l, tradeLower: cur.l.toLowerCase(),
biz: this.state.biz, setBiz: (e) => this.setState({ biz: e.target.value }),
bizShow: (this.state.biz || '').trim() || 'Your workspace'
};
}
}
