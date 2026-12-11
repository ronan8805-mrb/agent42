// @ts-nocheck
// Generated from design/Signup.html by design/convert.mjs. Edit the design template, not this file.
import { DCLogic } from "@/lib/dc";
import __DATA__ from "@/lib/ansr/trades-slim.json";
const IND = __DATA__;
export class Logic extends DCLogic {
constructor(props) { super(props); this.state = { step: 1, trade: 'carpenter', biz: '', plan: 'Pro', area: '041', trial: true, sub: false }; }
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
introTag: this.state.sub ? 'Subscribe · ' + this.state.plan + ' ' + ({ Starter: '€99', Pro: '€149', Elite: '€249' }[this.state.plan] || '€149') + ' a month incl. VAT' : 'Free trial · 24 hours or 60 minutes · no card needed',
introTitle: this.state.sub ? 'Create your ANSR account.' : 'Start your free trial.',
introText: this.state.sub ? 'A few basic details, then pick your trade and pay securely with Stripe. Your number and knowledge base are ready the moment you pay.' : 'A few basic details and you are live in minutes. Your account is private to your business from the first minute.',
elitePicked: this.state.plan === 'Elite',
stepNum: st, s1: st === 1, s2: st === 2, s3: st === 3, s4: st === 4, s5: st === 5,
bars: [1, 2, 3, 4, 5].map((n) => ({ done: n <= st, todo: n > st })),
next: () => this.setState({ step: Math.min(5, st + 1) }),
plans: [['Starter', '€99', '100 minutes included · then 15c a minute from prepaid credit', 'Never miss a call. 24/7 answering in 25 languages, a basic knowledge base, messages and quotes, an email summary of every call, and urgent calls emailed straight away.'], ['Pro', '€149', '300 minutes included · then 15c a minute from prepaid credit', 'Turn calls into business. Everything in Starter, plus calendar booking, every call recorded with transcripts, your dashboard and statistics, the full knowledge base and call rules, team logins and priority support.'], ['Elite', '€249', '300 answering + 150 reminder minutes included · then 15c answering, 23c reminders a minute from prepaid credit', 'Stop no-shows. Everything in Pro, plus ANSR rings your customers before every booking to confirm, cancel or move it, and takes deposits by card on the call, paid straight to your bank.']].map(([name, price, mins, what]) => ({ name, price, mins, what, on: this.state.plan === name, off: this.state.plan !== name, pick: () => this.setState({ plan: name }) })),
planName: this.state.plan, planPrice: { Starter: '€99', Pro: '€149', Elite: '€249' }[this.state.plan] || '€149',
trial: this.state.trial, noTrial: !this.state.trial, toggleTrial: () => this.setState({ trial: !this.state.trial }),
trialNote: this.state.trial ? 'No card needed. Ends after 24 hours or 60 minutes of calls, whichever comes first. Then add your card to keep your number on the ' + this.state.plan + ' plan at ' + ({ Starter: '€99', Pro: '€149', Elite: '€249' }[this.state.plan] || '€149') + ' a month, with ' + ({ Starter: '100 minutes', Pro: '300 minutes', Elite: '300 answering and 150 reminder minutes' }[this.state.plan] || '300 minutes') + ' included.' : 'Skip the trial and start your ' + this.state.plan + ' plan now.',
payLabel: this.state.trial ? 'Start my free trial' : 'Pay ' + ({ Starter: '€99', Pro: '€149', Elite: '€249' }[this.state.plan] || '€149') + ' securely with Stripe',
paidLine: this.state.trial ? 'Your free trial has started: 24 hours or 60 minutes of calls' : this.state.plan + ' plan is active',
numNote: this.state.trial ? 'Your number is switched on within minutes. Add a card before the trial ends to keep it.' : 'Your number is switched on the moment payment clears.',
headline: (this.state.trial ? 'You\'re live. ' : 'Paid. ') + ((this.state.biz || '').trim() || 'Your workspace') + ' has its own ANSR number.',
numberShow: '041 XXX XXXX', numberDial: '041XXXXXXX',
back: () => this.setState({ step: Math.max(1, st - 1) }),
groups, tradeLabel: cur.l, tradeLower: cur.l.replace(/\b\w+\b/g, (w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())),
biz: this.state.biz, setBiz: (e) => this.setState({ biz: e.target.value }),
bizShow: (this.state.biz || '').trim() || 'Your workspace'
};
}
}
