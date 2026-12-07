import AuthShell from '@/components/AuthShell';
import LoginForm from '@/components/LoginForm';
export const metadata = { title: 'Admin sign in', robots: { index: false } };
export default function Login() { return <AuthShell title="Admin sign in" subtitle="Authorized administrators only."><LoginForm admin /></AuthShell>; }
