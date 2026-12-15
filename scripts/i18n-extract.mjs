// Collects the English text of the public website (home, sign-up, log in, industries,
// about, contact, legal...) into public/i18n/source.json. The voice server reads that
// file from the live site, translates anything new into each language and saves it in
// Supabase (site_translations); the browser then swaps the words on the page.
// Runs before every website build (see "build" in package.json).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILES = [
  "src/views/generated/Main.view.tsx",
  "src/views/generated/Main.logic.ts",
  "src/views/generated/Signup.view.tsx",
  "src/views/generated/Signup.logic.ts",
  "src/views/pages.tsx",
  "src/components/ansr-signup.tsx",
  "src/components/field.tsx",
  "src/components/not-found.tsx",
  "src/lib/error-component.tsx",
  "src/lib/ansr/trade-list.ts",
  "src/lib/ansr/trade-pages.ts",
  "src/components/language-switcher.tsx",
  "src/components/help-widget.tsx",
  "src/components/app/trial-lock.tsx",
];
const DIRS = ["src/components/marketing", "src/routes/industries", "src/routes/blog", "src/routes/checkout"];
const TOP_ROUTES = fs
  .readdirSync(path.join(ROOT, "src/routes"))
  .filter((f) => /\.tsx?$/.test(f) && !f.startsWith("__"))
  .map((f) => `src/routes/${f}`);

/** Must match normalise() in src/lib/i18n/translator.ts. */
export const normalise = (s) => s.replace(/\s+/g, " ").trim();

function keep(s) {
  if (s.length < 2 || s.length > 1500) return false;
  if (!/[A-Za-zÀ-ÿ]/.test(s)) return false;
  if (/^(\/|#|\.\/|@\/|https?:|mailto:|tel:|data:)/.test(s) || s.includes("://")) return false;
  if (s.includes("=>") || /[{};]\s*[a-z-]+\s*:/.test(s) || /^[.#@]?[a-z-]+\s*\{/.test(s)) return false; // code and CSS
  if (/\b[a-z]+_[a-z_]+\b/.test(s)) return false; // database column names
  const words = s.split(" ");
  // Single lowercase tokens are identifiers, not visible text.
  if (words.length === 1 && /^[a-z0-9_.:\-\/\[\]#%!()=,]+$/.test(s)) return false;
  // Class lists: every token looks like a CSS class and at least one has a dash or colon.
  if (words.every((w) => /^[a-z0-9\-:\[\]#\/.%!_&>()A-F,]+$/.test(w)) && words.some((w) => /[-:\[]/.test(w))) return false;
  if (/^[A-Z0-9_]+$/.test(s)) return false; // CONSTANTS
  if (words.length === 1 && /^[a-z]+[A-Z]\w*$/.test(s)) return false; // camelCase names
  if (!/[A-Za-zÀ-ÿ]/.test(s.replace(/\b\d*\.?\d+(px|em|rem|vh|vw|ms|s|deg|fr)\b/g, ""))) return false; // CSS sizes
  return true;
}

const out = new Set();
function scan(file) {
  const text = fs.readFileSync(path.join(ROOT, file), "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const add = (raw) => {
    const s = normalise(raw);
    if (keep(s)) out.add(s);
  };
  const visit = (n) => {
    if (ts.isJsxText(n)) add(n.getText());
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      // Skip imports, object keys and comparisons with plain identifiers.
      const p = n.parent;
      if (!(p && (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || (ts.isPropertyAssignment(p) && p.name === n)))) add(n.text);
    } else if (ts.isTemplateExpression(n)) {
      add(n.head.text);
      for (const sp of n.templateSpans) add(sp.literal.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}

const files = [...FILES, ...TOP_ROUTES];
for (const d of DIRS) {
  const abs = path.join(ROOT, d);
  if (!fs.existsSync(abs)) continue;
  for (const f of fs.readdirSync(abs)) if (/\.tsx?$/.test(f)) files.push(`${d}/${f}`);
}
for (const f of files) if (fs.existsSync(path.join(ROOT, f))) scan(f);

const list = [...out].sort();
fs.mkdirSync(path.join(ROOT, "public/i18n"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "public/i18n/source.json"), JSON.stringify({ count: list.length, strings: list }));
console.log(`i18n: ${list.length} strings from ${files.length} files`);
