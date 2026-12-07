import 'server-only';
import nodemailer from 'nodemailer';

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const FROM = () => process.env.MAIL_FROM || 'TeachAI × HesoDevixStudio <contact@hesodevixstudio.com>';
const configured = () => !!process.env.SMTP_HOST;
/** Sends via SMTP. Without SMTP: DEV ONLY prints the link to the server console (and returns it); production throws. */
export async function sendMail(to: string, subject: string, text: string, link: string): Promise<{ devLink?: string }> {
  if (!configured()) {
    if (process.env.NODE_ENV !== 'production' && process.env.DEV_SHOW_EMAIL_LINKS === '1') { console.log(`\n[DEV EMAIL] to=${to} subject="${subject}"\n  ${link}\n`); return { devLink: link }; }
    throw new Error('Email is not configured (set SMTP_* in .env.local).');
  }
  const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_SECURE === 'true', auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  const reset = /reset/i.test(subject);
  const { html, plain } = template({ heading: reset ? 'Reset your password' : 'Verify your email address', intro: text, button: reset ? 'Reset Password' : 'Verify My Email', link,
    note: reset ? 'This link expires in 1 hour and can be used once. If you did not request a password reset, you can safely ignore this email.' : 'This link expires in 24 hours. If you did not create an account, you can safely ignore this email.' });
  await t.sendMail({ from: FROM(), to, subject, text: plain, html });
  return {};
}

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Responsive, table-based HTML email (inline styles for Gmail/Outlook). */
function template({ heading, intro, button, link, note }: { heading: string; intro: string; button: string; link: string; note: string }) {
  const site = siteUrl();
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#0b1020;font-family:Segoe UI,Roboto,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b1020;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:linear-gradient(135deg,#6d5dfc,#14b8a6);background-color:#6d5dfc;padding:34px 32px;text-align:center">
<div style="font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#e0e7ff;font-weight:600">TeachAI &times; HesoDevixStudio</div>
<div style="font-size:26px;line-height:1.3;color:#ffffff;font-weight:800;margin-top:10px">${esc(heading)}</div></td></tr>
<tr><td style="padding:34px 36px 8px;color:#1f2937;font-size:16px;line-height:1.65">
<p style="margin:0 0 18px">${esc(intro)}</p>
<p style="margin:0 0 26px;color:#4b5563">Click the button below to continue. It only takes a moment.</p>
<table role="presentation" align="center" cellpadding="0" cellspacing="0"><tr><td style="border-radius:12px;background:#6d5dfc">
<a href="${esc(link)}" style="display:inline-block;padding:15px 38px;color:#ffffff;font-weight:700;font-size:16px;text-decoration:none;border-radius:12px">${esc(button)}</a></td></tr></table>
<p style="margin:26px 0 6px;font-size:13px;color:#6b7280">Button not working? Copy and paste this link into your browser:</p>
<p style="margin:0 0 22px;font-size:12px;word-break:break-all"><a href="${esc(link)}" style="color:#6d5dfc">${esc(link)}</a></p>
<p style="margin:0 0 8px;padding:14px 16px;background:#f3f4f6;border-radius:10px;font-size:13px;color:#4b5563">&#128274; ${esc(note)}</p></td></tr>
<tr><td style="padding:22px 36px 30px;text-align:center;color:#9ca3af;font-size:12px;line-height:1.7;border-top:1px solid #eef0f4">
Need help? Write to <a href="mailto:contact@hesodevixstudio.com" style="color:#6d5dfc;text-decoration:none">contact@hesodevixstudio.com</a><br>
<a href="${esc(site)}" style="color:#9ca3af">${esc(site.replace(/^https?:\/\//, ''))}</a> &middot; TeachAI &times; HesoDevixStudio</td></tr>
</table></td></tr></table></body></html>`;
  return { html, plain: `${heading}

${intro}

${button}: ${link}

${note}

Help: contact@hesodevixstudio.com` };
}
