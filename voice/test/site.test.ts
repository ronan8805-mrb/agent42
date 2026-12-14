import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import http from "node:http";
import { test } from "node:test";
import { websiteText } from "../src/prompt.ts";
import { htmlToPage, isPrivateIp, normaliseUrl, pdfToText, safeGet } from "../src/site-fetch.ts";
import { cleanExtracted, extract, extractionPrompt, siteText, tradeById } from "../src/site.ts";
import { itemNamesFrom } from "../src/site-weekly.ts";
import { createServer } from "../src/server.ts";
import { baseContext, fakePhone, memoryStore, testConfig } from "./helpers.ts";

test("private and internal addresses are refused", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
    assert.equal(isPrivateIp(ip), true, ip);
  }
  for (const ip of ["8.8.8.8", "104.21.3.4", "2606:4700::1111"]) assert.equal(isPrivateIp(ip), false, ip);
});

test("website addresses are normalised and odd ones rejected", () => {
  assert.equal(normaliseUrl("www.mrbubblesexpress.com")?.href, "https://www.mrbubblesexpress.com/");
  assert.equal(normaliseUrl("http://shop.ie/prices#top")?.href, "http://shop.ie/prices");
  for (const bad of ["", "ftp://x.ie", "javascript:alert(1)", "http://127.0.0.1/", "http://user:pw@x.ie", "http://x.ie:8080/", "localhost"]) {
    assert.equal(normaliseUrl(bad), null, bad);
  }
});

test("fetching a local server is blocked even when asked directly", async () => {
  const srv = http.createServer((_q, r) => r.end("secret"));
  await new Promise<void>((r) => srv.listen(0, r));
  const port = (srv.address() as { port: number }).port;
  // localhost resolves to 127.0.0.1, which the lookup refuses.
  await assert.rejects(safeGet(new URL(`http://localhost:${port}/`)), /public website|ECONNREFUSED|not/i);
  srv.close();
});

test("html becomes readable text with links, PDFs and schema.org data", () => {
  const html = `<html><head><title>Mr Test &amp; Co</title><meta name="description" content="Laundry in Drogheda">
    <script type="application/ld+json">{"@type":"LocalBusiness","telephone":"041 123 4567","openingHours":"Mo-Fr 09:00-18:00"}</script>
    <style>.x{}</style></head><body><nav><a href="/prices">Prices</a> <a href="https://other.ie/x">Other</a> <a href="mailto:a@b.ie">Mail</a></nav>
    <h1>Welcome</h1><p>Duvets washed &euro;18.</p><table><tr><td>Shirt</td><td>&euro;3.50</td></tr></table>
    <a href="/files/price-list.pdf">Price list</a><script>var secret=1</script></body></html>`;
  const p = htmlToPage(html, "https://www.mrtest.ie/");
  assert.equal(p.title, "Mr Test & Co");
  assert.match(p.text, /Duvets washed €18\./);
  assert.match(p.text, /Shirt €3\.50/);
  assert.match(p.text, /telephone/);
  assert.match(p.text, /Laundry in Drogheda/);
  assert.doesNotMatch(p.text, /secret|\.x\{\}/);
  assert.deepEqual(p.links, ["https://www.mrtest.ie/prices", "https://other.ie/x"]);
  assert.deepEqual(p.pdfs, ["https://www.mrtest.ie/files/price-list.pdf"]);
});

test("PDF price lists are read", async () => {
  const text = await pdfToText(readFileSync(new URL("./fixtures/price-list.pdf", import.meta.url)));
  assert.match(text, /Double duvet wash 18\.00/);
  assert.equal(await pdfToText(Buffer.from("not a pdf")), "");
});

test("page text stays within budget, home page first", () => {
  const big = "x".repeat(20_000);
  const t = siteText({ start: "https://a.ie/", failed: [], pdfTexts: [{ url: "https://a.ie/p.pdf", text: "PDF prices" }],
    pages: Array.from({ length: 12 }, (_, i) => ({ url: `https://a.ie/${i}`, title: "", text: big, links: [], pdfs: [] })) });
  assert.ok(t.startsWith("=== PAGE https://a.ie/0"));
  assert.ok(t.length < 72_000);
});

