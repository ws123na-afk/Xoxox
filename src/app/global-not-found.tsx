import '@fontsource-variable/geist/index.css';
import '@fontsource-variable/sora/index.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import './globals.css';
import './(site)/[locale]/industrial.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Wordmark } from '@/components/Mark';

export const metadata: Metadata = { title: 'Page not found | OMNEX', robots: { index: false } };
const go = 'inline-flex min-h-11 items-center underline underline-offset-4';
/** Any address that does not exist. It is outside both languages, so it speaks both. */
export default function NotFound() {
  return <html lang="en" className="public-site"><body className="night grid min-h-svh grid-rows-[auto_1fr]">
    <header className="shell w-full py-6"><Link href="/en" aria-label="OMNEX Gulf Solutions"><Wordmark /></Link></header>
    <main className="shell grid w-full content-center gap-x-16 gap-y-14 pb-24 md:grid-cols-2">
      <div><h1 className="big">This page does not exist</h1><p className="mt-4 max-w-[40ch] text-lg text-soft">The address may have changed. Start from the home page, or send us the part number.</p><p className="mt-7 flex flex-wrap items-center gap-6"><Link className="btn btn-pri" href="/en">Home page</Link><Link className={go} href="/en/parts">Spare parts</Link><Link className={go} href="/en/quote">Get a quote</Link></p></div>
      <div lang="ar" dir="rtl" style={{ fontFamily: 'var(--font-arabic)' }}><h2 className="big" style={{ fontFamily: 'inherit', letterSpacing: 0, lineHeight: 1.32 }}>هذه الصفحة غير موجودة</h2><p className="mt-4 max-w-[40ch] text-lg text-soft">ربما تغيّر العنوان. ابدأ من الصفحة الرئيسية أو أرسل لنا رقم القطعة.</p><p className="mt-7 flex flex-wrap items-center gap-6"><Link className="btn btn-pri" href="/ar">الصفحة الرئيسية</Link><Link className={go} href="/ar/parts">قطع الغيار</Link><Link className={go} href="/ar/quote">اطلب عرض سعر</Link></p></div>
    </main></body></html>;
}
