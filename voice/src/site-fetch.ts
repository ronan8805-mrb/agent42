// Fetching a business's public website safely, and turning pages into plain text.
// The address comes from a customer, so every request (and every redirect) must go to a
// public internet address: never this server, Railway's private network or cloud metadata.
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";

const MAX_BYTES = 3_000_000;
const TIMEOUT_MS = 12_000;
const UA = "Mozilla/5.0 (compatible; ANSR-SiteReader/1.0; +https://ansrmycall.com)";

/** True for addresses that aren't on the public internet. */
export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
      (a === 169 && b === 254) || // link-local, cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (net.isIPv6(ip)) {
    const x = ip.toLowerCase();
    if (x === "::" || x === "::1") return true;
    const mapped = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(x) || x.startsWith("64:ff9b:") || x.startsWith("2001:db8");
  }
  return true;
}

/** DNS lookup that refuses private addresses, checked at connect time (so a redirect or a DNS trick can't slip past). */
const safeLookup: net.LookupFunction = (host, opts, cb) => {
  dns.lookup(host, { ...opts, all: true }, (err, addrs) => {
    if (err) return cb(err, "", 0);
    const list = (addrs as unknown as dns.LookupAddress[]).filter((a) => !isPrivateIp(a.address));
    if (!list.length) return cb(new Error("That address isn't a public website"), "", 0);
    if ((opts as { all?: boolean }).all) return (cb as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    cb(null, list[0].address, list[0].family);
  });
};

export type Fetched = { url: string; status: number; type: string; body: Buffer };

/** Normalise what a customer typed into a full https URL, or null if it isn't a usable web address. */
export function normaliseUrl(raw: string): URL | null {
  let s = String(raw ?? "").trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol)) return null;
    if (u.username || u.password) return null;
    if (u.port && !["80", "443"].includes(u.port)) return null;
    if (!u.hostname.includes(".") || net.isIP(u.hostname.replace(/^\[|\]$/g, ""))) return null;
    u.hash = "";
    return u;
  } catch {
    return null;
  }
}

function getOnce(u: URL): Promise<Fetched & { location?: string }> {
  return new Promise((resolve, reject) => {
    const lib = u.protocol === "https:" ? https : http;
    const req = lib.request(
      u,
      {
        method: "GET",
        lookup: safeLookup,
        timeout: TIMEOUT_MS,
        headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.5", "Accept-Encoding": "gzip, deflate, br", "Accept-Language": "en-IE,en;q=0.9" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const type = String(res.headers["content-type"] ?? "").toLowerCase();
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          return resolve({ url: u.href, status, type, body: Buffer.alloc(0), location: String(res.headers.location) });
        }
        const enc = String(res.headers["content-encoding"] ?? "");
        const stream =
          enc.includes("br") ? res.pipe(zlib.createBrotliDecompress()) :
          enc.includes("gzip") ? res.pipe(zlib.createGunzip()) :
          enc.includes("deflate") ? res.pipe(zlib.createInflate()) : res;
        const chunks: Buffer[] = [];
        let size = 0;
        stream.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) { req.destroy(new Error("page too big")); return; }
          chunks.push(c);
        });
        stream.on("end", () => resolve({ url: u.href, status, type, body: Buffer.concat(chunks) }));
        stream.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", reject);
    req.end();
  });
}

/** GET a public page, following up to 5 redirects (each one checked again). */
export async function safeGet(start: URL): Promise<Fetched> {
  let u = start;
  for (let hop = 0; hop < 6; hop++) {
    const r = await getOnce(u);
    if (!r.location) return r;
    const next = normaliseUrl(new URL(r.location, u).href);
    if (!next) throw new Error("redirected somewhere that isn't a website");
    u = next;
  }
  throw new Error("too many redirects");
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", euro: "€", pound: "£", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…", copy: "©" };
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export type Page = { url: string; title: string; text: string; links: string[]; pdfs: string[] };

/** Plain text, title and same-site links from an HTML page. Keeps schema.org data (hours, address, phone). */
export function htmlToPage(html: string, pageUrl: string): Page {
  const base = new URL(pageUrl);
  const title = decodeEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim());
  const jsonLd = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((m) => m[1].trim()).filter((s) => s.length < 20_000);
  const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? "";

  const links: string[] = [];
  const pdfs: string[] = [];
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\1/gi)) {
    const href = decodeEntities(m[2].trim());
    if (!href || /^(mailto:|tel:|javascript:|#)/i.test(href)) continue;
    try {
      const u = new URL(href, base);
      u.hash = "";
      if (!/^https?:$/.test(u.protocol)) continue;
      if (/\.pdf($|\?)/i.test(u.pathname)) pdfs.push(u.href);
      else links.push(u.href);
    } catch { /* bad link */ }
  }

  let body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe|template|head)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|section|article|header|footer|main|aside|nav|li|ul|ol|tr|table|h[1-6]|dt|dd|form|blockquote)\b[^>]*>/gi, "\n")
    .replace(/<\/?(td|th)\b[^>]*>/gi, " | ")
    .replace(/<[^>]+>/g, " ");
  body = decodeEntities(body)
    .split("\n").map((l) => l.replace(/[ \t |]+/g, " ").replace(/^\s*\|\s*|\s*\|\s*$/g, "").trim()).filter(Boolean)
    .filter((l, i, a) => l !== a[i - 1]).join("\n");
  const extra = [metaDesc && `Description: ${decodeEntities(metaDesc)}`, ...jsonLd.map((j) => `Structured data: ${j.replace(/\s+/g, " ")}`)].filter(Boolean);
  return { url: pageUrl, title, text: [...extra, body].join("\n").trim(), links: [...new Set(links)], pdfs: [...new Set(pdfs)] };
}

/** Text from a PDF (a price list or menu). Empty if it can't be read, e.g. a scanned image. */
export async function pdfToText(buf: Buffer): Promise<string> {
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const doc = await getDocumentProxy(new Uint8Array(buf));
    const { text } = await extractText(doc, { mergePages: true });
    return String(Array.isArray(text) ? text.join("\n") : text).replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  } catch {
    return "";
  }
}
