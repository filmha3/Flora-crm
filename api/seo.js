import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function handler(req,res){
 try {
  const {renderPage,sitemap}=await import('../server-dist/seo-server.js');
  const url=new URL(req.url,'https://www.florapro.ir');
  // Vercel rewrites preserve the original URL; explicit route parameter is a fallback.
  if(url.searchParams.has('__route')){url.pathname=url.searchParams.get('__route');url.searchParams.delete('__route');}
  if (url.pathname.length>1 && url.pathname.endsWith('/')) {res.setHeader('Location',url.pathname.replace(/\/+$/,'')+url.search);return res.status(308).end();}
  try { decodeURIComponent(url.pathname); } catch {res.setHeader('X-Robots-Tag','noindex');return res.status(400).send('Invalid URL');}
  if(url.pathname==='/sitemap.xml'){const xml=await sitemap();res.setHeader('Content-Type','application/xml; charset=utf-8');res.setHeader('Cache-Control','public, s-maxage=300');return res.status(200).send(xml);}
  const template=await readFile(join(process.cwd(),'dist/index.html'),'utf8');
  const result=await renderPage(url,template);
  res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control',result.private||result.status!==200?'private, no-store':'public, max-age=0, must-revalidate');if(result.private)res.setHeader('X-Robots-Tag','noindex');return res.status(result.status).send(result.html);
 }catch(e){console.error('SEO render failed',e.message);res.setHeader('Retry-After','60');res.setHeader('Cache-Control','no-store');return res.status(503).send('سرویس موقتاً در دسترس نیست.');}
}
