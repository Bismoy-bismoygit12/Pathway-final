import type { Metadata } from 'next';
import { VerifyEmail } from '@/views/VerifyEmail';

export const metadata: Metadata = { title: 'Verify email' };

export default function Page() {
  return <VerifyEmail />;
}
