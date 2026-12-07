// Converts an ANSR design template (.dc.html: <x-dc> markup + DCLogic class)
// into a React view (.tsx) and a logic module (.logic.ts).
// Usage: node convert.mjs <in.html> <outDir> <Name> <linkMapJSON>
import fs from "node:fs";
import path from "node:path";
import { parseDocument } from "htmlparser2";

const [, , inFile, outDir, Name, linkJson = "{}"] = process.argv;
const LINKS = JSON.parse(linkJson);
const src = fs.readFileSync(inFile, "utf8");

const xdc = src.slice(src.indexOf("<x-dc>") + 6, src.lastIndexOf("</x-dc>"));
const scriptMatch = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/);
const logicSrc = scriptMatch ? scriptMatch[1] : "class Component extends DCLogic { renderVals() { return {}; } }";

const doc = parseDocument(xdc, {
  lowerCaseAttributeNames: false,
  lowerCaseTags: false,
  recognizeSelfClosing: true,
  decodeEntities: true,
});

const VOID = new Set(["input", "img", "br", "hr", "meta", "link", "source", "area", "col", "wbr"]);
const NO_WS = new Set(["table", "thead", "tbody", "tfoot", "tr", "select", "colgroup", "svg", "g", "defs", "ul", "ol", "head", "html"]);
const ATTR = {
  class: "className", for: "htmlFor", tabindex: "tabIndex", maxlength: "maxLength", minlength: "minLength",
  autocomplete: "autoComplete", readonly: "readOnly", colspan: "colSpan", rowspan: "rowSpan",
  inputmode: "inputMode", autofocus: "autoFocus", crossorigin: "crossOrigin", srcset: "srcSet",
  viewbox: "viewBox", "xlink:href": "xlinkHref", enterkeyhint: "enterKeyHint", spellcheck: "spellCheck",
};
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
const PATH = /^[A-Za-z_$][\w$]*(\.[\w$]+)*$/;
let styles = "";

