import type { Metadata } from 'next';
import { CookiePolicy } from '@/views/CookiePolicy';

export const metadata: Metadata = { title: 'Cookie policy' };

export default function Page() {
  return <CookiePolicy />;
}
