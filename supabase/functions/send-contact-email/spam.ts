// Single source of truth for contact-form spam rules (server-side).
export const HONEYPOT_FIELDS = ["_hp", "_hp_fax", "_hp_url"] as const;
export const MIN_FILL_MS = 3500;
export const MAX_FILL_MS = 2 * 60 * 60 * 1000;
const MAX_LINKS = 1;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_MAX_PER_IP = 3;
const RATE_MAX_PER_EMAIL = 2;

const SPAM_TLDS = /\.(ru|su|xyz|top|click|icu|cn|buzz|loan|work|monster|rest|cyou|sbs)\b/i;
const URL_SRC = "(https?:\\/\\/|www\\.|t\\.me\\/|bit\\.ly)";
const URL_TEST = new RegExp(URL_SRC, "i");
const URL_ALL = new RegExp(URL_SRC, "gi");
const KEYWORDS = [
  "seo", "backlink", "crypto", "bitcoin", "casino", "viagra", "cialis", "porn", "loan",
  "forex", "investment opportunity", "guest post", "rank your website", "first page of google",
  "web design services", "lead generation", "telegram", "whatsapp me", "dear sir", "make money",
];
const KEYWORD_RE = new RegExp(`\\b(${KEYWORDS.map((k) => k.replace(/ /g, "\\s+")).join("|")})\\b`, "i");
const NON_LATIN = /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Arabic}\p{Script=Hangul}\p{Script=Thai}]/u;

const hits = new Map<string, number[]>();
function overLimit(key: string, max: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}

export interface SpamInput {
  name: string; email: string; phone?: string; message?: string;
  meta: Record<string, unknown>; ip: string;
}

/** Returns a reason string if spam, otherwise null. */
export function detectSpam({ name, email, phone = "", message = "", meta, ip }: SpamInput): string | null {
  if (HONEYPOT_FIELDS.some((f) => typeof meta[f] === "string" && (meta[f] as string).trim() !== "")) return "honeypot";
  const t = meta._t;
  if (typeof t !== "number" || !Number.isFinite(t) || t < MIN_FILL_MS || t > MAX_FILL_MS) return "timing";
  if (meta._js !== "1") return "no-js";

  const all = `${name} ${phone} ${message}`;
  if (URL_TEST.test(name) || URL_TEST.test(phone) || /@/.test(name)) return "link-in-field";
  if ((message.match(URL_ALL) ?? []).length > MAX_LINKS) return "too-many-links";
  if (SPAM_TLDS.test(all) || SPAM_TLDS.test(email)) return "spam-tld";
  if (NON_LATIN.test(all)) return "script";
  if (KEYWORD_RE.test(all)) return "keyword";
  if (phone && !/^[+\d\s()./-]{5,30}$/.test(phone)) return "phone-format";
  if (/(.)\1{9,}/.test(all)) return "repetition";

  if (overLimit(`ip:${ip}`, RATE_MAX_PER_IP)) return "rate-ip";
  if (overLimit(`em:${email.toLowerCase()}`, RATE_MAX_PER_EMAIL)) return "rate-email";
  return null;
}
