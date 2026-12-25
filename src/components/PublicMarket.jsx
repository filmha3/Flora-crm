import React from 'react';
import { PublicHeader, PublicFooter, NavLink, pc } from './PublicSite.jsx';
const fmt = n => Number(n).toLocaleString('fa-IR');
export default function PublicMarket({initial,navigate}) {
 const m=initial?.market;
 return <div dir="rtl" style={{background:pc.bg,color:pc.ink,minHeight:'100vh',fontFamily:'Vazirmatn, sans-serif'}}>
 <PublicHeader navigate={navigate}/><main style={{maxWidth:800,margin:'auto',padding:'56px 20px',lineHeight:2.2}}>
 <h1 style={{fontSize:28,fontWeight:800}}>قیمت پیشنهادی آپارتمان در سرعین</h1>
 <p>شاخص فلورا، خلاصه‌ای از قیمت‌های پیشنهادی فایل‌های عمومی فروش آپارتمان است؛ نه آمار رسمی معاملات یا قیمت قطعی خرید.</p>
 <section style={{padding:24,margin:'24px 0',border:`1px solid ${pc.border}`,background:pc.surface}}>
 <h2 style={{fontSize:20,fontWeight:700}}>میانه قیمت پیشنهادی هر متر مربع</h2>
 {m?.median!=null?<p style={{fontSize:30,fontWeight:800}}>{fmt(m.median)} تومان</p>:<p>داده کافی برای انتشار شاخص وجود ندارد.</p>}
 {m&&<p>تعداد فایل‌های واجد شرایط: {fmt(m.count)} — تاریخ محاسبه: {m.asOf} (میلادی)</p>}
 </section><h2 style={{fontSize:20,fontWeight:700}}>روش محاسبه و محدودیت‌ها</h2>
 <p>قیمت کل به تومان بر متراژ تقسیم می‌شود و میانه نتایج گزارش می‌شود. فقط فایل‌های عمومی فروش آپارتمان با اشاره صریح به سرعین، قیمت و متراژ مثبت و به‌روزرسانی در ۹۰ روز گذشته وارد نمونه می‌شوند. حداقل پنج فایل لازم است. فایل‌ها با شناسه عمومی یکتا شمرده می‌شوند؛ احتمال ثبت چند آگهی برای یک ملک همچنان وجود دارد.</p>
 <p>این نمونه فقط فایل‌های منتشرشده فلورا را پوشش می‌دهد و نماینده تمام بازار نیست. تفاوت محله، سن بنا، امکانات و کیفیت ساخت در این شاخص تعدیل نشده است. تغییر ماهانه بدون داده تاریخی معتبر گزارش نمی‌شود.</p>
 <p><NavLink to="/sarein/apartments" navigate={navigate}>مشاهده آپارتمان‌های فروش</NavLink> · <NavLink to="/about" navigate={navigate}>معرفی مجید قبادی</NavLink> · <NavLink to="/guide" navigate={navigate}>راهنمای خرید</NavLink></p>
 </main><PublicFooter navigate={navigate}/></div>;
}
