import { test } from "node:test";
import assert from "node:assert/strict";
import { SITE_LANGS, md5, translateBatch } from "../src/i18n.ts";

const config = { xaiKey: "k", xaiSiteModel: "m" } as never;
const reply = (content: string) =>
  (async () => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 })) as unknown as typeof fetch;

test("translateBatch returns one translation per string, in order", async () => {
  const out = await translateBatch(config, "French", ["Log in", "FREE TRIAL"], reply(JSON.stringify({ t: ["Se connecter", "ESSAI GRATUIT"] })));
  assert.deepEqual(out, ["Se connecter", "ESSAI GRATUIT"]);
});

test("translateBatch refuses a reply with the wrong number of strings", async () => {
  await assert.rejects(translateBatch(config, "French", ["a b", "c d"], reply(JSON.stringify({ t: ["x"] }))), /1 of 2/);
});

test("24 languages, md5 matches Postgres", () => {
  assert.equal(SITE_LANGS.length, 24);
  assert.equal(md5("abc"), "900150983cd24fb0d6963f7d28e17f72");
});
