import { createHmac, timingSafeEqual } from "node:crypto";

/** Twilio's request signature: base64(HMAC-SHA1(authToken, url + sorted key/value pairs)). */
export function twilioSignature(authToken: string, url: string, params: URLSearchParams): string {
  const keys = [...new Set([...params.keys()])].sort();
  const data = url + keys.map((k) => k + params.getAll(k).join("")).join("");
  return createHmac("sha1", authToken).update(data).digest("base64");
}

export function validTwilio(authToken: string, url: string, params: URLSearchParams, header: string | undefined): boolean {
  if (!header) return false;
  return same(twilioSignature(authToken, url, params), header);
}

/** Short signed token for our own links (media stream parameters, recording playback). */
export function sign(secret: string, value: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url").slice(0, 32);
}
export function checkSigned(secret: string, value: string, token: string | null | undefined): boolean {
  return !!token && same(sign(secret, value), token);
}

function same(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
