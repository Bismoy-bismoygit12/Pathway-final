import type { Metadata } from 'next';
import { AdminLogs } from '@/views/admin/AdminLogs';

export const metadata: Metadata = { title: 'Admin · Activity logs' };

export default function Page() {
  return <AdminLogs />;
}
