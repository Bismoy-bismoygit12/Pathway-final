import type { Metadata } from 'next';
import { AdminSettings } from '@/views/admin/AdminSettings';

export const metadata: Metadata = { title: 'Admin · Settings' };

export default function Page() {
  return <AdminSettings />;
}
