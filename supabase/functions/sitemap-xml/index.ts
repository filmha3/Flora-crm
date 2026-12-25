import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const STATIC_PAGES = ["", "properties", "about", "contact", "guide",
  "guide/second-home-sarein", "guide/furnished-luxury-sarein", "guide/buy-property-sarein", "guide/pre-sale-sarein", "guide/apartment-prices-sarein", "guide/property-contract-sarein", "guide/property-investment-sarein"];

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

Deno.serve(async () => {
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: rows, error } = await admin.from("public_properties").select("slug, updated_at").order("updated_at", { ascending: false }).limit(5000);

  if (error) return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "60" } });
  const urls: string[] = STATIC_PAGES.map((p) =>
    `  <url><loc>https://www.florapro.ir/${p}</loc><changefreq>weekly</changefreq><priority>${p === "" ? "1.0" : "0.7"}</priority></url>`
  );
  for (const r of rows || []) {
    urls.push(`  <url><loc>https://www.florapro.ir/properties/${esc(encodeURIComponent(r.slug))}</loc><lastmod>${new Date(r.updated_at).toISOString().slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
});
