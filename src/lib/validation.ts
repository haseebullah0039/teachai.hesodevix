import { z } from 'zod';

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
export const nameField = z.string().transform(clean).pipe(z.string().min(2, 'Enter your full name').max(120));
export const emailField = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);
/** Pakistani numbers may be typed without the country code (03001234567, 3001234567, 92300…); stored as E.164 (+923001234567).
 *  Numbers that already start with + (or 00) keep their own country code. */
export const phoneField = z.string().transform((s) => {
  const t = s.replace(/[\s\-().]/g, '');
  if (t.startsWith('+')) return t;
  if (t.startsWith('00')) return '+' + t.slice(2);
  if (/^03\d{9}$/.test(t)) return '+92' + t.slice(1);
  if (/^3\d{9}$/.test(t)) return '+92' + t;
  if (/^92\d{10}$/.test(t)) return '+' + t;
  return t;
}).pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, 'Enter a valid WhatsApp number, e.g. 03001234567'));

export const registerSchema = z.object({
  fullName: nameField,
  email: emailField,
  whatsapp: phoneField,
  hostingEmail: emailField,
  confirmSameEmail: z.literal(true, { errorMap: () => ({ message: 'You must confirm this' }) }),
  privacyConsent: z.literal(true, { errorMap: () => ({ message: 'Consent is required' }) }),
  website: z.string().max(0).optional(), // honeypot
});

export const verifySchema = z.object({
  regCode: z.string().trim().toUpperCase().regex(/^TAI-[A-Z0-9]{8}$/, 'Invalid Registration ID'),
  fullName: nameField,
  registeredEmail: emailField,
  providerId: z.string().uuid('Select a provider'),
  purchaseEmail: emailField,
  orderId: z.string().trim().max(80).optional().or(z.literal('')),
  purchaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a date'),
  website: z.string().max(0).optional(),
});

export const MAX_UPLOAD = 3 * 1024 * 1024;
export const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Verify real file signature, not just the client-declared MIME type. */
export function sniffImage(buf: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return 'image/webp';
  return null;
}

export function fieldErrors(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) { const k = String(i.path[0] ?? 'form'); out[k] ??= i.message; }
  return out;
}

export const passwordField = z.string().min(8, 'At least 8 characters').max(72).regex(/[A-Za-z]/, 'Include a letter').regex(/[0-9]/, 'Include a number');
export const signupSchema = z.object({
  fullName: nameField, email: emailField, hostingEmail: emailField, whatsapp: phoneField, instituteId: z.string().uuid('Select your institute'),
  password: passwordField, confirmPassword: z.string(), website: z.string().max(0).optional(),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const MAX_DOC = 10 * 1024 * 1024;
export const isPdf = (b: Uint8Array) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d; // %PDF-

// ---------- refund payout details ----------
export const PAYOUT_METHODS = { easypaisa: 'Easypaisa', jazzcash: 'JazzCash', bank: 'Bank Account' } as const;
export type PayoutMethod = keyof typeof PAYOUT_METHODS;
const ibanOk = (iban: string) => { // ISO 13616 mod-97 check
  const r = iban.slice(4) + iban.slice(0, 4); let n = '';
  for (const ch of r) n += /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
  let rem = 0; for (const d of n) rem = (rem * 10 + Number(d)) % 97; return rem === 1;
};
/** Validates refund payout details. Easypaisa/JazzCash → Pakistani mobile number (stored 03XXXXXXXXX); bank → IBAN (PK, 24 chars, checksum) or account number, plus bank name. */
export function parsePayout(raw: { method: unknown; name: unknown; number: unknown; bank: unknown }):
  { ok: true; method: PayoutMethod; name: string; number: string; bank: string | null } | { ok: false; error: string } {
  const method = String(raw.method ?? '') as PayoutMethod;
  if (!(method in PAYOUT_METHODS)) return { ok: false, error: 'Select how you want to receive the refund (Easypaisa, JazzCash or Bank).' };
  const name = String(raw.name ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 80 || !/^[\p{L}][\p{L} .'\-]*$/u.test(name)) return { ok: false, error: 'Enter the account holder name exactly as on the account (letters only).' };
  let num = String(raw.number ?? '').replace(/[\s\-]/g, '').toUpperCase();
  if (method === 'bank') {
    const bank = String(raw.bank ?? '').trim().replace(/\s+/g, ' ');
    if (bank.length < 2 || bank.length > 80) return { ok: false, error: 'Enter your bank name.' };
    if (/^PK/.test(num)) { if (!/^PK\d{2}[A-Z]{4}[A-Z0-9]{16}$/.test(num) || !ibanOk(num)) return { ok: false, error: 'This IBAN is not valid. A Pakistani IBAN has 24 characters, e.g. PK36SCBL0000001123456702.' }; }
    else if (!/^[A-Z0-9]{8,24}$/.test(num)) return { ok: false, error: 'Enter a valid IBAN (starting with PK) or bank account number (8–24 characters).' };
    return { ok: true, method, name, number: num, bank };
  }
  if (num.startsWith('+92')) num = '0' + num.slice(3); else if (/^92\d{10}$/.test(num)) num = '0' + num.slice(2); else if (/^3\d{9}$/.test(num)) num = '0' + num;
  if (!/^03\d{9}$/.test(num)) return { ok: false, error: `Enter a valid ${PAYOUT_METHODS[method]} mobile account number, e.g. 03001234567.` };
  return { ok: true, method, name, number: num, bank: null };
}
export const maskAccount = (n: string | null) => !n ? '' : n.length <= 6 ? n : n.slice(0, 4) + '•'.repeat(Math.max(0, n.length - 7)) + n.slice(-3);