test("model output is cleaned: wrong keys dropped, sizes capped, found derived", () => {
  const trade = tradeById("clean");
  const x = cleanExtracted({
    business: { phone: "041 123 4567", hours: "Mon–Fri 9–6", address: 5 },
    trade_details: { "0": "Drogheda and 20km around", "999": "bad", x: "bad" },
    answers: { "1": "Yes, free parking" },
    prices: [{ name: "Double duvet", price: "18", match: "Duvet" }, { price: "5" }],
    faqs: [{ q: "Do you deliver?", a: "Yes, free over €30" }, { q: "no answer" }],
    facts: "We wash things.",
  }, trade);
  assert.equal(x.business.phone, "041 123 4567");
  assert.equal(x.business.address, "");
  assert.deepEqual(Object.keys(x.trade_details), ["0"]);
  assert.equal(x.prices.length, 1);
  assert.equal(x.prices[0].category, "Services");
  assert.equal(x.faqs.length, 1);
  assert.equal(x.found.services_prices, true);
  assert.equal(x.found.hours, true);
  assert.equal(x.found.staff, false);
  assert.match(extractionPrompt(trade, ["Duvet"]), /EXISTING ITEMS[\s\S]*Duvet/);
});

test("extraction calls the text model and parses JSON", async () => {
  let sent: any = null;
  const fake = (async (_u: string, init: RequestInit) => {
    sent = JSON.parse(String(init.body));
    const isFacts = String(JSON.parse(String(init.body)).messages[0].content).includes("fact sheet for its phone receptionist");
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(isFacts ? { facts: "Open late Thursdays." } : { business: { hours: "9–5" } }) } }] }));
  }) as unknown as typeof fetch;
  const x = await extract(testConfig(8080, "ws://127.0.0.1:1"), tradeById("clean"), [], "WEBSITE TEXT", fake);
  assert.equal(x.business.hours, "9–5");
  assert.equal(x.facts, "Open late Thursdays.");
  assert.equal(sent.response_format.type, "json_object");
  assert.equal(sent.model, "grok-4.3");
});

test("website facts are backup only, and respect prices off", () => {
  const ctx = baseContext({}, {});
  assert.equal(websiteText(ctx), "");
  const withSite = { ...ctx, siteFacts: "Free parking behind the shop. Duvets €18." };
  assert.match(websiteText(withSite), /backup[\s\S]*Free parking/);
  assert.match(websiteText(withSite), /say it's the price on their website/);
  const off = { ...withSite, pricesOn: false };
  assert.match(websiteText(off), /Never give prices from the website/);
});

test("weekly re-read takes item names from the saved price list", () => {
  assert.deepEqual(itemNamesFrom({ data: { clean: [{ items: [{ name: "Duvet" }, { name: "" }] }] } }, "clean"), ["Duvet"]);
  assert.deepEqual(itemNamesFrom(null, "clean"), []);
});

test("the /site/read endpoint checks the owner, reads, saves and rate-limits", async () => {
  const ctx = baseContext({}, {});
  const mem = memoryStore(ctx);
  let reads = 0;
  const fakeRead = async (trade: string, url: string, items: string[]) => {
    reads++;
    assert.equal(url, "www.mrtest.ie");
    assert.deepEqual(items, ["Duvet"]);
    return { url: "https://www.mrtest.ie/", pages: 3, pdfs: 1, pageList: [{ url: "https://www.mrtest.ie/", title: "Home" }],
      extracted: cleanExtracted({ business: { hours: "9–5" }, facts: "Facts here." }, tradeById(trade)) };
  };
  const { server } = createServer({ config: testConfig(0, "ws://127.0.0.1:1"), store: mem.store, phone: fakePhone().phone, log: () => {}, readSite: fakeRead });
  await new Promise<void>((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const call = (token: string) => fetch(`${base}/site/read`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ business_id: ctx.business.id, url: "www.mrtest.ie", items: ["Duvet"], trade: ctx.business.trade }) });

  const pre = await fetch(`${base}/site/read`, { method: "OPTIONS" });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), "*");
  assert.equal((await call("someone-else")).status, 403);
  const ok = await call("owner-token");
  assert.equal(ok.status, 202, "reading runs in the background");
  for (let i = 0; i < 50 && mem.websites.get(ctx.business.id)?.status !== "ok"; i++) await new Promise((r) => setTimeout(r, 10));
  const saved = mem.websites.get(ctx.business.id)!;
  assert.equal(saved.status, "ok");
  assert.equal(saved.facts, "Facts here.");
  assert.equal((saved.extracted as any).business.hours, "9–5");
  assert.equal((await call("owner-token")).status, 429);
  assert.equal(reads, 1);
  server.close();
});

