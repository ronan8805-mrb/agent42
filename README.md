# ANSR

The AI receptionist for businesses that live on the phone: answers every call 24/7 in 25 languages, books jobs, and briefs the owner.

Accounts live in Supabase (project `supabase-purple-umbrella`): sign-up, log in, password reset, each business, its knowledge base and its prepaid credit settings. The schema is in `supabase/migrations/`. The browser only keeps the session and a cached copy. Demo accounts (`…@agent42.dev`) still live in the browser only. Card payments (Stripe), numbers (Twilio) and the voice agent (Grok) are not connected yet.

## Run

```bash
npm install
npm run dev        # http://localhost:8080
npm run build
npm run typecheck
```

## Pricing (prices include VAT)

| Plan | Price | Included minutes | Extra minutes |
| --- | --- | --- | --- |
| Starter | €99 / month | 100 | 15c from prepaid credit |
| Pro | €149 / month | 300 | 12c from prepaid credit |

- Free trial: 24 hours or 60 minutes of calls, whichever comes first. No card.
- Extra minutes are prepaid: top-ups of €10, €25, €50, €100 (+€10 free), card only. Auto top-up with a monthly limit. When credit runs out, ANSR takes messages only.
- Constants live in `src/lib/ansr/account.ts`.

## Where things are

| Route | What |
| --- | --- |
| `/` | Homepage and pricing (`/pricing` redirects here) |
| `/signup`, `/trial` | 5-step sign-up: account, trade, business, plan, number. `/signup?plan=pro&sub=1` is the Subscribe flow |
| `/login` | Log in |
| `/app` | The customer's dashboard and statistics for their trade and plan, with minutes and prepaid credit |
| `/app/setup` | The customer's knowledge base for their trade |
| `/app/billing` | Plan, minutes, prepaid credit, auto top-up, invoices |
| `/admin` | ANSR team: customers and billing |
| `/admin/templates` | All 25 trade knowledge bases |
| `/admin/preview` | Every trade's dashboard on Starter and Pro |

## The design pipeline

The homepage, sign-up, dashboard, knowledge base and admin are built from the design templates in `design/templates/` and the trade data in `design/data/` (25 trades: knowledge base fields, prices, caller questions, call rules, dashboard samples and statistics).

```bash
node design/build.mjs
```

regenerates `src/lib/ansr/*.json` and `src/views/generated/*`. Don't edit generated files by hand: change the template or data, then run the build. Live-app wiring (the customer's own trade and plan, saving, sign-up, log out) is in `src/views/pages.tsx`.

## Demo logins (browser only)

| Email | Password | Role |
| --- | --- | --- |
| `customer@agent42.dev` | `demo123` | Northlight Salon · Pro |
| `starter@agent42.dev` | `demo123` | Harbor Coffee · Starter |
| `admin@agent42.dev` | `admin123` | Admin |
