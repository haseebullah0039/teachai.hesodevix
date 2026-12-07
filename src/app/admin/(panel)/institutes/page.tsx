import { rows } from '@/lib/db';
import ActionForm from '@/components/ActionForm';
import { saveInstitute } from '../../portal-actions';

export default async function Institutes() {
  const data = await rows<any>('SELECT i.*, (SELECT COUNT(*) FROM profiles p WHERE p.institute_id = i.id) AS students FROM institutes i ORDER BY i.sort_order');
  const Row = ({ i }: { i?: any }) => (<ActionForm action={saveInstitute} submitLabel={i ? 'Save' : 'Add institute'} className="flex flex-wrap items-end gap-3">{i && <input type="hidden" name="id" value={i.id} />}
    <div className="min-w-64 flex-1"><label className="label">Institute name</label><input name="name" defaultValue={i?.name} required className="input" /></div>
    <div className="w-24"><label className="label">Order</label><input name="sort_order" type="number" defaultValue={i?.sort_order ?? 0} className="input" /></div>
    <label className="flex items-center gap-2 pb-3"><input type="checkbox" name="is_active" defaultChecked={i ? i.is_active : true} /> Active</label>{i && <span className="pb-3 text-sm text-white/60">{i.students} students</span>}</ActionForm>);
  return (<div className="max-w-4xl space-y-6"><h1 className="text-2xl font-bold">Institutes</h1><p className="text-sm text-white/60">Inactive institutes disappear from the sign-up form; existing students keep theirs.</p>
    {data.map((i) => <div key={i.id} className="card"><Row i={i} /></div>)}<div className="card"><h2 className="mb-3 font-semibold">Add institute</h2><Row /></div></div>);
}
