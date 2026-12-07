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
  fullName: nameField, email: emailField, whatsapp: phoneField, instituteId: z.string().uuid('Select your institute'),
  password: passwordField, confirmPassword: z.string(), website: z.string().max(0).optional(),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const MAX_DOC = 10 * 1024 * 1024;
export const isPdf = (b: Uint8Array) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d; // %PDF-
