import { requireStudent } from '@/lib/portal';
import ChatPanel from '@/components/ChatPanel';
export default async function Chat() {
  await requireStudent();
  return (<div className="max-w-3xl space-y-4"><h1 className="text-3xl font-extrabold">Live Chat</h1><p className="text-white/60">Message our support team. Replies appear here in real time and you will get a notification.</p><ChatPanel mode="student" className="h-[32rem]" /></div>);
}
