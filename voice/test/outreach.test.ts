import assert from "node:assert/strict";
import { test } from "node:test";
import { composeDraft, isPaused, planSlots, readyToSend, recipients } from "../src/outreach.ts";

const C = { user: "ronan.ansr@gmail.com", password: "x", fromName: "Ronan Buckley", perDay: 40, pause: "" };

function seeded(n: number) {
  let s = n;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

test("a day's 40 sends land inside the window, in uneven bursts", () => {
  const start = Date.UTC(2026, 11, 18, 9, 30);
  const end = Date.UTC(2026, 11, 18, 16, 45);
  for (const seed of [1, 7, 42, 99]) {
    const s = planSlots(40, start, end, seeded(seed));
    assert.equal(s.length, 40);
    assert.ok(s.every((t) => t >= start && t <= end));
    assert.deepEqual(s, [...s].sort((a, b) => a - b));
    const gaps = s.slice(1).map((t, i) => t - s[i]);
    assert.ok(Math.max(...gaps) > 10 * 60_000, "some long gaps between bursts");
    assert.ok(Math.min(...gaps) < 5 * 60_000, "some sends close together");
  }
  const a = planSlots(40, start, end, seeded(1));
  const b = planSlots(40, start, end, seeded(2));
  assert.notDeepEqual(a, b);
});

test("pauses: Christmas range and single days", () => {
  const p = "2026-12-23..2027-01-04,2027-03-17";
  assert.equal(isPaused("2026-12-22", p), false);
  assert.equal(isPaused("2026-12-25", p), true);
  assert.equal(isPaused("2027-01-04", p), true);
  assert.equal(isPaused("2027-01-05", p), false);
  assert.equal(isPaused("2027-03-17", p), true);
});

test("a draft is built with the brochure, then made ready to send with a fresh date", async () => {
  const raw = await composeDraft(C, { to_email: "info@practice.ie", subject: "Missed calls at Test Dental", body: "Hi there,\n\nHello." }, Buffer.from("%PDF-1.4 test"));
  const text = raw.toString();
  assert.match(text, /From: Ronan Buckley <ronan\.ansr@gmail\.com>/);
  assert.match(text, /To: info@practice\.ie/);
  assert.match(text, /ANSR Brochure\.pdf/);
  const edited = Buffer.from(text.replace(/^To: .*$/m, "To: info@practice.ie\r\nCc: dr@practice.ie\r\nBcc: me@x.ie"));
  assert.deepEqual(recipients(edited).sort(), ["dr@practice.ie", "info@practice.ie", "me@x.ie"]);
  const ready = readyToSend(edited, C.user).toString();
  assert.equal((ready.match(/^Date:/gim) ?? []).length, 1);
  assert.equal((ready.match(/^Message-ID:/gim) ?? []).length, 1);
  assert.doesNotMatch(ready, /^Bcc:/im);
  assert.match(ready, /ANSR Brochure\.pdf/);
});
