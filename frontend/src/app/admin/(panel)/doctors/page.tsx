import type { Metadata } from 'next';
import { AdminDoctors } from '@/views/admin/AdminDoctors';

export const metadata: Metadata = { title: 'Admin · Doctors' };

export default function Page() {
  return <AdminDoctors />;
}
