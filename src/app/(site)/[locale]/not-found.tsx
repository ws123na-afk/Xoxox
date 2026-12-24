import Link from 'next/link';
export default function NotFound() { return <div className="shell pb-24 pt-24"><h1 className="big">This page does not exist.</h1><p className="mt-6 text-soft">هذه الصفحة غير موجودة.</p><div className="mt-8 flex gap-3"><Link className="btn btn-pri" href="/en">Home</Link><Link className="btn btn-sec" href="/ar">الرئيسية</Link></div></div>; }
