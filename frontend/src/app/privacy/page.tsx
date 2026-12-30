import type { Metadata } from 'next';
import { PrivacyPolicy } from '@/views/PrivacyPolicy';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function Page() {
  return <PrivacyPolicy />;
}
