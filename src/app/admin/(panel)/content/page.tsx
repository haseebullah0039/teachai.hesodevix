import { getSettings } from '@/lib/settings';
import { utcToZonedLocal } from '@/lib/tz';
import ContentForm from '@/components/ContentForm';

export default async function Content() {
  const s = await getSettings();
  return (<div><h1 className="mb-6 text-2xl font-bold">Website content</h1><ContentForm s={s} localDate={utcToZonedLocal(s.seminar_start, s.seminar_timezone)} /></div>);
}
