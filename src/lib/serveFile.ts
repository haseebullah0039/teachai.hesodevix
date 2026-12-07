import 'server-only';
import { NextResponse } from 'next/server';
import { readFile } from './storage';

/** Streams a stored attachment. Callers MUST have authorised access first. Type comes from our DB (sniffed at upload), not the client. */
export async function serveAttachment(att: { storage_path: string; mime_type: string; original_name: string }, name: string, download: boolean) {
  let bytes: Buffer; try { bytes = await readFile(att.storage_path); } catch { return NextResponse.json({ error: 'File missing' }, { status: 404 }); }
  const ext = att.original_name.split('.').pop();
  return new NextResponse(new Uint8Array(bytes), { headers: { 'Content-Type': att.mime_type, 'Content-Length': String(bytes.length), 'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${name}.${ext}"`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
}
