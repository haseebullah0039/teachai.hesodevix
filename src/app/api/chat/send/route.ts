import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { z } from 'zod';
import { one, exec, uuid } from '@/lib/db';
import { getAdmin } from '@/lib/admin-auth';
import { getStudentContext, getCampaign } from '@/lib/portal';
import { allow } from '@/lib/ratelimit';
import { notifyAdmins, notifyStudent } from '@/lib/audit';

const schema = z.object({ body: z.string().transform((s) => s.replace(/\u0000/g, '').trim()).pipe(z.string().min(1).max(2000)),
  conversationId: z.string().uuid().optional(), guestToken: z.string().regex(/^[a-f0-9]{48}$/).optional(),
  guestName: z.string().trim().min(2).max(80).optional(), guestEmail: z.string().trim().toLowerCase().email().max(254).optional().or(z.literal('')) });

export async function POST(req: Request) {
  if (!(await allow('chat-send', 40, 600))) return NextResponse.json({ error: 'You are sending messages too quickly.' }, { status: 429 });
  const p = schema.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: 'Message must be 1–2000 characters.' }, { status: 422 });
  const v = p.data; const preview = v.body.slice(0, 120); const now = new Date();
  const add = async (cid: string, role: 'student' | 'guest' | 'admin', sid: string | null) => (await exec('INSERT INTO live_chat_messages (conversation_id, sender_role, sender_id, body) VALUES (?,?,?,?)', [cid, role, sid, v.body])).insertId;

  // 1) Administrator reply
  const admin = await getAdmin();
  if (admin && v.conversationId) {
    const conv = await one<{ id: string; user_id: string | null; assigned_to: string | null }>('SELECT id, user_id, assigned_to FROM live_chat_conversations WHERE id = ?', [v.conversationId]);
    if (!conv) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    const id = await add(conv.id, 'admin', admin.id);
    await exec("UPDATE live_chat_conversations SET last_message_at=?, last_message_preview=?, assigned_to=COALESCE(assigned_to, ?), status='open' WHERE id=?", [now, preview, admin.id, conv.id]);
    if (conv.user_id) await notifyStudent(conv.user_id, 'Support replied to your chat', preview, '/dashboard/chat', `chat-reply:${id}`);
    return NextResponse.json({ ok: true });
  }
  // 2) Signed-in student
  const ctx = await getStudentContext();
  if (ctx) {
    if (ctx.profile.account_status !== 'active' || !ctx.campaign.login_enabled) return NextResponse.json({ error: 'Your account cannot use chat right now.' }, { status: 403 });
    let conv = await one<{ id: string; status: string }>('SELECT id, status FROM live_chat_conversations WHERE user_id = ?', [ctx.user.id]); let fresh = false;
    if (!conv) { const id = uuid(); await exec('INSERT INTO live_chat_conversations (id, user_id) VALUES (?,?)', [id, ctx.user.id]); conv = { id, status: 'open' }; fresh = true; }
    const id = await add(conv.id, 'student', ctx.user.id);
    await exec("UPDATE live_chat_conversations SET last_message_at=?, last_message_preview=?, status='open' WHERE id=?", [now, preview, conv.id]);
    if (fresh || conv.status !== 'open') await notifyAdmins('Support request', `${ctx.profile.full_name} (${ctx.studentCode}): ${preview}`, `/admin/chat?c=${conv.id}`, `chat-open:${conv.id}:${id}`);
    return NextResponse.json({ ok: true, conversationId: conv.id });
  }
  // 3) Guest (only if enabled)
  if (!(await getCampaign()).guest_chat_enabled) return NextResponse.json({ error: 'Please sign in to use live chat.' }, { status: 401 });
  let token = v.guestToken; let convId: string | undefined; let fresh = false;
  if (token) convId = (await one<{ id: string }>('SELECT id FROM live_chat_conversations WHERE guest_token = ?', [token]))?.id;
  if (!convId) {
    if (!v.guestName) return NextResponse.json({ error: 'Please enter your name to start.' }, { status: 422 });
    token = randomBytes(24).toString('hex'); convId = uuid(); fresh = true;
    await exec('INSERT INTO live_chat_conversations (id, guest_token, guest_name, guest_email) VALUES (?,?,?,?)', [convId, token, v.guestName, v.guestEmail || null]);
  }
  const id = await add(convId, 'guest', null);
  await exec("UPDATE live_chat_conversations SET last_message_at=?, last_message_preview=?, status='open' WHERE id=?", [now, preview, convId]);
  if (fresh) await notifyAdmins('Guest support request', preview, `/admin/chat?c=${convId}`, `chat-open:${convId}:${id}`);
  return NextResponse.json({ ok: true, guestToken: token });
}
