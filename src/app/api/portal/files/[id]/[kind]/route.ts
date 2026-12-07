import { NextResponse } from 'next/server';
import { studentForApi } from '@/lib/portal';
import { one } from '@/lib/db';
import { serveAttachment } from '@/lib/serveFile';

/** A student can open ONLY their own attachments (ownership is part of the SQL WHERE clause). Files are never public. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const r = await studentForApi(); if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  const { id, kind } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !['invoice', 'screenshot'].includes(kind)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const att = await one<any>('SELECT a.storage_path, a.mime_type, a.original_name, s.submission_code FROM submission_attachments a JOIN purchase_submissions s ON s.id = a.submission_id WHERE a.submission_id = ? AND a.kind = ? AND s.user_id = ?', [id, kind, r.ctx.user.id]);
  if (!att) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return serveAttachment(att, `${att.submission_code}-${kind}`, new URL(req.url).searchParams.get('download') === '1');
}
