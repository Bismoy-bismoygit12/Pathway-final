import type { Metadata } from 'next';
import { AdminAdmins } from '@/views/admin/AdminAdmins';

export const metadata: Metadata = { title: 'Admin · Admins' };

export default function Page() {
  return <AdminAdmins />;
}
