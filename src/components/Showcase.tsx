'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MagnifyingGlass, ShieldCheck, Scales, Truck, FileText } from '@phosphor-icons/react/dist/ssr';
import { FigureArt } from './Figures';
import { T, type Locale } from '@/lib/i18n';

const features = [
  [ShieldCheck,T('Fitment check','التحقق من التوافق'),T('VIN or serial number','رقم الهيكل أو الرقم التسلسلي')],
  [Scales,T('Compare grades','مقارنة الدرجات'),T('Genuine, OEM & aftermarket','أصلية وOEM وبديلة')],
  [FileText,T('Written quotation','عرض سعر مكتوب'),T('Price, lead time & warranty','السعر ومدة التوريد والضمان')],
  [Truck,T('Delivered cost','التكلفة عند التسليم'),T('Freight & duty shown','مع بيان الشحن والجمارك')]
] as const;
const slides = [
  {image:'turbo',figure:null,tab:T('Vehicle parts','قطع المركبات'),title:T('New vehicle parts.','قطع مركبات جديدة.'),end:T('Checked for fit.','نتحقق من التوافق.'),
   copy:T('Send a part number or VIN. We check that it fits, then quote genuine, OEM and aftermarket options side by side.','أرسل رقم القطعة أو الهيكل. نتحقق من التوافق ثم نسعّر الخيارات الأصلية وOEM والبديلة جنباً إلى جنب.'),
   action:T('Find a part','ابحث عن قطعة'),path:'parts'},
  {image:'gear',figure:null,tab:T('Heavy equipment parts','قطع المعدات الثقيلة'),title:T('Heavy equipment.','معدات ثقيلة.'),end:T('Matched by serial.','حسب الرقم التسلسلي.'),
   copy:T('From earthmovers to concrete pumps, we check components against your machine’s data plate.','من معدات الحفر إلى مضخات الخرسانة، نطابق القطع مع بيانات لوحة المعدة.'),
   action:T('See equipment parts','اطّلع على قطع المعدات'),path:'services/heavy-machinery-spare-parts'},
  {image:'gps',figure:null,tab:T('Electronic devices','الأجهزة الإلكترونية'),title:T('Electronic devices.','أجهزة إلكترونية.'),end:T('Quoted in quantity.','تسعير حسب الكمية.'),
   copy:T('Specialist devices for workshops, sites and resellers. Send the model number and the quantity.','أجهزة متخصصة للورش والمواقع والموزّعين. أرسل رقم الموديل والكمية.'),
   action:T('See electronic devices','اطّلع على الأجهزة'),path:'services/electronic-devices'},
  {image:null,figure:'ai',tab:T('Technology and design','التقنية والتصميم'),title:T('Software, AI, design.','برمجيات وتصميم.'),end:T('Agreed in writing.','باتفاق مكتوب.'),
   copy:T('IT consultancy, AI, portals, published software and design, with scope and milestones fixed before work begins.','استشارات تقنية وذكاء اصطناعي وبوابات وبرمجيات وتصميم، بنطاق ومراحل محددة قبل بدء العمل.'),
   action:T('See our services','اطّلع على خدماتنا'),path:'divisions#services'}
] as const;
export function Showcase({locale:l}:{locale:Locale}) {
  const [index,select]=useState(0);
  const slide=slides[index];
  const placeholder=T('Part number or VIN','رقم القطعة أو الهيكل')[l];
  return <>
    <section className="showcase">
      {slide.image ? <div className="machine" key={slide.image} style={{backgroundImage:'url(/'+slide.image+'.webp)'}}/> : <div className="machine-art redraw"><FigureArt id={slide.figure} className="w-full max-h-full"/></div>}
      <div className="shell relative">
        <div className="pitch" aria-live="polite">
          <h1>{slide.title[l]}<br/><span>{slide.end[l]}</span></h1>
          <p>{slide.copy[l]}</p>
          {index===0 ? <form action={`/${l}/quote`} className="lookup">
            <MagnifyingGlass size={23} aria-hidden/>
            <input name="kind" type="hidden" value="parts"/>
            <input name="number" dir="auto" maxLength={60} aria-label={placeholder} placeholder={placeholder}/>
            <button>{slide.action[l]} <ArrowRight size={19} className="rtl:rotate-180"/></button>
          </form> : <Link className="route" href={`/${l}/${slide.path}`}>{slide.action[l]} <ArrowRight size={20} className="rtl:rotate-180"/></Link>}
        </div>
        <div className="tabs" role="group" aria-label={T('What we supply','ما نقدمه')[l]}>{slides.map((s,i)=><button key={s.path} type="button" aria-pressed={i===index} onClick={()=>select(i)}>{s.tab[l]}</button>)}</div>
      </div>
    </section>
    <ul className="shell assurances">{features.map(([Icon,name,detail])=><li key={name.en}><Icon size={36} aria-hidden/><div><strong>{name[l]}</strong><p>{detail[l]}</p></div></li>)}</ul>
  </>;
}
