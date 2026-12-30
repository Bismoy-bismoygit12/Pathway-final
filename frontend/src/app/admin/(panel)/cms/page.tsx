import type { Metadata } from 'next';
import { AdminCms } from '@/views/admin/AdminCms';

export const metadata: Metadata = { title: 'Admin · Website CMS' };

export default function Page() {
  return <AdminCms />;
}
