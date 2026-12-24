'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, MagnifyingGlass, ShieldCheck, Scales, Truck, FileText } from '@phosphor-icons/react/dist/ssr';
import { T, type Locale } from '@/lib/i18n';

const features = [
  [ShieldCheck,T('Fitment check','التحقق من التوافق'),T('VIN or serial number','رقم الهيكل أو الرقم التسلسلي')],
  [Scales,T('Compare grades','مقارنة الدرجات'),T('Genuine, OEM & aftermarket','أصلية وOEM وبديلة')],
  [FileText,T('Written quotation','عرض سعر مكتوب'),T('Price, lead time & warranty','السعر ومدة التوريد والضمان')],
  [Truck,T('Delivered cost','التكلفة عند التسليم'),T('Freight & duty included','تشمل الشحن والجمارك')]
] as const;
const slides = [
  {image:'turbo',title:T('Heavy-duty parts.','قطع غيار ثقيلة.'),end:T('The right fit.','نتحقق من التوافق.'),
   copy:T('We source truck and machinery parts across the Gulf. Send a part number or VIN and we’ll check the fit before we quote.','نورّد قطع الشاحنات والمعدات في الخليج. أرسل رقم القطعة أو الهيكل لنتحقق من التوافق قبل التسعير.'),
   action:T('Find a part','ابحث عن قطعة'),path:'parts'},
  {image:'gear',title:T('Industrial parts.','قطع صناعية.'),end:T('Matched by serial.','حسب رقم المعدة.'),
   copy:T('From earthmovers to concrete pumps, we check components against your machine’s data plate.','من معدات الحفر إلى مضخات الخرسانة، نطابق القطع مع بيانات لوحة المعدة.'),
   action:T('Industrial services','الخدمات الصناعية'),path:'divisions/industrial'},
  {image:'gps',title:T('Fleet tracking.','تتبّع الأسطول.'),end:T('Live tyre data.','بيانات الإطارات.'),
   copy:T('Track vehicles, monitor tyre pressure and follow fuel levels with GPS and connected sensors.','تتبّع المركبات وراقب ضغط الإطارات ومستويات الوقود باستخدام نظام تحديد المواقع والحساسات المتصلة.'),
   action:T('Explore OMNEX Connect','اكتشف أومنيكس للاتصال'),path:'divisions/connect'}
];
export function Showcase({locale:l}:{locale:Locale}) {
  const [index,select]=useState(0);
  const slide=slides[index];
  const placeholder=T('Enter part number or VIN','أدخل رقم القطعة أو الهيكل')[l];
  return <>
    <section className="showcase">
      <div className="machine" key={slide.image} style={{backgroundImage:'url(/'+slide.image+'.webp)'}}/>
      <div className="shell relative">
        <div className="pitch" aria-live="polite">
          <div className="kicker">{T('OMNEX Gulf Solutions','أومنيكس لحلول الخليج')[l]}</div>
          <h1>{slide.title[l]}<br/><span>{slide.end[l]}</span></h1>
          <p>{slide.copy[l]}</p>
          {index===0 ? <form action={`/${l}/quote`} className="lookup">
            <MagnifyingGlass size={23} aria-hidden/>
            <input name="kind" type="hidden" value="parts"/>
            <input name="number" dir="auto" maxLength={60} aria-label={placeholder} placeholder={placeholder}/>
            <button>{slide.action[l]} <ArrowRight size={19} className="rtl:rotate-180"/></button>
          </form> : <Link className="route" href={`/${l}/${slide.path}`}>{slide.action[l]} <ArrowRight size={20} className="rtl:rotate-180"/></Link>}
        </div>
        <div className="controls">
          <div className="flex items-center gap-4" dir="ltr">0{index+1}<div className="meter">{slides.map((s,i)=><button key={s.image} aria-label={s.title[l]} aria-pressed={i===index} onClick={()=>select(i)}/>)}</div><span>03</span></div>
          <div className="flex gap-3">
            <button aria-label={T('Previous slide','السابق')[l]} onClick={()=>select((index+2)%3)}><ArrowLeft size={22} className="rtl:rotate-180"/></button>
            <button aria-label={T('Next slide','التالي')[l]} onClick={()=>select((index+1)%3)}><ArrowRight size={22} className="rtl:rotate-180"/></button>
          </div>
        </div>
      </div>
    </section>
    <ul className="shell assurances">{features.map(([Icon,name,detail])=><li key={name.en}><Icon size={36} aria-hidden/><div><strong>{name[l]}</strong><p>{detail[l]}</p></div></li>)}</ul>
  </>;
}
