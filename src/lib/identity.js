// Visitor pseudonyms and bot protection. No cookies: limits use a keyed hash of the IP address that
// changes every day, so rows can't be linked across days and the address is never stored.
import { pseudonymize } from "./pii.js";

/** One connection usually owns a whole IPv6 /64, so its addresses count as one visitor. IPv4 stays as it is. */
export function network(ip) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.toLowerCase().split("::"), left = head.split(":").filter(Boolean), right = tail.split(":").filter(Boolean);
  const all = ip.includes("::") ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return `${all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export async function visitorHash(request, env, now = new Date()) {
  const key = env.VISITOR_HASH_KEY
    ? await crypto.subtle.importKey("raw", new TextEncoder().encode(env.VISITOR_HASH_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
    : undefined; // falls back to a random per-instance key
  return pseudonymize(`${now.toISOString().slice(0, 10)}|${network(request.headers.get("cf-connecting-ip") || "unknown")}`, key);
}

export async function verifyTurnstile(env, cfg, token, ip, fetchImpl = fetch) {
  if (!cfg.requireTurnstile) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const body = new FormData();
    body.append("secret", env.TURNSTILE_SECRET);
    body.append("response", token);
    if (ip) body.append("remoteip", ip);
    const r = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) });
    return (await r.json()).success === true;
  } catch { return false; }
}
