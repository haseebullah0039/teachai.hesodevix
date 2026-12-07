'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { randomUUID } from 'crypto';
import { exec } from '@/lib/db';
import { destroySession } from '@/lib/auth';
import { assertAdmin } from '@/lib/admin-auth';
import { audit } from '@/lib/audit';
import { zonedToUtc } from '@/lib/tz';
import { sniffImage } from '@/lib/validation';
import { saveAsset } from '@/lib/storage';

const str = (f: FormData, k: string) => { const v = String(f.get(k) ?? '').trim(); return v === '' ? null : v; };
const httpUrl = (v: string | null, label: string) => { if (!v) return null; try { const u = new URL(v); if (!/^https?:$/.test(u.protocol)) throw 0; return u.toString(); } catch { throw new Error(`${label} must be a valid http(s) URL`); } };

export async function signOut(): Promise<void> { await destroySession(); redirect('/auth/login'); }
export async function adminSignOut(): Promise<void> { await destroySession(); redirect('/admin/login'); }

async function uploadLogo(file: File): Promise<string> {
  if (file.size > 1024 * 1024) throw new Error('Logo must be 1 MB or smaller');
  const buf = new Uint8Array(await file.arrayBuffer()); const mime = sniffImage(buf);
  if (!mime) throw new Error('Logo must be JPG, PNG or WebP');
  const name = `${randomUUID()}.${mime.split('/')[1].replace('jpeg', 'jpg')}`; await saveAsset(name, buf); return `/api/assets/${name}`;
}
export type ContentResult = { ok: boolean; error?: string; message?: string };
export async function saveContent(_: ContentResult | null, f: FormData): Promise<ContentResult> {
  try {
    const a = await assertAdmin();
    const tz = str(f, 'seminar_timezone') ?? 'Asia/Karachi';
    try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { throw new Error('Invalid timezone (use e.g. Asia/Karachi)'); }
    const local = str(f, 'seminar_local'); const j = (k: string) => JSON.parse(String(f.get(k) || '[]'));
    const orgs: any = {};
    for (const o of ['teachai', 'hisodevix']) {
      let logo = str(f, `${o}_logo_url`) ?? ''; const file = f.get(`${o}_logo`); if (file instanceof File && file.size > 0) logo = await uploadLogo(file);
      orgs[o] = { website: httpUrl(str(f, `${o}_website`), `${o} website`) ?? '', description: str(f, `${o}_description`) ?? '', logo_url: logo };
    }
    const social = (j('social') as { label: string; url: string }[]).filter((s) => s.label && s.url).map((s) => ({ label: s.label, url: httpUrl(s.url, 'Social URL')! }));
    await exec(`UPDATE seminar_settings SET title=?, hero_heading=?, hero_subtitle=?, seminar_start=?, seminar_timezone=?, venue=?, online_details=?, registration_open=?, registration_note=?, fee_info=?, about=?, topics=?, faqs=?, organizers=?, contact=?, campaign_code=?, updated_at=? WHERE id=1`,
      [str(f, 'title') ?? '', str(f, 'hero_heading') ?? '', str(f, 'hero_subtitle') ?? '', local ? new Date(zonedToUtc(local, tz)) : null, tz, str(f, 'venue'), str(f, 'online_details'), f.get('registration_open') === 'on' ? 1 : 0, str(f, 'registration_note'), str(f, 'fee_info'),
       str(f, 'about') ?? '', JSON.stringify(j('topics').filter((t: any) => t.title)), JSON.stringify(j('faqs').filter((x: any) => x.q && x.a)), JSON.stringify(orgs),
       JSON.stringify({ whatsapp: str(f, 'whatsapp') ?? '', email_teachai: str(f, 'email_teachai') ?? '', email_hisodevix: str(f, 'email_hisodevix') ?? '', social }), str(f, 'campaign_code') ?? 'seminar', new Date()]);
    await audit(a, 'content.update', 'seminar_settings', '1'); revalidatePath('/admin/content'); revalidatePath('/');
    return { ok: true, message: 'Saved ✓' };
  } catch (e: any) { return { ok: false, error: e.message ?? 'Failed' }; }
}
