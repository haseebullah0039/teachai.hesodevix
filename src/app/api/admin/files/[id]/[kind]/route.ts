import { NextResponse } from 'next/server';
import { zipSync } from 'fflate';
import { getAdmin } from '@/lib/admin-auth';
import { one, rows } from '@/lib/db';
import { audit } from '@/lib/audit';
import { readFile } from '@/lib/storage';
import { serveAttachment } from '@/lib/serveFile';

/** Admin-only. kind = invoice | screenshot | zip. ?download=1 forces download. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const admin = await getAdmin(); if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, kind } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !['invoice', 'screenshot', 'zip'].includes(kind)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const dl = new URL(req.url).searchParams.get('download') === '1';
  const sub = await one<{ submission_code: string }>('SELECT submission_code FROM purchase_submissions WHERE id = ?', [id]); if (!sub) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const atts = await rows<any>('SELECT kind, storage_path, mime_type, original_name FROM submission_attachments WHERE submission_id = ?', [id]);
  if (!atts.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await audit(admin, dl || kind === 'zip' ? 'file.download' : 'file.view', 'submission', sub.submission_code, { kind });
  if (kind === 'zip') {
    const files: Record<string, Uint8Array> = {};
    for (const a of atts) { try { files[`${sub.submission_code}-${a.kind}.${a.original_name.split('.').pop()}`] = new Uint8Array(await readFile(a.storage_path)); } catch {} }
    return new NextResponse(new Uint8Array(zipSync(files, { level: 0 })), { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${sub.submission_code}.zip"`, 'Cache-Control': 'private, no-store' } });
  }
  const a = atts.find((x: any) => x.kind === kind); if (!a) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return serveAttachment(a, `${sub.submission_code}-${kind}`, dl);
}
