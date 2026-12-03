const ALLOWED_IMAGE_HOST = "media.minaei.com";
const MAX_BYTES = 4 * 1024 * 1024;
const MIN_BYTES = 512;
function sniff(buf: Uint8Array): string | null {
  if (buf.length < 12) return null;
  if (buf[0]===0xff && buf[1]===0xd8 && buf[2]===0xff) return "image/jpeg";
  if (buf[0]===0x89 && buf[1]===0x50 && buf[2]===0x4e && buf[3]===0x47) return "image/png";
  if (buf[0]===0x52 && buf[1]===0x49 && buf[2]===0x46 && buf[8]===0x57 && buf[9]===0x45 && buf[10]===0x42 && buf[11]===0x50) return "image/webp";
  return null;
}
export async function downloadMinaeiImages(images: { sourceUrl: string; position: number }[], referer: string) {
  const out = [];
  let total = 0;
  for (const item of images.slice(0,4)) {
    let base64: string | null = null, contentType: string | null = null;
    try {
      const u = new URL(item.sourceUrl);
      if (u.protocol !== "https:" || u.hostname !== ALLOWED_IMAGE_HOST || (u.port && u.port !== "443") || u.username || u.password || !u.pathname.startsWith("/minaei-media/properties/")) throw new Error("host blocked");
      // Minaei's public gallery serves the original through its own Next.js
      // image optimizer. Use that first-party proxy (confirmed by the gallery
      // links) rather than depending on direct hotlink access to the media host.
      const proxy = new URL("https://www.minaei.com/_next/image");
      proxy.searchParams.set("url", u.toString()); proxy.searchParams.set("w", "3840"); proxy.searchParams.set("q", "75");
      const controller = new AbortController(); const timer = setTimeout(()=>controller.abort(),7000);
      let res: Response;
      try { res = await fetch(proxy.toString(), { redirect: "error", signal: controller.signal, headers: { "User-Agent":"Mozilla/5.0", "Accept":"image/webp,image/jpeg,image/png,image/*", "Referer":referer } }); }
      finally { clearTimeout(timer); }
      const len = Number(res.headers.get("content-length") || 0);
      if (!res.ok || len > MAX_BYTES || total >= 14*1024*1024) throw new Error("image unavailable");
      const buf = new Uint8Array(await res.arrayBuffer());
      const type = sniff(buf);
      if (!type || buf.length < MIN_BYTES || buf.length > MAX_BYTES) throw new Error("invalid image");
      let binary = ""; for (let i=0;i<buf.length;i+=8192) binary += String.fromCharCode(...buf.subarray(i,i+8192));
      base64 = btoa(binary); contentType = type; total += buf.length;
    } catch { /* keep failed slot explicit */ }
    out.push({ ...item, base64, contentType });
  }
  return out;
}
