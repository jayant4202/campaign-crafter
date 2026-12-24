// HTTP helpers: security headers (portfolio docs/PROTOTYPES.md §2, tightened), JSON and error
// responses, capped body parsing and origin checks.
export function securityHeaders({ turnstile = false, webAnalytics = false, upgrade = true } = {}) {
  const ts = turnstile ? " https://challenges.cloudflare.com" : "";
  return {
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "Content-Security-Policy": [
      "default-src 'self'", `script-src 'self'${ts}${webAnalytics ? " https://static.cloudflareinsights.com" : ""}`, "style-src 'self'",
      "img-src 'self' data: blob:", "font-src 'self'", `connect-src 'self'${webAnalytics ? " https://cloudflareinsights.com" : ""}`,
      `frame-src ${turnstile ? "https://challenges.cloudflare.com" : "'none'"}`, "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
      ...(upgrade ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
}
export function withHeaders(response, headers) {
  const r = new Response(response.body, response);
  for (const [k, v] of Object.entries(headers)) r.headers.set(k, v);
  return r;
}
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

/** An error the visitor may see. `message` is shown as written; `fields` maps to form inputs. */
export class AppError extends Error {
  constructor(status, code, message, extra = {}) { super(message); Object.assign(this, { status, code, extra }); }
}
export async function readJson(request, maxBytes) {
  if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) throw new AppError(415, "unsupported_media_type", "Send application/json.");
  const tooLarge = () => new AppError(413, "too_large", "That brief is too long. Shorten the description and try again.");
  if (Number(request.headers.get("content-length") || 0) > maxBytes) throw tooLarge();
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) throw tooLarge();
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* falls through */ }
  throw new AppError(400, "bad_json", "The request wasn’t valid JSON.");
}
/** Browsers always send Origin on a cross-site POST; anything foreign is refused. */
export function isSameOrigin(request, url, allowed) {
  const origin = request.headers.get("origin");
  return !origin || origin === url.origin || allowed.includes(origin);
}
