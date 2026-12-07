import { getSessionUser } from '@/lib/auth';
import { getAdmin } from '@/lib/admin-auth';
import { one, rows } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Server-Sent Events: pushes new chat messages within ~1s.
 *  ?mode=student  → the signed-in student's OWN conversation (looked up from the session, never from the URL)
 *  ?mode=admin&c=<conversationId> → any conversation, administrators only
 *  ?mode=guest&token=<secret>     → the guest's own conversation, by secret token
 *  Reconnects resume from Last-Event-ID, so no message is lost or duplicated. */
export async function GET(req: Request) {
  const url = new URL(req.url); const mode = url.searchParams.get('mode');
  let resolve: () => Promise<{ id: string; status: string } | undefined>;
  if (mode === 'admin') {
    if (!(await getAdmin())) return new Response('Unauthorized', { status: 401 });
    const c = url.searchParams.get('c') ?? ''; if (!/^[0-9a-f-]{36}$/.test(c)) return new Response('Bad request', { status: 400 });
    resolve = () => one('SELECT id, status FROM live_chat_conversations WHERE id = ?', [c]);
  } else if (mode === 'student') {
    const u = await getSessionUser(); if (!u) return new Response('Unauthorized', { status: 401 });
    resolve = () => one('SELECT id, status FROM live_chat_conversations WHERE user_id = ?', [u.id]);
  } else if (mode === 'guest') {
    const t = url.searchParams.get('token') ?? ''; if (!/^[a-f0-9]{48}$/.test(t)) return new Response('Bad request', { status: 400 });
    resolve = () => one('SELECT id, status FROM live_chat_conversations WHERE guest_token = ?', [t]);
  } else return new Response('Bad request', { status: 400 });

  let last = Number(req.headers.get('last-event-id') ?? 0) || 0; let lastStatus = ''; let n = 0; const enc = new TextEncoder(); let closed = false;
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (s: string) => { if (!closed) try { ctrl.enqueue(enc.encode(s)); } catch { closed = true; } };
      req.signal.addEventListener('abort', () => { closed = true; try { ctrl.close(); } catch {} });
      send('retry: 2000\n\n');
      while (!closed) {
        try {
          const conv = await resolve();
          if (conv) {
            if (conv.status !== lastStatus) { lastStatus = conv.status; send(`event: meta\ndata: ${JSON.stringify({ conversationId: conv.id, status: conv.status })}\n\n`); }
            const msgs = await rows<{ id: number; sender_role: string; body: string; created_at: string }>('SELECT id, sender_role, body, created_at FROM live_chat_messages WHERE conversation_id = ? AND id > ? ORDER BY id LIMIT 200', [conv.id, last]);
            for (const m of msgs) { last = m.id; send(`id: ${m.id}\ndata: ${JSON.stringify(m)}\n\n`); }
          }
          if (++n % 12 === 0) send(': ping\n\n');
        } catch { /* transient DB error: keep the stream alive */ }
        await new Promise((r) => setTimeout(r, 1200));
      }
    },
    cancel() { closed = true; },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' } });
}