function expr(e, scope) {
  e = e.trim();
  if (!PATH.test(e)) {
    if (e === "false" || e === "true") return e;
    throw new Error("Unsupported hole: " + e);
  }
  const head = e.split(".")[0];
  return scope.has(head) ? e : "V." + e;
}
function strOrTpl(v, scope) {
  const whole = v.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
  if (whole) return { kind: "expr", code: expr(whole[1], scope) };
  if (!v.includes("{{")) return { kind: "str", code: v };
  const tpl = v.replace(/`/g, "\\`").replace(/\$\{/g, "\\${").replace(HOLE, (_, h) => "${" + expr(h, scope) + "}");
  return { kind: "expr", code: "`" + tpl + "`" };
}
function styleObj(v, scope) {
  const parts = [];
  for (const decl of v.split(";")) {
    const i = decl.indexOf(":");
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    const val = decl.slice(i + 1).trim();
    if (!k) continue;
    const key = k.startsWith("--") ? JSON.stringify(k) : camel(k);
    const r = strOrTpl(val, scope);
    parts.push(key + ": " + (r.kind === "str" ? JSON.stringify(r.code) : r.code));
  }
  return "{{ " + parts.join(", ") + " }}";
}
function attrs(el, scope) {
  const out = [];
  const a = el.attribs || {};
  const isSvg = el.__svg;
  const hasHandler = "onChange" in a || "onInput" in a;
  for (let [k, v] of Object.entries(a)) {
    if (k.startsWith("hint-")) continue;
    if (k === "style") { out.push("style=" + styleObj(v, scope)); continue; }
    let name = ATTR[k.toLowerCase()] || k;
    if (isSvg && !k.startsWith("aria-") && !k.startsWith("data-") && k.includes("-")) name = camel(k);
    if (k === "xmlns:xlink") continue;
    if (el.name === "input" && k === "value" && !hasHandler) name = "defaultValue";
    if (el.name === "input" && k === "checked" && !hasHandler) name = "defaultChecked";
    if (el.name === "a" && k === "href" && LINKS[v] !== undefined) v = LINKS[v];
    if (v === "" && !["alt", "value", "placeholder", "href"].includes(k)) { out.push(name); continue; }
    const r = strOrTpl(v, scope);
    out.push(name + "=" + (r.kind === "str" ? JSON.stringify(r.code) : "{" + r.code + "}"));
  }
  return out.length ? " " + out.join(" ") : "";
}
function textNode(t, parent, scope) {
  if (/^\s*$/.test(t)) {
    if (parent && NO_WS.has(parent.name)) return "";
    if (parent && parent.__svg) return "";
    return t.length ? '{" "}' : "";
  }
  const collapsed = t.replace(/\s+/g, " ");
  let out = "";
  let last = 0;
  collapsed.replace(HOLE, (m, h, idx) => {
    if (idx > last) out += "{" + JSON.stringify(collapsed.slice(last, idx)) + "}";
    out += "{" + expr(h, scope) + "}";
    last = idx + m.length;
    return m;
  });
  if (last < collapsed.length) out += "{" + JSON.stringify(collapsed.slice(last)) + "}";
  return out;
}
let loopN = 0;
function node(n, parent, scope) {
  if (n.type === "text") return textNode(n.data, parent, scope);
  if (n.type === "comment") return "";
  if (n.type !== "tag" && n.type !== "script" && n.type !== "style") return "";
  const name = n.name;
  if (name === "helmet") {
    for (const c of n.children) if (c.name === "style") styles += c.children.map((x) => x.data).join("");
    return "";
  }
  if (name === "style") { styles += n.children.map((x) => x.data).join(""); return ""; }
  if (name === "script") return "";
  if (name === "sc-if") {
    const cond = n.attribs.value.match(/^\{\{\s*([^}]+?)\s*\}\}$/)[1];
    return "{" + expr(cond, scope) + " ? (<>" + kids(n, parent, scope) + "</>) : null}";
  }
  if (name === "sc-for") {
    const list = n.attribs.list.match(/^\{\{\s*([^}]+?)\s*\}\}$/)[1];
    const as = n.attribs.as;
    const idx = "__i" + loopN++;
    const s2 = new Set(scope); s2.add(as);
    return "{(" + expr(list, scope) + " || []).map((" + as + ": any, " + idx + ": number) => (<Fragment key={" + idx + "}>" + kids(n, parent, s2) + "</Fragment>))}";
  }
  n.__svg = name === "svg" || (parent && parent.__svg);
  const open = "<" + name + attrs(n, scope);
  if (VOID.has(name)) return open + " />";
  const inner = kids(n, n, scope);
  if (!inner) return open + " />";
  return open + ">" + inner + "</" + name + ">";
}
function kids(n, parent, scope) {
  return (n.children || []).map((c) => node(c, parent, scope)).join("\n");
}

const jsx = kids(doc, null, new Set());

// ---- logic module
let logic = logicSrc.replace("class Component extends DCLogic", "export class Logic extends DCLogic");
const imports = ['import { DCLogic } from "@/lib/dc";'];
fs.mkdirSync(outDir, { recursive: true });
const logicOut = "// @ts-nocheck\n// Generated from design/" + path.basename(inFile) + " by design/convert.mjs. Edit the design template, not this file.\n" + imports.join("\n") + "\n" + (process.env.DC_PRELUDE || "") + "\n" + logic.trim() + "\n";
fs.writeFileSync(path.join(outDir, Name + ".logic.ts"), logicOut);

const view = `// @ts-nocheck
// Generated from design/${path.basename(inFile)} by design/convert.mjs. Edit the design template, not this file.
import { Fragment } from "react";
import { useDC } from "@/lib/dc";
import { Logic } from "./${Name}.logic";

const CSS = ${JSON.stringify(styles)};

export function ${Name}View(props: Record<string, unknown>) {
  const V: any = useDC((props.Logic as any) || Logic, props);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      ${jsx}
    </>
  );
}
`;
fs.writeFileSync(path.join(outDir, Name + ".view.tsx"), view);
console.log(Name, "ok", jsx.length, "chars, css", styles.length);
