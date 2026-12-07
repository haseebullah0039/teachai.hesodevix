'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
/** Keeps the admin conversation list fresh (re-renders the server component every 5s while the tab is visible). */
export default function ChatRefresher() {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, 5000); return () => clearInterval(t); }, [router]);
  return null;
}
