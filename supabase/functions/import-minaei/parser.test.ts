import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { parseMinaeiListing } from "./parser.ts";

Deno.test("extracts Minaei listing fields, first four gallery images, and never returns listing code", () => {
  const gallery = [
    "https://media.minaei.com/minaei-media/properties/a/first",
    "https://media.minaei.com/minaei-media/properties/a/second",
    "https://media.minaei.com/minaei-media/properties/a/third",
    "https://media.minaei.com/minaei-media/properties/a/fourth",
    "https://media.minaei.com/minaei-media/properties/a/fifth",
  ];
  const html = `<html><head><meta property="og:title" content="واحد ۱۵۳ متری دو خواب مستر در مرکز شهر"><meta property="og:description" content="واحد فول فرنیش، خوش نقشه، بر خیابان اصلی"></head><body>
  <script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { property: {
    title: "واحد ۱۵۳ متری دو خواب مستر در مرکز شهر", area: 153, rooms: 2, floor: 2, totalFloors: 7,
    yearBuilt: 1405, totalPrice: 17595000000, pricePerMeter: 115000000, address: "اردبیل، سرعین، میدان دانش",
    bathrooms: 3, direction: "شمالی", gallery, listingCode: "MN-0143", parking: true, elevator: true,
  } } } })}</script><div>پایان‌کار گرفته</div></body></html>`;
  const parsed = parseMinaeiListing(html, "https://www.minaei.com/properties/example");
  assertEquals(parsed.area, 153);
  assertEquals(parsed.rooms, 2);
  assertEquals(parsed.floor, 2);
  assertEquals(parsed.totalFloors, 7);
  assertEquals(parsed.yearBuilt, 1405);
  assertEquals(parsed.price, 17595000000);
  assertEquals(parsed.pricePerMeter, 115000000);
  assertEquals(parsed.address, "اردبیل، سرعین، میدان دانش");
  assertEquals(parsed.bathrooms, 3);
  assertEquals(parsed.images.map((x) => x.sourceUrl), gallery.slice(0, 4));
  assertEquals(parsed.sourceId, null);
  assertEquals("listingCode" in parsed, false);
});

Deno.test("parses area and bedroom count from Minaei title when structured fields are absent", () => {
  const parsed = parseMinaeiListing(`<html><head><meta property="og:title" content="واحد ۱۵۳ متری دو خواب مستر"></head><body></body></html>`, "https://www.minaei.com/properties/example");
  assertEquals(parsed.area, 153);
  assertEquals(parsed.rooms, 2);
});

Deno.test("parses visible Minaei detail labels and Next image proxy URLs", () => {
  const images = ["one", "two", "three", "four", "five"].map((id) => `https://media.minaei.com/minaei-media/properties/sample/${id}`);
  const html = `<html><head><meta property="og:title" content="واحد 153 متری دو خواب مستر"><meta property="og:description" content="واحد فول فرنیش"></head><body>
    <div>اردبیل، سرعین، میدان دانش</div><div>قیمت فروش</div><div>۱۷٫۶ میلیارد تومان</div><div>۱۷٬۵۹۵٬۰۰۰٬۰۰۰ تومان</div>
    <div>قیمت هر متر</div><div>۱۱۵ میلیون تومان</div><div>زیربنا</div><div>۱۵۳ متر مربع</div><div>اتاق خواب</div><div>۲ خواب</div>
    <div>سرویس بهداشتی</div><div>۳ سرویس</div><div>طبقه</div><div>۲</div><div>تعداد طبقات</div><div>۷</div><div>سال ساخت</div><div>۱۴۰۵</div>
    <div>جهت ملک</div><div>شمالی</div><div>آسانسور</div><div>دارد</div><div>پارکینگ</div><div>دارد</div>
    ${images.map((url) => `<img src="/_next/image?q=75&url=${encodeURIComponent(url)}&w=3840">`).join("")}
  </body></html>`;
  const parsed = parseMinaeiListing(html, "https://www.minaei.com/properties/sample");
  assertEquals(parsed.price, 17595000000);
  assertEquals(parsed.pricePerMeter, 115000000);
  assertEquals(parsed.area, 153);
  assertEquals(parsed.rooms, 2);
  assertEquals(parsed.bathrooms, 3);
  assertEquals(parsed.parking, true);
  assertEquals(parsed.elevator, true);
  assertEquals(parsed.images.map((x) => x.sourceUrl), images.slice(0, 4));
  assertEquals(parsed.sourceId, null);
});
