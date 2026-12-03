import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { fetchListingHtml } from "./fetcher.ts";
import { parseMinaeiListing } from "./parser.ts";
import { downloadMinaeiImages } from "./imageFetcher.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
function errorResponse(code: string, status: number) {
  return new Response(JSON.stringify({ ok: false, code }), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return errorResponse("LINK_INVALID", 405);
  let url = "";
  try {
    const body = await req.json();
    if (typeof body?.url !== "string") return errorResponse("LINK_INVALID", 400);
    url = body.url;
  } catch { return errorResponse("LINK_INVALID", 400); }

  try {
    const fetched = await fetchListingHtml(url);
    const raw = parseMinaeiListing(fetched.html, fetched.finalUrl);
    if (!raw.title && !raw.area && !raw.price) return errorResponse("EXTRACTION_FAILED", 422);
    const images = await downloadMinaeiImages(raw.images.slice(0, 4), fetched.finalUrl);
    return new Response(JSON.stringify({ ok: true, data: { ...raw, source: "minaei", sourceId: null, sourceUrl: fetched.finalUrl, images } }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e) {
    const code = (e as { code?: string })?.code || "PAGE_NOT_ACCESSIBLE";
    const status = code === "LINK_INVALID" ? 400 : code === "RATE_LIMITED" ? 429 : code === "PARSER_FAILED" ? 500 : 502;
    return errorResponse(code, status);
  }
});
