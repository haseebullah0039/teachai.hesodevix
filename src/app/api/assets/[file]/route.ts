import { NextResponse } from 'next/server';
import { readAsset } from '@/lib/storage';
const T: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  try { const b = await readAsset(file); return new NextResponse(new Uint8Array(b), { headers: { 'Content-Type': T[file.split('.')[1]], 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400' } }); }
  catch { return NextResponse.json({ error: 'Not found' }, { status: 404 }); }
}
