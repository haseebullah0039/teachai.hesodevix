import { NextResponse } from 'next/server';
import { randomInt } from 'crypto';
import { studentForApi, submissionBlock } from '@/lib/portal';
import { allow } from '@/lib/ratelimit';
import { one, tx, uuid, isDup } from '@/lib/db';
import { saveFile, removeFiles } from '@/lib/storage';
import { migrate } from '@/lib/migrate';
import { notifyAdmins, notifyStudent } from '@/lib/audit';
import { MAX_DOC, isPdf, sniffImage, IMAGE_TYPES, parsePayout } from '@/lib/validation';

export const runtime = 'nodejs';
const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const code = () => 'SUB-' + Array.from({ length: 8 }, () => A[randomInt(A.length)]).join('');

/** multipart/form-data: invoice (PDF), screenshot (JPG/PNG/WebP), note, confirmed. Eligibility is re-checked with SERVER time and
 *  file contents are validated by their real signature (not the client-declared type) before anything is stored. */
async function handle(req: Request) {
  const r = await studentForApi(); if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  if (!(await allow('submit', 8, 3600))) return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  const { ctx } = r; const uid = ctx.user.id;
  const fd = await req.formData().catch(() => null); if (!fd) return NextResponse.json({ error: 'Invalid upload.' }, { status: 400 });
  const invoice = fd.get('invoice'); const shot = fd.get('screenshot'); const note = String(fd.get('note') ?? '').trim().slice(0, 1000);
  if (fd.get('confirmed') !== 'true') return NextResponse.json({ error: 'Please confirm the declaration.' }, { status: 422 });
  const pay = parsePayout({ method: fd.get('payout_method'), name: fd.get('payout_name'), number: fd.get('payout_number'), bank: fd.get('payout_bank') });
  if (!pay.ok) return NextResponse.json({ error: pay.error }, { status: 422 });
  if (!(invoice instanceof File) || !(shot instanceof File)) return NextResponse.json({ error: 'Both the invoice PDF and the order screenshot are required.' }, { status: 422 });
  if (invoice.size < 1 || invoice.size > MAX_DOC || shot.size < 1 || shot.size > MAX_DOC) return NextResponse.json({ error: 'Each file must be 10 MB or smaller.' }, { status: 422 });

  const live = await one<{ id: string; verification_status: string }>('SELECT id, verification_status FROM purchase_submissions WHERE user_id = ? AND superseded = 0', [uid]);
  const resub = live?.verification_status === 'additional_info_required';
  if (live && !resub) return NextResponse.json({ error: 'You have already submitted your purchase. Contact support if something needs correcting.' }, { status: 409 });
  if (!ctx.verified) return NextResponse.json({ error: 'Verify your email first.' }, { status: 403 });
  if (!resub) { const b = submissionBlock(ctx); if (b) return NextResponse.json({ error: b }, { status: 403 }); }

  const invBytes = new Uint8Array(await invoice.arrayBuffer()); const shotBytes = new Uint8Array(await shot.arrayBuffer());
  if (!isPdf(invBytes)) return NextResponse.json({ error: 'The invoice is not a valid PDF file.' }, { status: 422 });
  const mime = sniffImage(shotBytes); if (!mime) return NextResponse.json({ error: 'The screenshot must be a JPG, PNG or WebP image.' }, { status: 422 });

  const id = uuid(); const invPath = `${uid}/${id}/invoice.pdf`; const shotPath = `${uid}/${id}/screenshot.${IMAGE_TYPES[mime]}`;
  try { await saveFile(invPath, invBytes); await saveFile(shotPath, shotBytes); }
  catch (e: any) {
    console.error('submit: cannot write to STORAGE_DIR:', e?.code, e?.message);
    await removeFiles([invPath, shotPath]).catch(() => {});
    return NextResponse.json({ error: 'The server could not store your files right now. Please try again in a few minutes or contact contact@hesodevixstudio.com.' }, { status: 503 });
  }
  let subCode = '';
  try {
    const save = () => tx(async (q) => {
      if (live) await q.exec('UPDATE purchase_submissions SET superseded = 1 WHERE id = ?', [live.id]);
      for (let i = 0; i < 6; i++) { subCode = code(); try { await q.exec('INSERT INTO purchase_submissions (id, submission_code, user_id, note, confirmed) VALUES (?,?,?,?,1)', [id, subCode, uid, note || null]); break; } catch (e: any) { if (!isDup(e) || /one_live/.test(e.message) || i === 5) throw e; } }
      await q.exec('INSERT INTO submission_attachments (id, submission_id, kind, storage_path, original_name, mime_type, size_bytes) VALUES (?,?,?,?,?,?,?)', [uuid(), id, 'invoice', invPath, 'invoice.pdf', 'application/pdf', invBytes.length]);
      await q.exec('INSERT INTO submission_attachments (id, submission_id, kind, storage_path, original_name, mime_type, size_bytes) VALUES (?,?,?,?,?,?,?)', [uuid(), id, 'screenshot', shotPath, `screenshot.${IMAGE_TYPES[mime]}`, mime, shotBytes.length]);
      await q.exec('INSERT INTO refund_requests (id, submission_id, user_id, amount_pkr, target_text, payout_method, payout_account_name, payout_account_number, payout_bank_name) VALUES (?,?,?,?,?,?,?,?,?)', [uuid(), id, uid, ctx.campaign.refund_amount_pkr, ctx.campaign.refund_target_text, pay.method, pay.name, pay.number, pay.bank]);
    });
    try { await save(); } catch (e: any) { if (e?.code === 'ER_BAD_FIELD_ERROR' && (await migrate()).length) await save(); else throw e; }   // old database: repair, retry once
  } catch (e: any) {
    await removeFiles([invPath, shotPath]);
    if (isDup(e)) return NextResponse.json({ error: 'You already have a submission under review.' }, { status: 409 });
    console.error('submit failed:', e?.code, e?.sqlMessage ?? e?.message); return NextResponse.json({ error: 'Could not save your submission. Please try again.' }, { status: 500 });
  }
  await notifyAdmins('New purchase submission', `${ctx.profile.full_name} (${ctx.studentCode}) submitted ${subCode}.`, `/admin/submissions/${id}`);
  await notifyStudent(uid, 'Purchase documents submitted', `Submission ${subCode} is now under review.`, '/dashboard/submissions');
  return NextResponse.json({ ok: true, submissionCode: subCode });
}

export async function POST(req: Request) {
  try { return await handle(req); }
  catch (e: any) {
    console.error('submit unexpected:', e?.code, e?.message);
    return NextResponse.json({ error: 'Something went wrong on our side while saving your submission. Please try again, or contact contact@hesodevixstudio.com.' }, { status: 500 });
  }
}
