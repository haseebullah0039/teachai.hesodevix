import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { migrate } from '@/lib/migrate';
import { saveFile, removeFiles } from '@/lib/storage';
import { APP_VERSION } from '@/lib/version';

export const dynamic = 'force-dynamic';
/** Public, detail-free health probe: is the database reachable and does it have the tables/columns this version needs?
 *  Returns only ok/not-ok flags (no names, no errors) so it is safe to expose. Use it to diagnose a broken deployment. */
export async function GET() {
  const out: Record<string, unknown> = { app: true, version: APP_VERSION, built: process.env.BUILD_TIME ?? null, database: false, schema: false, storage: false };
  try {
    await one('SELECT 1');
    out.database = true;
    const need: [string, string][] = [['profiles', 'hosting_email'], ['refund_requests', 'payout_method'], ['refund_requests', 'payout_account_number'], ['rate_limits', 'k'], ['campaign_settings', 'coupon_code'], ['auth_tokens', 'type'], ['notifications', 'audience']];
    const have = await one<{ n: number }>('SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = DATABASE() AND (' + need.map(() => '(table_name = ? AND column_name = ?)').join(' OR ') + ')', need.flat());
    out.schema = Number(have?.n) === need.length;
    if (!out.schema && (await migrate()).length) {   // older database: repair additive gaps, then re-check
      const again = await one<{ n: number }>('SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = DATABASE() AND (' + need.map(() => '(table_name = ? AND column_name = ?)').join(' OR ') + ')', need.flat());
      out.schema = Number(again?.n) === need.length;
    }
  } catch { /* flags stay false */ }
  try { const t = `_health/${Date.now()}.tmp`; await saveFile(t, new Uint8Array([1])); await removeFiles([t]); out.storage = true; } catch { /* flag stays false */ }
  return NextResponse.json(out, { status: out.database && out.schema && out.storage ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}
