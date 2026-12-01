// Fails CI when the build exceeds the size budget. Run after `npm run build`.
// Budgets (gzip): entry JS, any single JS chunk, total JS, any single image.
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join, extname } from "node:path";
import { gzipSync } from "node:zlib";

const KB = 1024;
const B = { entryJs: 120 * KB, chunkJs: 250 * KB, totalJs: 900 * KB, image: 200 * KB };
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk("dist");
let fail = false, totalJs = 0;
const rows = [];
const check = (name, size, max) => { const bad = size > max; if (bad) fail = true; rows.push(`${bad ? "FAIL" : "ok  "} ${name} ${(size / KB).toFixed(1)}KB / ${(max / KB)}KB`); };
for (const f of files) {
  const ext = extname(f);
  if (ext === ".js") {
    const g = gzipSync(readFileSync(f)).length; totalJs += g;
    check(f, g, /index-/.test(f) ? B.entryJs : B.chunkJs);
  } else if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext) && !/icon|favicon/.test(f)) check(f, statSync(f).size, B.image);
}
check("TOTAL JS (gzip)", totalJs, B.totalJs);
console.log(rows.join("\n"));
process.exit(fail ? 1 : 0);
