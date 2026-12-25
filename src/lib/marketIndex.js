// Only explicitly public asking-price data. No CRM records or personal fields.
export function marketIndex(rows, now = new Date()) {
 const cutoff = now.getTime() - 90 * 86400000;
 const seen = new Set(), values = [];
 for (const r of rows) {
  if (!r.slug || seen.has(r.slug) || r.deal !== 'فروش' || !String(r.property_type || '').includes('آپارتمان')) continue;
  // City is optional in legacy exports: require an explicit Sarein reference.
  if (!/سرعین/.test(`${r.city || ''} ${r.address || ''}`)) continue;
  const price = Number(r.price), area = Number(r.area), date = Date.parse(r.updated_at);
  if (!Number.isFinite(price) || !Number.isFinite(area) || price <= 0 || area <= 0 || !Number.isFinite(date) || date < cutoff || date > now.getTime()) continue;
  seen.add(r.slug); values.push(price / area);
 }
 values.sort((a,b)=>a-b);
 const n=values.length;
 return { count:n, median:n>=5?Math.round((values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2):null, asOf:now.toISOString().slice(0,10) };
}
