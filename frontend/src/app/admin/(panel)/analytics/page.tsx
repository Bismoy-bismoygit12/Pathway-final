import type { Metadata } from 'next';
import { AdminAnalytics } from '@/views/admin/AdminAnalytics';

export const metadata: Metadata = { title: 'Admin · Analytics' };

export default function Page() {
  return <AdminAnalytics />;
}
