'use client';
import { useActionState, useState } from 'react';
import { saveContent } from '@/app/admin/actions';

type Topic = { title: string; description: string }; type Faq = { q: string; a: string }; type Soc = { label: string; url: string };
function List<T extends Record<string, string>>({ name, label, items, setItems, fields, blank }: { name: string; label: string; items: T[]; setItems: (v: T[]) => void; fields: [keyof T & string, string, boolean?][]; blank: T }) {
  return (<fieldset className="space-y-3"><legend className="mb-2 font-semibold">{label}</legend><input type="hidden" name={name} value={JSON.stringify(items)} />
    {items.map((it, i) => (<div key={i} className="grid gap-2 rounded-xl bg-white/5 p-3 md:grid-cols-[1fr_2fr_auto]">
      {fields.map(([k, ph, area]) => area ? <textarea key={k} rows={2} className="input" placeholder={ph} value={it[k]} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, [k]: e.target.value } : x))} /> : <input key={k} className="input" placeholder={ph} value={it[k]} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, [k]: e.target.value } : x))} />)}
      <button type="button" className="btn-ghost text-red-300" onClick={() => setItems(items.filter((_, j) => j !== i))}>Remove</button></div>))}
    <button type="button" className="btn-ghost" onClick={() => setItems([...items, blank])}>+ Add</button></fieldset>);
}
export default function ContentForm({ s, localDate }: { s: any; localDate: string }) {
  const [topics, setTopics] = useState<Topic[]>(s.topics); const [faqs, setFaqs] = useState<Faq[]>(s.faqs); const [social, setSocial] = useState<Soc[]>(s.contact.social ?? []);
  const [res, act, busy] = useActionState(saveContent, null); const msg = res ? (res.ok ? res.message : 'Error: ' + res.error) : '';
  const T = (n: string, l: string, v?: string, type = 'text') => <div><label className="label" htmlFor={n}>{l}</label><input id={n} name={n} type={type} defaultValue={v ?? ''} className="input" /></div>;
  const o = s.organizers; const c = s.contact;
  return (<form className="space-y-8" action={act}>
    <section className="card grid gap-4 md:grid-cols-2"><h2 className="text-lg font-semibold md:col-span-2">Seminar</h2>
      {T('title', 'Seminar title', s.title)}{T('campaign_code', 'Referral campaign ID', s.campaign_code)}{T('hero_heading', 'Hero heading', s.hero_heading)}{T('hero_subtitle', 'Hero subtitle', s.hero_subtitle)}
      {T('seminar_local', 'Date & time (in the timezone below; leave empty = TBA)', localDate, 'datetime-local')}{T('seminar_timezone', 'Timezone (IANA)', s.seminar_timezone)}
      {T('venue', 'Venue', s.venue)}{T('online_details', 'Online meeting details / link', s.online_details)}{T('fee_info', 'Fee information (leave empty if unconfirmed)', s.fee_info)}{T('registration_note', 'Message shown when registration closed', s.registration_note)}
      <label className="flex items-center gap-2"><input type="checkbox" name="registration_open" defaultChecked={s.registration_open} /> Registration open</label>
      <div className="md:col-span-2"><label className="label" htmlFor="about">About the seminar</label><textarea id="about" name="about" rows={5} defaultValue={s.about} className="input" /></div></section>
    <section className="card"><List name="topics" label="Seminar topics (What You Will Learn)" items={topics} setItems={setTopics} fields={[['title', 'Title'], ['description', 'Description', true]]} blank={{ title: '', description: '' }} /></section>
    <section className="card grid gap-4 md:grid-cols-2"><h2 className="text-lg font-semibold md:col-span-2">Organizers</h2>
      {(['teachai', 'hisodevix'] as const).map((k) => (<div key={k} className="space-y-3"><h3 className="font-medium">{k === 'teachai' ? 'TeachAI' : 'HisoDevixStudio'}</h3>{T(`${k}_website`, 'Website', o[k]?.website)}
        <div><label className="label">Description</label><textarea name={`${k}_description`} rows={4} defaultValue={o[k]?.description} className="input" /></div>
        <input type="hidden" name={`${k}_logo_url`} value={o[k]?.logo_url ?? ''} /><div><label className="label">Logo {o[k]?.logo_url ? '(set — upload to replace)' : '(not set)'}</label><input type="file" name={`${k}_logo`} accept="image/jpeg,image/png,image/webp" className="input" /></div></div>))}</section>
    <section className="card"><List name="faqs" label="FAQs" items={faqs} setItems={setFaqs} fields={[['q', 'Question'], ['a', 'Answer', true]]} blank={{ q: '', a: '' }} /></section>
    <section className="card grid gap-4 md:grid-cols-3"><h2 className="text-lg font-semibold md:col-span-3">Contact</h2>{T('whatsapp', 'Official WhatsApp (with country code)', c.whatsapp)}{T('email_teachai', 'TeachAI email', c.email_teachai)}{T('email_hisodevix', 'HisoDevixStudio email', c.email_hisodevix)}
      <div className="md:col-span-3"><List name="social" label="Social links" items={social} setItems={setSocial} fields={[['label', 'Label'], ['url', 'https://…']]} blank={{ label: '', url: '' }} /></div></section>
    <div className="sticky bottom-4 flex items-center gap-4"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save all changes'}</button><span role="status" className="text-sm">{msg}</span></div></form>);
}
