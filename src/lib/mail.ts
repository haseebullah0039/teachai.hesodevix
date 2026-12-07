import 'server-only';
import nodemailer from 'nodemailer';

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const FROM = () => process.env.MAIL_FROM || 'TeachAI × HisoDevixStudio <contact@hesodevixstudio.com>';
const configured = () => !!process.env.SMTP_HOST;
/** Sends via SMTP. Without SMTP: DEV ONLY prints the link to the server console (and returns it); production throws. */
export async function sendMail(to: string, subject: string, text: string, link: string): Promise<{ devLink?: string }> {
  if (!configured()) {
    if (process.env.NODE_ENV !== 'production' && process.env.DEV_SHOW_EMAIL_LINKS === '1') { console.log(`\n[DEV EMAIL] to=${to} subject="${subject}"\n  ${link}\n`); return { devLink: link }; }
    throw new Error('Email is not configured (set SMTP_* in .env.local).');
  }
  const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_SECURE === 'true', auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  await t.sendMail({ from: FROM(), to, subject, text: `${text}\n\n${link}\n\nIf you did not request this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif"><p>${text}</p><p><a href="${link}" style="background:#6d5dfc;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Continue</a></p><p style="color:#666;font-size:12px">Or paste this link: ${link}<br>If you did not request this, ignore this email.</p></div>` });
  return {};
}
