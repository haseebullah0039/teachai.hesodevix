import Link from 'next/link';
import { getSettings } from '@/lib/settings';
import { Logo, Collab } from '@/components/Brand';
import Countdown from '@/components/Countdown';
import HeroVisual from '@/components/HeroVisual';
import ProfileMenu from '@/components/ProfileMenu';
import MobileTabBar from '@/components/MobileTabBar';
import { DEFAULT_WHATSAPP, waDigits } from '@/lib/contact';
import ChatWidget from '@/components/ChatWidget';
import { getCampaign } from '@/lib/portal';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const ICONS = ['🧠', '🛠️', '⚡', '💡', '🌐', '🔗', '🚀', '💼', '📈', '🎓'];

export default async function Home() {
  const s = await getSettings();
  let campaign = null as Awaited<ReturnType<typeof getCampaign>> | null; const sessionUser = await getSessionUser(); const signedIn = !!sessionUser;
  try { campaign = await getCampaign(); } catch {}
  const heading = s.hero_heading; const hi = heading.search(/AI\s*&/); 
  const start = s.seminar_start ? new Date(s.seminar_start) : null;
  const upcoming = !!start && start.getTime() > Date.now();
  const fmt = (o: Intl.DateTimeFormatOptions) => start!.toLocaleString('en-GB', { timeZone: s.seminar_timezone, ...o });
  const t = s.organizers.teachai ?? {}, h = s.organizers.hisodevix ?? {};
  const c = s.contact;
  const wa = waDigits(c.whatsapp);
  const contactEmail = c.email_hisodevix || 'contact@hesodevixstudio.com';
  const ld = { '@context': 'https://schema.org', '@type': 'Event', name: s.title, ...(start ? { startDate: start.toISOString() } : {}),
    eventAttendanceMode: 'https://schema.org/MixedEventAttendanceMode', organizer: [{ '@type': 'Organization', name: 'TeachAI', url: 'https://teachai.pk' }, { '@type': 'Organization', name: 'HesoDevixStudio', url: 'https://hesodevixstudio.com' }] };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {s.__offline && <div className="bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-black" role="alert">DEV PREVIEW — the database is not reachable, so built-in content is shown. Start MySQL in XAMPP and check DB_* in .env.local (see README).</div>}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-brand-ink/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3" aria-label="Main">
          <Collab teach={t.logo_url} hiso={h.logo_url} />
          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-4 whitespace-nowrap text-sm xl:gap-6 lg:flex">
              {[['#about', 'Seminar'], ['#instructor', 'Instructor'], ['#heso', 'About'], ['#hosting', 'Hosting'], ['#refund', 'Refund'], ['#faq', 'FAQ'], ['#contact', 'Contact']].map(([h2, l]) => <a key={h2} href={h2} className="whitespace-nowrap text-white/70 hover:text-white">{l}</a>)}
            </div>
            <Link href={signedIn ? '/dashboard' : '/auth/signup'} className="btn-primary hidden whitespace-nowrap !py-2 sm:inline-flex">{signedIn ? 'My Dashboard' : 'Create Account'}</Link>
            <ProfileMenu email={sessionUser?.email ?? null} />
          </div>
        </nav>
      </header>

      <main>
        <section className="relative overflow-x-clip">
          <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '48px 48px', maskImage: 'radial-gradient(ellipse at 50% 30%,#000,transparent 70%)' }} />
          <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-teach/30 blur-3xl" />
          <div className="pointer-events-none absolute -right-32 top-40 h-96 w-96 rounded-full bg-brand-hiso/25 blur-3xl" />
          <div className="section relative grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">
            <div className="min-w-0 animate-fadeUp">
              <div className="mb-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 w-fit"><Collab teach={t.logo_url} hiso={h.logo_url} /></div>
              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight md:text-6xl">{hi > 0 ? heading.slice(0, hi) : heading}{hi > 0 && <span className="grad-text">{heading.slice(hi)}</span>}</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">{s.hero_subtitle}</p>
              <div className="mt-8 flex flex-wrap gap-4"><a href="#about" className="btn-primary">Explore Seminar</a><Link href={signedIn ? '/dashboard' : '/auth/login'} className="btn-ghost">{signedIn ? 'Open My Dashboard' : 'Student Login / Sign Up'}</Link></div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/60"><li>◆ Artificial Intelligence</li><li>◆ Web Hosting & Domains</li><li>◆ Digital Infrastructure</li></ul>
            </div>
            <div className="min-w-0 animate-fadeUp"><HeroVisual /></div>
          </div>
          <div className="relative border-y border-white/10 bg-white/[0.03] backdrop-blur"><div className="mx-auto grid max-w-6xl gap-6 px-5 py-6 md:grid-cols-[1fr_1fr_1fr_auto] md:items-center">
            {[['📅', 'Date', start ? fmt({ dateStyle: 'full' }) : 'To be announced'], ['⏰', 'Time', start ? fmt({ hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase() + ` (Pakistan time)` : 'To be announced'], ['📍', 'Venue / Online', [s.venue, s.online_details].filter(Boolean).join(' · ') || 'To be announced']].map(([i, k, v]) => (
              <div key={k} className="flex items-start gap-3"><span className="text-2xl" aria-hidden>{i}</span><div><div className="text-xs uppercase tracking-wider text-white/50">{k}</div><div className="font-semibold">{v}</div></div></div>))}
            <div>{upcoming ? <Countdown target={start!.toISOString()} /> : <span className={`text-sm ${s.registration_open ? 'text-emerald-300' : 'text-red-400'}`}>● Account creation {s.registration_open ? 'is open' : 'is closed'}</span>}</div></div></div>
        </section>

        <section className="section !pb-0">
          <h2 className="text-center text-3xl font-bold">How It <span className="grad-text">Works</span></h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-4">{[['Create your account', 'Sign up with your institute and the email you will use to buy hosting, then verify your email.'], ['Get your offer', 'Open your dashboard for the referral link and coupon code.'], ['Buy the Starter Plan', 'Open the referral link in an Incognito window, apply the coupon and pay with an international card.'], ['Submit & track', 'Upload your invoice and order screenshot, then follow your refund status.']].map(([t2, d], i) => (
            <li key={t2} className="card relative"><span className="grad-bg flex h-10 w-10 items-center justify-center rounded-full font-bold">{i + 1}</span><h3 className="mt-4 font-semibold">{t2}</h3><p className="mt-1 text-sm text-white/60">{d}</p></li>))}</ol>
        </section>

        <section id="about" className="section">
          <h2 className="text-3xl font-bold">About the <span className="grad-text">Seminar</span></h2>
          <p className="mt-4 max-w-3xl whitespace-pre-line text-white/70">{s.about}</p>
          {s.fee_info && <p className="mt-3 max-w-3xl text-white/80"><strong>Fee:</strong> {s.fee_info}</p>}
          <h3 className="mt-12 text-2xl font-bold">What You Will Learn</h3>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {s.topics.map((tp, i) => (<div key={i} className="card transition hover:-translate-y-1 hover:border-brand-hiso/50"><div className="text-3xl" aria-hidden>{ICONS[i % ICONS.length]}</div><h4 className="mt-3 font-semibold">{tp.title}</h4><p className="mt-1 text-sm text-white/60">{tp.description}</p></div>))}
          </div>
        </section>

        <section id="organizers" className="section">
          <h2 className="text-center text-3xl font-bold">Your <span className="grad-text">Organizers</span></h2>
          <p className="mt-2 text-center text-white/60">Powered by TeachAI × HesoDevixStudio</p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {([['TeachAI', t, 'Visit TeachAI', 'https://teachai.pk'], ['HesoDevixStudio', h, 'Visit HesoDevixStudio', 'https://hesodevixstudio.com']] as const).map(([n, o, b, u]) => (
              <div key={n} className="card"><Logo name={n} url={o.logo_url} className="h-12" /><p className="mt-4 text-white/70">{o.description}</p>
                <a href={o.website || u} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-6">{b} ↗</a></div>))}
          </div>
        </section>

        <section id="register" className="section">
          <div className="mx-auto max-w-3xl text-center"><h2 className="text-3xl font-bold">Create Your <span className="grad-text">Student Account</span></h2>
            <p className="mt-2 text-white/60">An account is all you need to join. It unlocks your dashboard, the hosting offer, refund tracking and live support.</p></div>
          <div className="mx-auto mt-8 grid max-w-4xl gap-4 md:grid-cols-2">
            <div className="card"><h3 className="font-semibold">What you need to sign up</h3><ul className="mt-3 space-y-2 text-sm text-white/70">{['Your full name and WhatsApp number', 'Your login email address (we verify it)', 'The email you will use to buy hosting on Hosting.com', 'Your institute', 'A password'].map((x) => <li key={x} className="flex gap-2"><span className="text-emerald-300" aria-hidden>✓</span>{x}</li>)}</ul></div>
            <div className="card flex flex-col justify-between"><div><h3 className="font-semibold">Why the hosting email matters</h3><p className="mt-3 text-sm text-white/70">We match your Hosting.com purchase to your student account using the email you enter here. Buy with a different email and we cannot link your order to you.</p></div>
              <div className="mt-6 flex flex-wrap gap-3">{signedIn ? <Link href="/dashboard" className="btn-primary">Open dashboard</Link> : <><Link href="/auth/signup" className="btn-primary">Create Account</Link><Link href="/auth/login" className="btn-ghost">Sign In</Link></>}</div></div></div>
        </section>

        <section id="instructor" className="section">
          <div className="grid items-center gap-10 lg:grid-cols-[22rem_1fr]">
            <div className="relative mx-auto w-full max-w-xs lg:max-w-none">
              <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-brand-teach/40 to-brand-hiso/30 blur-2xl" aria-hidden />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/haseeb-ullah.webp" alt="Haseeb Ullah, Founder and CEO of HesoDevixStudio" width={900} height={1350} loading="lazy" className="relative w-full rounded-3xl border border-white/15 object-cover shadow-2xl" />
              <div className="absolute inset-x-4 -bottom-4 rounded-2xl border border-white/15 bg-brand-panel/95 px-4 py-3 text-center shadow-xl backdrop-blur"><div className="font-bold">Haseeb Ullah</div><div className="text-xs text-white/60">Founder &amp; CEO · HesoDevixStudio</div></div>
            </div>
            <div className="pt-4 lg:pt-0"><p className="text-sm font-semibold uppercase tracking-widest text-brand-hiso">Meet Your Instructor</p>
              <h2 className="mt-2 text-3xl font-bold md:text-4xl">Haseeb <span className="grad-text">Ullah</span></h2>
              <p className="mt-1 text-white/60">Software Developer · Digital Marketer · Graphic Designer</p>
              <p className="mt-5 text-white/75">Haseeb Ullah is the Founder &amp; CEO of HesoDevixStudio, a remote-first software house he started in 2023. He is a software developer with 3+ years of experience building websites, web applications, mobile apps, desktop software and custom business systems, and he also works in digital marketing and graphic design, so he can plan, build, brand and promote a product.</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">{([['Software Development', ['HTML · CSS · JavaScript', 'React · Next.js', 'Node.js · Express.js', 'Electron.js', 'MongoDB · MySQL']], ['Digital Marketing', ['SEO', 'Content marketing', 'Social media', 'Google Ads', 'Google Business Profile']], ['Graphic Design', ['Adobe Photoshop', 'Adobe Illustrator', 'Canva', 'Logos & brand identity', 'Print & social designs']]] as const).map(([t3, xs]) => (
                <div key={t3} className="card !p-4"><h3 className="text-sm font-semibold">{t3}</h3><ul className="mt-2 space-y-1 text-xs text-white/65">{xs.map((x) => <li key={x}>• {x}</li>)}</ul></div>))}</div>
              <div className="mt-7 flex flex-wrap gap-3"><a href="https://haseebullah.pro" target="_blank" rel="noopener noreferrer" className="btn-primary">View Portfolio ↗</a><a href="https://www.linkedin.com/in/haseebullahpro/" target="_blank" rel="noopener noreferrer" className="btn-ghost">LinkedIn ↗</a></div>
            </div>
          </div>
        </section>

        <section id="heso" className="section">
          <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_1fr]">
            <div><p className="text-sm font-semibold uppercase tracking-widest text-brand-hiso">About HesoDevixStudio</p>
              <h2 className="mt-2 text-3xl font-bold">We build digital products <span className="grad-text">businesses rely on</span></h2>
              <p className="mt-4 text-white/70">HesoDevixStudio is a remote-first software house in Pakistan, building web apps, mobile apps, AI systems and brands for businesses in Pakistan, the USA, UAE, UK and worldwide. Our approach: strategy before screens, quality non-negotiable. Founded by <a href="#instructor" className="underline">Haseeb Ullah</a>.</p>
              <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">{[['Founded', '2023'], ['Based in', 'Thana, KPK, Pakistan'], ['Way of working', 'Remote-first']].map(([k, v]) => <div key={k} className="card !p-4"><dt className="text-xs uppercase text-white/50">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>)}</dl>
              <div className="mt-6 flex flex-wrap gap-3"><a href="https://hesodevixstudio.com" target="_blank" rel="noopener noreferrer" className="btn-primary">Visit hesodevixstudio.com ↗</a>{contactEmail && <a href={`mailto:${contactEmail}`} className="btn-ghost">{contactEmail}</a>}</div></div>
            <div className="card"><h3 className="font-semibold">What HesoDevixStudio does</h3>
              <ul className="mt-4 grid gap-2 text-sm text-white/75 sm:grid-cols-2">{['AI Automation & AI Chatbots', 'Custom Web App Development', 'Mobile App Development', 'E-Commerce Websites', 'UI/UX & Product Design', 'Graphic Design & Branding', 'Video Editing & Motion Graphics', 'Cybersecurity & Website Security', 'Cloud, DevOps & Deployment', 'CRM, ERP & Business Software'].map((x) => <li key={x} className="flex gap-2"><span className="text-brand-hiso" aria-hidden>◆</span>{x}</li>)}</ul></div>
          </div>
        </section>

        <section id="hosting" className="section">
          <h2 className="text-3xl font-bold">Hosting.com <span className="grad-text">Starter Plan Offer</span></h2>
          <p className="mt-2 max-w-3xl text-white/70">The {campaign?.provider_name ?? 'Hosting.com'} {campaign?.plan_name ?? 'Starter Plan'} is the designated purchase for this campaign. Referral link, coupon code and purchase instructions are available in your student dashboard.</p>
          <div className="card mt-8 flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
            <div><div className="text-3xl" aria-hidden>🔐</div><h3 className="mt-2 text-xl font-bold">{signedIn ? 'Your offer is waiting in your dashboard' : 'Sign in to unlock your referral link & coupon'}</h3>
              <p className="mt-1 max-w-xl text-sm text-white/60">{signedIn ? 'Open your dashboard to copy the referral link and coupon code and to submit your purchase documents.' : 'Create a student account, verify your email, and your dashboard will show the referral link, coupon code, step-by-step instructions and the purchase submission form.'}</p></div>
            <div className="flex flex-wrap gap-3">{signedIn ? <Link href="/dashboard/offer" className="btn-primary">Open dashboard</Link> : <><Link href="/auth/signup" className="btn-primary">Create Account</Link><Link href="/auth/login" className="btn-ghost">Sign In</Link></>}</div></div>
          <div className="mt-6 rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 font-semibold text-amber-200" role="note">IMPORTANT: Buy hosting with the email address you entered as your “hosting purchase email” when creating your student account.</div>
        </section>

        {campaign && <section id="refund" className="section">
          <h2 className="text-3xl font-bold">Refund <span className="grad-text">Policy</span></h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="card md:col-span-2"><p className="text-lg leading-relaxed text-white/80">Eligible students who successfully complete the required {campaign.provider_name} {campaign.plan_name} purchase and submit valid purchase documents are eligible for a refund of <strong className="text-white">PKR {campaign.refund_amount_pkr.toLocaleString('en-US')}</strong>.</p>
              <p className="mt-4 text-sm text-white/60">The processing target applies <em>after</em> a complete and valid submission has been received and verified. It is not automatic approval — administrators review, approve or reject every request.</p></div>
            <div className="card text-center"><div className="text-xs uppercase tracking-wider text-white/50">Refund amount</div><div className="grad-text mt-2 text-4xl font-extrabold">PKR {campaign.refund_amount_pkr.toLocaleString('en-US')}</div>
              <div className="mt-5 text-xs uppercase tracking-wider text-white/50">Processing target</div><div className="mt-1 text-sm font-semibold">{campaign.refund_target_text}</div></div></div></section>}

        <section id="faq" className="section">
          <h2 className="text-3xl font-bold">Frequently Asked <span className="grad-text">Questions</span></h2>
          <div className="mt-8 max-w-3xl space-y-3">{s.faqs.map((f, i) => (
            <details key={i} className="card group !p-0"><summary className="flex cursor-pointer list-none items-center justify-between p-5 font-semibold">{f.q}<span className="transition group-open:rotate-45" aria-hidden>＋</span></summary><p className="px-5 pb-5 text-white/70">{f.a}</p></details>))}</div>
        </section>

        <section id="contact" className="section">
          <h2 className="text-3xl font-bold">Contact <span className="grad-text">Us</span></h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <div className="card"><h3 className="font-semibold">TeachAI</h3><a className="mt-2 block text-white/70 underline" href="https://teachai.pk">teachai.pk</a>{c.email_teachai && <a className="block text-white/70 underline" href={`mailto:${c.email_teachai}`}>{c.email_teachai}</a>}</div>
            <div className="card"><h3 className="font-semibold">HesoDevixStudio</h3><a className="mt-2 block text-white/70 underline" href="https://hesodevixstudio.com">hesodevixstudio.com</a>{c.email_hisodevix && <a className="block text-white/70 underline" href={`mailto:${c.email_hisodevix}`}>{c.email_hisodevix}</a>}</div>
            <div className="card"><h3 className="font-semibold">WhatsApp &amp; Social</h3><a className="mt-2 block text-white/70 underline" href={`https://wa.me/${wa}`}>{c.whatsapp || DEFAULT_WHATSAPP}</a>{c.social?.map((x) => <a key={x.url} className="block text-white/70 underline" href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a>)}</div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-black/30">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-4">
          <div className="md:col-span-2"><Collab teach={t.logo_url} hiso={h.logo_url} /><p className="mt-4 max-w-md text-sm text-white/60">A Collaboration Between TeachAI × HesoDevixStudio</p>
            <p className="mt-3 max-w-md text-sm text-white/50">{t.description}</p></div>
          <div><h4 className="font-semibold">Links</h4><ul className="mt-3 space-y-2 text-sm text-white/60"><li><a href="#about">Seminar</a></li><li><a href="#hosting">Hosting</a></li><li><a href="#refund">Refund policy</a></li><li><Link href="/auth/login">Student login</Link></li><li><a href="#faq">FAQ</a></li></ul></div>
          <div><h4 className="font-semibold">Legal</h4><ul className="mt-3 space-y-2 text-sm text-white/60"><li><Link href="/privacy">Privacy Policy</Link></li><li><Link href="/terms">Terms &amp; Conditions</Link></li></ul></div>
        </div>
        <p className="border-t border-white/10 py-5 text-center text-xs text-white/40">© {new Date().getFullYear()} TeachAI × HesoDevixStudio. All rights reserved.</p>
      </footer>
      <div className="h-20 lg:hidden" aria-hidden />
      <MobileTabBar label="App navigation"
        tabs={[{ href: '/', label: 'Home', icon: 'home' }, { href: '#about', label: 'Seminar', icon: 'book' }, { href: '#hosting', label: 'Hosting', icon: 'server' }, { href: signedIn ? '/dashboard' : '/auth/login', label: signedIn ? 'My Account' : 'Sign In', icon: 'user' }]}
        more={[{ href: '#register', label: 'Create Account', icon: 'list' }, { href: '#refund', label: 'Refund', icon: 'ticket' }, { href: '#instructor', label: 'Instructor', icon: 'user' }, { href: '#faq', label: 'FAQ', icon: 'chat' }, { href: '#contact', label: 'Contact', icon: 'mail' }, ...(signedIn ? [] : [{ href: '/auth/signup', label: 'Create Account', icon: 'user' as const }])]} />
      <ChatWidget guestEnabled={!!campaign?.guest_chat_enabled} signedIn={signedIn} whatsapp={wa} />
    </>);
}
