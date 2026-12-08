// Run after `vite build` (wired in package.json "build").
// Writes static HTML (title, description, canonical, real content inside #root)
// for public routes, so crawlers see content without running JavaScript.
// React still mounts over it in the browser. Property pages are read from
// Supabase at build time; if the network or table is unavailable they are
// skipped with a warning and the build still succeeds.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { GUIDES } from "../src/lib/guides.js";

const SITE = "https://www.florapro.ir";
const SB_URL = "https://grbtuoaoygpbtjrmxbkp.supabase.co";
const SB_KEY = "sb_publishable_ZsdjW98Vn889i66yyh3pEw_5QIk0qTN"; // public anon key (same as src/lib/supabaseClient.js)
const DIST = "dist";

if (!existsSync(`${DIST}/index.html`)) { console.error("prerender: dist/index.html not found — run vite build first"); process.exit(1); }
const template = readFileSync(`${DIST}/index.html`, "utf8");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const toman = (n) => Math.round(n).toLocaleString("en-US") + " تومان";

function page({ path, title, description, body, jsonld }) {
  const url = `${SITE}${path === "/" ? "/" : path}`;
  let h = template;
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`);
  h = h.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${esc(url)}$2`);
  h = h.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`);
  h = h.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`);
  h = h.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${esc(url)}$2`);
  h = h.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(title)}$2`);
  h = h.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(description)}$2`);
  if (jsonld) h = h.replace("</head>", `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>\n</head>`);
  h = h.replace('<div id="root"></div>', `<div id="root"><main dir="rtl" lang="fa">${body}</main></div>`);
  const out = path === "/" ? `${DIST}/index.html` : `${DIST}${path}/index.html`;
  mkdirSync(out.replace(/\/index\.html$/, ""), { recursive: true });
  writeFileSync(out, h);
  return path;
}

const crumbs = (items) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${p}` })),
});
const ul = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;

// ---- properties (optional, network) ----
let props = [];
try {
  const r = await fetch(`${SB_URL}/rest/v1/public_properties?select=*&order=updated_at.desc&limit=1000`, { headers: { apikey: SB_KEY } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  props = await r.json();
} catch (e) { console.warn(`prerender: property pages skipped (${e.message})`); }

const done = [];

// ---- guides ----
for (const g of GUIDES) {
  const body = `<article><nav><a href="/">خانه</a> / <a href="/guide">راهنما</a></nav>
<h1>${esc(g.title)}</h1><h2>${esc(g.question)}</h2><p>${esc(g.answer)}</p><p>${esc(g.summary)}</p>
${g.sections.map((s) => `<h2>${esc(s.h)}</h2>${s.p.map((p) => `<p>${esc(p)}</p>`).join("")}`).join("")}
<h2>چک‌لیست خریدار</h2>${ul(g.checklist)}
${g.risks?.length ? `<h2>ریسک‌های رایج</h2>${ul(g.risks)}` : ""}
<h2>پرسش‌های متداول</h2>${g.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
${g.reviewed ? `<p>آخرین بازبینی: ${esc(g.reviewed)}</p>` : ""}
${g.related?.length ? `<h2>مطالب مرتبط</h2><ul>${g.related.map((s) => { const x = GUIDES.find((y) => y.slug === s); return x ? `<li><a href="/guide/${s}">${esc(x.title)}</a></li>` : ""; }).join("")}</ul>` : ""}</article>`;
  done.push(page({ path: `/guide/${g.slug}`, title: `${g.title} | Flora`, description: g.description, body,
    jsonld: crumbs([["خانه", "/"], ["راهنما", "/guide"], [g.title, `/guide/${g.slug}`]]) }));
}
done.push(page({ path: "/guide", title: "راهنمای خرید ملک در سرعین | Flora", description: "راهنمای خرید آپارتمان، پیش‌فروش، قرارداد و سرمایه‌گذاری ملکی در سرعین.",
  body: `<h1>راهنمای خرید ملک در سرعین</h1><ul>${GUIDES.map((g) => `<li><a href="/guide/${g.slug}">${esc(g.title)}</a> — ${esc(g.question)}</li>`).join("")}</ul>` }));

// ---- property list + detail ----
const rowHtml = (p) => `<tr><td><a href="/properties/${encodeURI(p.slug)}">${esc(p.title)}</a></td><td>${esc(p.deal || "")}</td><td>${esc(p.property_type || "")}</td><td>${p.area ? esc(p.area) + " متر" : ""}</td><td>${p.price ? toman(p.price) : ""}</td></tr>`;
done.push(page({ path: "/properties", title: "فایل‌های ملک در سرعین | خرید آپارتمان و ویلا — Flora",
  description: "فهرست فایل‌های فعال خرید آپارتمان، ویلا و پیش‌فروش در سرعین با قیمت و مشخصات.",
  body: `<h1>فایل‌های ملک در سرعین</h1>${props.length ? `<table><thead><tr><th>عنوان</th><th>نوع معامله</th><th>نوع ملک</th><th>متراژ</th><th>قیمت</th></tr></thead><tbody>${props.map(rowHtml).join("")}</tbody></table>` : "<p>برای مشاهده فایل‌ها صفحه را باز کنید.</p>"}`,
  jsonld: crumbs([["خانه", "/"], ["ملک‌ها", "/properties"]]) }));

for (const p of props) {
  if (!p.slug) continue;
  const path = `/properties/${p.slug}`;
  const spec = [["نوع معامله", p.deal], ["نوع ملک", p.property_type], ["متراژ", p.area && `${p.area} متر`], ["تعداد اتاق", p.rooms], ["طبقه", p.floor],
    ["قیمت", p.price && toman(p.price)], ["قیمت هر متر", p.price_per_meter && toman(p.price_per_meter)], ["آدرس", p.address]].filter(([, v]) => v !== null && v !== undefined && v !== "");
  const body = `<article><nav><a href="/">خانه</a> / <a href="/properties">ملک‌ها</a></nav><h1>${esc(p.title)}</h1>
<table><tbody>${spec.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
${p.amenities?.length ? `<h2>امکانات</h2>${ul(p.amenities)}` : ""}
${p.agent_phone ? `<p>تماس: <a href="tel:${esc(p.agent_phone)}">${esc(p.agent_phone)}</a></p>` : ""}
${p.updated_at ? `<p>آخرین به‌روزرسانی: ${esc(String(p.updated_at).slice(0, 10))}</p>` : ""}</article>`;
  const desc = [p.deal, p.property_type, p.area && `${p.area} متر`, p.price && toman(p.price), "در سرعین"].filter(Boolean).join("، ");
  done.push(page({ path, title: `${p.title} | Flora`, description: desc, body, jsonld: crumbs([["خانه", "/"], ["ملک‌ها", "/properties"], [p.title, path]]) }));
}

console.log(`prerender: wrote ${done.length} pages (${props.length} properties)`);