test("transcript keeps only the latest version of a growing sentence", async () => {
  const { addLine } = await import("../src/state.ts");
  const s = { transcript: [] as { who: "Caller" | "Agent"; text: string }[] };
  addLine(s, "Caller", "Hey, can I");
  addLine(s, "Caller", "Hey, can I order some clothes, please?");
  addLine(s, "Caller", "Hey, can I order some clothes please?");
  addLine(s, "Agent", "Absolutely.");
  addLine(s, "Caller", "Um, I need some linen.");
  assert.deepEqual(s.transcript.map((t) => t.text), ["Hey, can I order some clothes please?", "Absolutely.", "Um, I need some linen."]);
});

test("key terms come from the business name and its price list", async () => {
  const { keyTerms, nextDays } = await import("../src/prompt.ts");
  const ctx = baseContext({}, {});
  const withPrices = { ...ctx, business: { ...ctx.business, trade: "laundry" }, kbData: { data: { laundry: [{ title: "Dry cleaning", items: [{ name: "Two-piece suit", price: "14" }, { name: "Shirt (washed & pressed)", price: "3" }] }] } } };
  const t = keyTerms(withPrices as any);
  assert.ok(t.includes(ctx.business.name));
  assert.ok(t.includes("suit") && t.includes("shirt") && t.includes("Two-piece suit"));
  assert.ok(t.length <= 100 && t.every((x) => x.length <= 50));
  assert.match(nextDays(3, new Date("2026-12-14T12:00:00Z")), /^Mon 14 Dec, Tue 15 Dec, Wed 16 Dec$/);
});

test("key terms put the business's own places and Irish places in, Drogheda first", async () => {
  const { keyTerms, ownPlaces } = await import("../src/prompt.ts");
  const ctx = baseContext({}, {});
  const c = { ...ctx, business: { ...ctx.business, trade: "laundry" }, kbData: { biz: { address: "Unit 5A Aston Green, Aston Village, Drogheda" }, trade: { laundry: { 0: "Drogheda, Laytown, Bettystown and Termonfeckin" } }, data: { laundry: [{ title: "Dry cleaning", items: [{ name: "Two-piece suit", price: "14" }] }] } } };
  assert.ok(ownPlaces(c as any).includes("Drogheda"));
  assert.ok(!ownPlaces(c as any).includes("Unit"));
  const t = keyTerms(c as any);
  assert.ok(t.indexOf("Drogheda") < 5);
  assert.ok(t.includes("suit") && t.includes("Louth") && t.includes("Navan"));
  assert.ok(t.length <= 100);
});

test("reminder calls know what the customer said when they booked", async () => {
  const { bookingNotes } = await import("../src/reminders.ts");
  const { reminderInstructions } = await import("../src/prompt.ts");
  const notes = bookingNotes({
    details: { Address: "1 Harmons Garden", Phone: "+353 89 988 6044" },
    bookedOnCall: { summary: "Elaine booked a collection; doorbell broken.", details: { Dog: "Barks at side gate", address: "1 Harmons Garden", Booking: "Wash & fold" } },
  });
  assert.match(notes, /doorbell broken/);
  assert.match(notes, /Dog: Barks/);
  assert.doesNotMatch(notes, /Phone|Booking:/);
  assert.equal(notes.match(/1 Harmons Garden/g)?.length, 1);
  const text = reminderInstructions(baseContext({}, {}), { customer_name: "Elaine", service: "Collection", starts_at: "2026-12-14T15:30:00Z", notes });
  assert.match(text, /WHAT THEY SAID WHEN THEY BOOKED[\s\S]*Dog: Barks/);
});
