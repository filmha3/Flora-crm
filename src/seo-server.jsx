import {marketIndex} from "./lib/marketIndex.js";
import React from 'react';
import {renderToString} from 'react-dom/server';
import PublicApp from './PublicApp.jsx';
import {OFFICE, SITE, ORG_LD} from './components/PublicSite.jsx';
import {GUIDES, guideBySlug} from './lib/guides.js';
import {categories, categoryByPath} from './lib/seoCategories.js';
import {publicImageUrl} from './lib/publicPropertiesApi.js';
const base='https://grbtuoaoygpbtjrmxbkp.supabase.co/rest/v1/public_properties';
const key=process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_ZsdjW98Vn889i66yyh3pEw_5QIk0qTN';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=v=>JSON.stringify(v).replace(/</g,'\\u003c');
async function rows(params){const r=await fetch(base+'?'+new URLSearchParams(params),{headers:{apikey:key},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Public data unavailable');return r.json();}
const staticPaths=['/','/properties','/about','/contact','/guide','/sarein/prices',...GUIDES.map(g=>'/guide/'+g.slug),...categories.map(c=>c.to)];
export async function sitemap(){const paths=[...staticPaths];for(let offset=0;;offset+=500){const data=await rows({select:'slug,updated_at',order:'slug.asc',limit:'500',offset:String(offset)});for(const p of data)paths.push('/properties/'+encodeURIComponent(p.slug));if(data.length<500)break;if(paths.length>49000)throw Error('Sitemap requires partitioning');}return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>`<url><loc>${esc(SITE+p)}</loc></url>`).join('')+'</urlset>';}
export async function renderPage(url, template){
 const path=url.pathname, category=categoryByPath(path), guide=path.startsWith('/guide/')?guideBySlug(decodeURIComponent(path.slice(7))):null;
 let title='خرید ملک و آپارتمان در سرعین | Flora', description='فایل‌های ملکی سرعین، راهنمای خرید و مشاوره با مجید قبادی.', canonical=path, initial={}, image=SITE+'/icon-512.png', schema=[ORG_LD,{'@context':'https://schema.org','@type':'WebSite','@id':SITE+'/#website',url:SITE+'/',name:'FloraPro',inLanguage:'fa-IR',publisher:{'@id':ORG_LD['@id']}}], status=200;
 const pageRaw=url.searchParams.get('page')||'1'; const page=Number(pageRaw);
 if(path==='/' && ['share','legal','code','error'].some(k=>url.searchParams.has(k)))return {status:200,private:true,html:template.replace(/<meta name="robots"[^>]*>/,'<meta name="robots" content="noindex, follow">')};
 if(path==='/') initial.items=await rows({select:'*',order:'updated_at.desc,id.asc',limit:'8'});
 else if(path==='/sarein/prices'){
  const sample=[]; for(let offset=0;;offset+=500){const batch=await rows({select:'slug,deal,property_type,city,address,price,area,updated_at',deal:'eq.فروش',order:'slug.asc',limit:'500',offset:String(offset)});sample.push(...batch);if(batch.length<500)break;if(offset>=49500)throw Error('Market sample exceeds limit');}
  initial.market=marketIndex(sample);title='قیمت پیشنهادی آپارتمان در سرعین | شاخص فلورا';description='میانه قیمت پیشنهادی هر متر آپارتمان در فایل‌های عمومی فلورا، تعداد نمونه و روش محاسبه.';
 }
 else if(path==='/properties'||category){
  if(!/^\d+$/.test(pageRaw)||page<1||page>10000)status=404;
  else {const params={select:'*',order:'updated_at.desc,id.asc',offset:String((page-1)*24),limit:'25'};if(category?.deal)params.deal='eq.'+category.deal;if(category?.q)params.property_type='ilike.*'+category.q+'*';const data=await rows(params);initial={items:data.slice(0,24),hasNext:data.length>24};if(page>1&&!data.length)status=404;}
  title=(category?.title||'خرید واحد و ملک در سرعین')+(page>1?' — صفحه '+page:'')+' | Flora';description=category?.text||'فهرست فایل‌های ملکی سرعین با قیمت، متراژ و عکس';if(page>1)canonical+='?page='+page;
 }else if(path.startsWith('/properties/')){
  const data=await rows({select:'*',slug:'eq.'+decodeURIComponent(path.slice(12)),limit:'1'});const p=data[0];if(!p)status=404;else{initial.property=p;canonical='/properties/'+encodeURIComponent(p.slug);title=p.title+' | ملک در سرعین — Flora';description=[p.title,p.area&&p.area+' متر',p.price&&Number(p.price).toLocaleString('fa-IR')+' تومان',p.address].filter(Boolean).join('، ');image=publicImageUrl(p.cover_path)||image;schema.push({'@context':'https://schema.org','@type':'RealEstateListing',name:p.title,description,url:SITE+canonical,image,...(p.price?{offers:{'@type':'Offer',price:Number(p.price)*10,priceCurrency:'IRR'}}:{})});}
 }else if(guide){title=guide.title+' | Flora';description=guide.description;schema.push({'@context':'https://schema.org','@type':'Article',headline:guide.title,description,author:{'@id':ORG_LD['@id']},mainEntityOfPage:SITE+path,inLanguage:'fa-IR'});}
 else if(path==='/guide'){title='راهنمای خرید ملک در سرعین | Flora';description='راهنمای خرید، قیمت، قرارداد و پیش‌فروش ملک در سرعین.';}
 else if(path==='/about'){title='مجید قبادی | مشاور املاک در سرعین';description='معرفی مجید قبادی و خدمات مشاوره خرید ملک در سرعین.';}
 else if(path==='/contact'){title='تماس با مشاور املاک سرعین | Flora';description=OFFICE.address+' — '+OFFICE.phone;}
 else status=404;
 if(status===200 && path!=='/') schema.push({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'فلورا',item:SITE+'/'},...(path.startsWith('/properties/')?[{'@type':'ListItem',position:2,name:'املاک سرعین',item:SITE+'/properties'}]:[]),{'@type':'ListItem',position:path.startsWith('/properties/')?3:2,name:title,item:SITE+canonical}]});
 let body;if(status===404){title='صفحه پیدا نشد | Flora';description='این صفحه در دسترس نیست.';body='<main dir="rtl"><h1>صفحه پیدا نشد</h1><a href="/properties">مشاهده فایل‌های ملکی</a></main>';}else body=renderToString(<PublicApp initial={initial} initialPath={path} initialSearch={url.search}/>);
 const robots=status===404?'noindex, follow':'index, follow, max-image-preview:large';
 let html=template.replace('<html lang="fa" dir="rtl">', '<html lang="fa" dir="rtl" class="public-route" data-ssr="true">').replace(/<title>.*?<\/title>/s,`<title>${esc(title)}</title>`).replace(/<meta\s+(?:name|property)="(?:description|robots|og:title|og:description|og:url|og:image|twitter:title|twitter:description)"[^>]*>/g,'').replace(/<link rel="canonical"[^>]*>/g,'').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'');
 html=html.replace('</head>',`<meta name="description" content="${esc(description)}"><meta name="robots" content="${robots}">${status===200?`<link rel="canonical" href="${esc(SITE+canonical)}">`:''}<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(SITE+canonical)}"><meta property="og:image" content="${esc(image)}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><script type="application/ld+json">${json(schema)}</script></head>`);
 
 html=html.replace('<div id="root"></div>' ,()=>`<div id="root">${body}</div><script>window.__FLORA_PUBLIC__=${json(initial)}</script>`);
 if(status===404)html=html.replace(/<script\b[^>]*type="module"[^>]*><\/script>/g,'');
 return {status,html};
}
