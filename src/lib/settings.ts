import 'server-only';
import { one, json } from './db';

export type Topic = { title: string; description: string };
export type Faq = { q: string; a: string };
export type Org = { website?: string; description?: string; logo_url?: string };
export type Settings = {
  title: string; hero_heading: string; hero_subtitle: string; seminar_start: string | null; seminar_timezone: string;
  venue: string | null; online_details: string | null; registration_open: boolean; registration_note: string | null;
  fee_info: string | null; about: string; topics: Topic[]; faqs: Faq[];
  organizers: { teachai?: Org; hisodevix?: Org };
  contact: { whatsapp?: string; email_teachai?: string; email_hisodevix?: string; social?: { label: string; url: string }[] };
  campaign_code: string; __offline?: boolean;
};
const DEFAULTS: Settings = {
  title: 'Student Seminar: AI, Digital Skills & Web Hosting', hero_heading: 'Explore the Future of AI & Digital Infrastructure',
  hero_subtitle: 'Learn modern AI skills, explore professional web hosting, and take your first step towards building your digital future with TeachAI × HesoDevixStudio.',
  seminar_start: null, seminar_timezone: 'Asia/Karachi', venue: null, online_details: null, registration_open: true, registration_note: null, fee_info: null,
  about: 'This seminar introduces students to Artificial Intelligence, practical digital skills, and the fundamentals of getting online with a domain and web hosting.',
  topics: ['Introduction to Artificial Intelligence', 'Practical AI Tools', 'AI-Powered Productivity', 'Modern Digital Skills', 'Website Development', 'Domains & Web Hosting', 'Building an Online Presence', 'Digital Entrepreneurship & Freelancing'].map((title) => ({ title, description: '' })),
  faqs: [], organizers: { teachai: { website: 'https://teachai.pk', description: 'TeachAI — Making AI Work for Everyone.' }, hisodevix: { website: 'https://hesodevixstudio.com', description: 'HesoDevixStudio is a remote-first software house in Pakistan, founded in 2023 and based in Thana, KPK, and the technology partner running this student portal.' } },
  contact: { email_teachai: 'hello@teachai.pk' }, campaign_code: 'seminar',
};
/** In development only, falls back to built-in content if the database is unreachable. Production always throws. */
export async function getSettings(): Promise<Settings> {
  try {
    const r: any = await one('SELECT * FROM seminar_settings WHERE id = 1'); if (!r) throw new Error('seminar_settings row missing — import database/schema.sql');
    return { ...r, topics: json(r.topics, []), faqs: json(r.faqs, []), organizers: json(r.organizers, {}), contact: json(r.contact, {}) } as Settings;
  } catch (e) { if (process.env.NODE_ENV === 'development') return { ...DEFAULTS, __offline: true }; throw e; }
}
