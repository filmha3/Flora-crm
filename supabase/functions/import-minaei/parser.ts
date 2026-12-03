type AnyRecord = Record<string, unknown>;
const digits: Record<string, string> = { "۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9","٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9" };
const latin = (s: string) => s.replace(/[۰-۹٠-٩]/g, d => digits[d] || d);
const clean = (s: string) => decode(s).replace(/\s+/g, " ").trim();
function decode(s: string): string {
  return s.replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&#x([\da-f]+);/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n)));
}
function number(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const s = latin(value).replace(/٫/g, ".").replace(/[,٬\s]/g, "").replace(/[^\d.]/g, "");
  if (!s) return null;
  const n = Number(s); return Number.isFinite(n) ? n : null;
}
function moneyValue(raw: string): number | null {
  const n = number(raw);
  if (n == null) return null;
  if (/میلیارد/.test(raw)) return Math.round(n * 1_000_000_000);
  if (/میلیون/.test(raw)) return Math.round(n * 1_000_000);
  if (/هزار/.test(raw)) return Math.round(n * 1_000);
  return n;
}
function moneyFromText(text: string, label?: RegExp): number | null {
  const section = label ? (text.match(label)?.[1] || "") : text;
  const matches = [...section.matchAll(/([0-9۰-۹٠-٩][0-9۰-۹٠-٩٬,٫.\s]*)\s*(میلیارد|میلیون|هزار)?\s*تومان/g)];
  if (!matches.length) return null;
  const values = matches.map(m => moneyValue(`${m[1]} ${m[2] || ""}`)).filter((n): n is number => n != null);
  // Prefer an explicit full-rial/toman amount over a rounded display such as 17.6 billion.
  const exactIndex = matches.map((m, i) => ({ i, digits: latin(m[1]).replace(/\D/g, "").length, value: values[i] })).filter(x => x.value != null && x.value >= 1_000_000_000).sort((a,b) => b.digits - a.digits)[0];
  return exactIndex?.value ?? values[0] ?? null;
}
function textValue(v: unknown): string | null { return typeof v === "string" && v.trim() ? clean(v) : null; }
function flattenObjects(value: unknown, out: AnyRecord[] = [], depth = 0): AnyRecord[] {
  if (depth > 14 || value == null) return out;
  if (Array.isArray(value)) { for (const x of value) flattenObjects(x, out, depth + 1); return out; }
  if (typeof value === "object") {
    const obj = value as AnyRecord; out.push(obj);
    for (const v of Object.values(obj)) if (v && typeof v === "object") flattenObjects(v, out, depth + 1);
  }
  return out;
}
function valueFor(objects: AnyRecord[], keys: string[]): unknown {
  const wanted = keys.map(k => k.toLowerCase());
  for (const obj of objects) for (const [k,v] of Object.entries(obj)) if (wanted.includes(k.toLowerCase()) && (typeof v === "string" || typeof v === "number")) return v;
  return null;
}
function extractImages(objects: AnyRecord[], html: string): string[] {
  const found: string[] = [];
  const add = (v: unknown) => {
    if (typeof v !== "string") return;
    let s = v.replace(/\\\//g,"/").replace(/\\u0026/g,"&");
    if (s.startsWith("//")) s = `https:${s}`;
    try {
      const u = new URL(s);
      if (u.protocol === "https:" && u.hostname === "media.minaei.com" && (!u.port || u.port === "443") && !u.username && !u.password && u.pathname.startsWith("/minaei-media/properties/")) {
        const cleanUrl = u.toString(); if (!found.includes(cleanUrl)) found.push(cleanUrl);
      }
    } catch { /* not a URL */ }
  };
  // Prefer ordered arrays explicitly named as property galleries/photos.
  for (const obj of objects) for (const [key, val] of Object.entries(obj)) {
    if (/^(gallery|galleries|photos|images|propertyimages|media)$/i.test(key) && Array.isArray(val)) {
      for (const item of val) {
        if (typeof item === "string") add(item);
        else if (item && typeof item === "object") {
          const o = item as AnyRecord; add(o.url); add(o.src); add(o.original); add(o.path);
        }
      }
    }
  }
  // Next.js image optimizer often embeds original image URLs in src query params.
  if (found.length < 4) {
    for (const m of html.matchAll(/https?:\/\/media\.minaei\.com[^\s"'<>]+/g)) add(m[0]);
    for (const m of html.matchAll(/https?:\\\/\\\/media\.minaei\.com[^\s"'<>]+/g)) add(m[0].replace(/\\\//g,"/"));
    for (const m of html.matchAll(/url=(https?%3A%2F%2Fmedia\.minaei\.com[^&"'<>]+)/gi)) {
      try { add(decodeURIComponent(m[1])); } catch { add(m[1]); }
    }
    for (const m of html.matchAll(/(?:src|url)=([^&"'<>]*media(?:%3A|:)\/?\/?minaei\.com[^&"'<>]+)/gi)) {
      try { add(decodeURIComponent(m[1])); } catch { add(m[1]); }
    }
  }
  return found.slice(0,4);
}
function labeled(text: string, labels: string[]): string | null {
  const chunks = text.split("|").map(x => x.trim()).filter(Boolean);
  for (const label of labels) {
    for (let i = 0; i < chunks.length; i++) {
      const at = chunks[i].indexOf(label);
      if (at < 0) continue;
      const inline = chunks[i].slice(at + label.length).replace(/^\s*[:：]?\s*/, "").trim();
      if (inline) return inline;
      if (chunks[i + 1]) return chunks[i + 1];
    }
  }
  return null;
}

export function parseMinaeiListing(html: string, sourceUrl: string) {
  const objects: AnyRecord[] = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { flattenObjects(JSON.parse(m[1]), objects); } catch { /* malformed structured data */ }
  }
  for (const m of html.matchAll(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { flattenObjects(JSON.parse(m[1]), objects); } catch { /* malformed hydration data */ }
  }
  const metaTitle = (() => {
    const m = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i) || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    return m?.[1] ? clean(m[1].replace(/\s*[|–-]\s*مینایی.*$/i,"")) : null;
  })();
  const title = metaTitle || textValue(valueFor(objects,["propertyTitle","title","name"]));
  const metaDescription = (() => {
    const m = html.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']+)/i); return m?.[1] ? clean(m[1]) : null;
  })();
  const baseDescription = metaDescription || textValue(valueFor(objects,["description","details","body"]));
  const plain = clean(html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," | "));
  const get = (keys: string[], labels: string[]) => valueFor(objects,keys) ?? labeled(plain,labels);
  const area = number(get(["area","metrage","areaSize"," متراژ"],["متراژ","زیربنا","مساحت"])) ?? number(title?.match(/[\d۰-۹٠-٩]+\s*متری/)?.[0] || null);
  const roomValue = get(["bedrooms","rooms","roomCount"],["تعداد خواب","خواب","اتاق خواب"]);
  const roomWords: Record<string, number> = { "بدون خواب": 0, "استودیو": 0, "یک خواب": 1, "دو خواب": 2, "سه خواب": 3, "چهار خواب": 4, "پنج خواب": 5 };
  const roomTitle = title?.match(/(\d+)\s*خواب|بدون خواب|استودیو|یک خواب|دو خواب|سه خواب|چهار خواب|پنج خواب/i)?.[0];
  const rooms = number(roomValue) ?? (roomValue ? roomWords[clean(String(roomValue))] ?? null : null) ?? (roomTitle ? (number(roomTitle) ?? roomWords[roomTitle] ?? null) : null);
  const floor = number(get(["floor","floorNumber","unitFloor"],["طبقه"]));
  const totalFloors = number(get(["totalFloors","buildingFloors","floorsCount"],["تعداد طبقات","کل طبقات"]));
  const yearBuilt = number(get(["yearBuilt","builtYear","constructionYear"],["سال ساخت","سال بنا"]));
  const totalPriceRaw = get(["totalPrice","priceAmount","amount","price"],["قیمت کل","قیمت نهایی","مبلغ کل","قیمت فروش"]);
  const parseMoney = (v: unknown) => typeof v === "number" ? v : typeof v === "string" ? (/میلیارد|میلیون|هزار|تومان/.test(v) ? moneyFromText(v) : number(v)) : null;
  const pageTotalPrice = moneyFromText(plain, /(?:قیمت فروش|قیمت کل|قیمت نهایی)\s*([\s\S]{0,140})/);
  const totalPrice = pageTotalPrice ?? parseMoney(totalPriceRaw);
  const perMeterRaw = get(["pricePerMeter","pricePerSquareMeter","meterPrice"],["قیمت هر متر","هر متر"]);
  const pagePerMeter = moneyFromText(plain, /قیمت هر متر\s*([\s\S]{0,60})/);
  let pricePerMeter = pagePerMeter ?? parseMoney(perMeterRaw);
  const price = totalPrice ?? (pricePerMeter && area ? pricePerMeter * area : null);
  if (!pricePerMeter && price && area) pricePerMeter = Math.round(price / area);
  const address = textValue(valueFor(objects,["address","streetAddress","fullAddress"])) || labeled(plain,["آدرس","موقعیت"]);
  const cityText = ["اردبیل","سرعین"].filter(x=>plain.includes(x)).join("، ");
  const pageAddress = plain.match(/اردبیل\s*[،,]\s*سرعین\s*[،,]\s*[^|؛\n]{1,45}/)?.[0];
  const fullAddress = address || (pageAddress ? clean(pageAddress) : (cityText || null));
  const direction = textValue(valueFor(objects,["direction","buildingDirection"])) || labeled(plain,["جهت ساختمان","جهت ملک"]);
  const bathrooms = number(get(["bathrooms","bathroomCount"],["سرویس بهداشتی","تعداد سرویس"]));
  const parkingText = labeled(plain,["پارکینگ"]);
  const elevatorText = labeled(plain,["آسانسور"]);
  const hasAmenity = (v: string | null) => v == null ? null : /^(دارد|موجود|✓|بله)/i.test(v) ? true : /^(ندارد|ناموجود|خیر)/i.test(v) ? false : null;
  const parkingRaw = valueFor(objects,["parking"]);
  const elevatorRaw = valueFor(objects,["elevator"]);
  const parking = typeof parkingRaw === "boolean" ? parkingRaw : hasAmenity(parkingText);
  const elevator = typeof elevatorRaw === "boolean" ? elevatorRaw : hasAmenity(elevatorText);
  const detailPairs: [string, string[]][] = [
    ["وضعیت سند", ["وضعیت سند"]], ["شرایط فروش", ["شرایط فروش"]], ["کفپوش", ["نوع کفپوش"]],
    ["تجهیزات آشپزخانه", ["تجهیزات آشپزخانه"]], ["کمد دیواری", ["کمد دیواری"]], ["اتاق مستر", ["اتاق مستر"]],
    ["سقف و دیوار", ["سقف و دیوار"]], ["پنجره و تراس", ["پنجره و تراس"]], ["سیستم گرمایش", ["سیستم گرمایش"]],
    ["حفاظت", ["حفاظت"]], ["مشاعات", ["مشاعات کلی ساختمان"]],
  ];
  const extraDetails = detailPairs.map(([label, keys]) => { const v = labeled(plain,keys); return v ? `${label}: ${v}` : ""; }).filter(Boolean);
  const description = [baseDescription, ...extraDetails].filter(Boolean).join(" | ") || null;
  const images = extractImages(objects, html);
  return {
    title, description, price, pricePerMeter, area, rooms, floor, totalFloors, yearBuilt,
    bathrooms, direction, parking, elevator, address: fullAddress,
    dealType: /پیش.?فروش/.test(plain) ? "پیش‌فروش" : "فروش",
    propertyType: /ویلا/.test(title || "") ? "ویلا" : /زمین/.test(title || "") ? "زمین" : "آپارتمان",
    images: images.map((sourceUrl, position) => ({ sourceUrl, position })), sourceUrl,
    // Intentionally no listing code / sourceId is extracted or returned.
    sourceId: null,
  };
}
