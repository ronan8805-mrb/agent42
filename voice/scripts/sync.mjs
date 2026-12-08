// Copies the knowledge-base reader and trade templates from the website code, so the
// voice agent reads a business's knowledge base exactly as the dashboard shows it.
import fs from "node:fs";
const from = new URL("../../src/lib/ansr/", import.meta.url);
const to = new URL("../src/shared/", import.meta.url);
fs.copyFileSync(new URL("trades.json", from), new URL("trades.json", to));
const kb = fs.readFileSync(new URL("kb-export.ts", from), "utf8")
  .replace('from "./trades.json";', 'from "./trades.json" with { type: "json" };');
fs.writeFileSync(new URL("kb-export.ts", to), kb);
console.log("synced kb-export.ts and trades.json");
