const HOSTS = new Set(["minaei.com", "www.minaei.com"]);
const MAX_REDIRECTS = 4;
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 10000;

function validUrl(raw: string): URL {
  let u: URL;
  try { u = new URL(raw); } catch { throw Object.assign(new Error("invalid url"), { code: "LINK_INVALID" }); }
  if (u.protocol !== "https:" || !HOSTS.has(u.hostname.toLowerCase()) || (u.port && u.port !== "443") || u.username || u.password || !u.pathname.startsWith("/properties/")) {
    throw Object.assign(new Error("unsupported listing url"), { code: "LINK_INVALID" });
  }
  u.hash = "";
  return u;
}

export async function fetchListingHtml(raw: string): Promise<{ html: string; finalUrl: string }> {
  let current = validUrl(raw);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(current.toString(), {
        redirect: "manual", signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; FloraCRM/1.0)", "Accept": "text/html,application/xhtml+xml", "Accept-Language": "fa-IR,fa;q=0.9,en;q=0.5" },
      });
    } catch (e) {
      throw Object.assign(new Error((e as Error).name === "AbortError" ? "timeout" : "fetch failed"), { code: "PAGE_NOT_ACCESSIBLE" });
    } finally { clearTimeout(timer); }
    if (res.status === 429) throw Object.assign(new Error("rate limited"), { code: "RATE_LIMITED" });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc || hop === MAX_REDIRECTS) throw Object.assign(new Error("redirect limit"), { code: "PAGE_NOT_ACCESSIBLE" });
      try { current = validUrl(new URL(loc, current).toString()); }
      catch { throw Object.assign(new Error("unsafe redirect"), { code: "PAGE_NOT_ACCESSIBLE" }); }
      continue;
    }
    if (!res.ok) throw Object.assign(new Error(`http ${res.status}`), { code: "PAGE_NOT_ACCESSIBLE" });
    const len = Number(res.headers.get("content-length") || 0);
    if (len > MAX_BYTES) throw Object.assign(new Error("page too large"), { code: "PAGE_NOT_ACCESSIBLE" });
    const reader = res.body?.getReader();
    if (!reader) throw Object.assign(new Error("empty response"), { code: "PAGE_NOT_ACCESSIBLE" });
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) { await reader.cancel(); throw Object.assign(new Error("page too large"), { code: "PAGE_NOT_ACCESSIBLE" }); }
      chunks.push(value);
    }
    const all = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { all.set(chunk, offset); offset += chunk.length; }
    return { html: new TextDecoder().decode(all), finalUrl: current.toString() };
  }
  throw Object.assign(new Error("redirect limit"), { code: "PAGE_NOT_ACCESSIBLE" });
}
