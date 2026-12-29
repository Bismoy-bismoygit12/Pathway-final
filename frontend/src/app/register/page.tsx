import type { Metadata } from 'next';
import { SignUp } from '@/views/SignUp';

export const metadata: Metadata = { title: 'Create account' };

export default function Page() {
  return <SignUp />;
}
