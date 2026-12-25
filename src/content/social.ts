import { T } from '@/lib/i18n';
const known = {
  linkedin: { t: T('LinkedIn', 'لينكدإن'), hosts: ['linkedin.com'] },
  instagram: { t: T('Instagram', 'إنستغرام'), hosts: ['instagram.com'] },
  facebook: { t: T('Facebook', 'فيسبوك'), hosts: ['facebook.com'] },
  x: { t: T('X', 'إكس'), hosts: ['x.com', 'twitter.com'] },
  tiktok: { t: T('TikTok', 'تيك توك'), hosts: ['tiktok.com'] },
  youtube: { t: T('YouTube', 'يوتيوب'), hosts: ['youtube.com'] },
  snapchat: { t: T('Snapchat', 'سناب شات'), hosts: ['snapchat.com'] },
};
export type Social = keyof typeof known;
/** Turns the comma separated list in NEXT_PUBLIC_SOCIAL_LINKS into links. Anything that is not a secure profile address on a known network is dropped, never shown. */
export function socialLinks(raw: string) {
  return raw.split(',').flatMap((s) => {
    try {
      const u = new URL(s.trim()); const host = u.hostname.replace(/^www\./, '').replace(/^[a-z]{2}\.(?=linkedin\.com$)/, '');
      const id = (Object.keys(known) as Social[]).find((k) => known[k].hosts.includes(host));
      return id && u.protocol === 'https:' && !u.port && !u.username && u.pathname.length > 1 ? [{ id, t: known[id].t, url: u.href }] : [];
    } catch { return []; }
  }).filter((l, i, all) => all.findIndex((o) => o.id === l.id) === i);
}
export const social = socialLinks(process.env.NEXT_PUBLIC_SOCIAL_LINKS ?? '');
