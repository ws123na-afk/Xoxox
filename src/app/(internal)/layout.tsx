import '@fontsource-variable/geist/index.css';
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow-semi-condensed/600.css';
import '../globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'OMNEX dashboard', robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" dir="ltr" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('omnex-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}` }} /></head><body className="!text-[16px]">{children}</body></html>;
}
