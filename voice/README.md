# ANSR voice server

Answers every ANSR business's phone line with Grok's realtime voice. One server serves all businesses: it finds the business from the number dialled, reads that business's live knowledge base from Supabase, and writes calls and bookings straight back.

## What it does

| Route | Who calls it | What happens |
| --- | --- | --- |
| `POST /twilio/incoming` | Twilio, when an ANSR number rings | Finds the business, checks `can_answer`, opens a `calls` row, connects the audio stream |
| `WS /media` | Twilio Media Streams | Audio both ways between the caller and Grok (8 kHz μ-law, no re-encoding) |
| `POST /twilio/resume` | Twilio, after the keypad payment (`phone-pay`) | Picks the conversation back up with the payment result |
| `POST /twilio/reminder`, `/twilio/reminder-status` | Twilio, for Elite reminder calls | Runs the reminder conversation; retries once an hour later if not answered |
| `POST /twilio/recording` | Twilio, when a Pro/Elite recording is ready | Saves a playback link on the call |
| `GET /recordings/<sid>.mp3` | The dashboard | Plays the recording (signed link, no Twilio login exposed) |
| `GET /health` | Railway | Health check |

During a call the agent can check availability (ANSR calendar + Google free/busy), book or request a booking, find/move/cancel the caller's bookings, take messages, quotes and orders, flag urgent calls (shown on the dashboard at once), take keypad card payments (Elite) and hang up. When the call ends it writes a summary, transcript and outcome, then bills it with `bill_call`.

Every Twilio webhook is checked against Twilio's signature; the media stream and recording links carry the server's own signed tokens.

## Run and test

```
npm install
npm test          # 17 tests: a full pretend call, bookings, urgent, payments, reminders, security
npm run sync      # after changing the website's knowledge-base code or trade templates
```

Settings are in `.env.example`. Deploy with the `Dockerfile` (Railway reads `railway.json`).
