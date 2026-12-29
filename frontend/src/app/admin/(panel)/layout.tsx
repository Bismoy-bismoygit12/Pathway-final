import { RoleGuard } from '@/components/auth/RoleGuard';
import { AdminLayout } from '@/components/admin/AdminLayout';

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard roles={['admin']} redirectTo="/admin/login">
      <AdminLayout>{children}</AdminLayout>
    </RoleGuard>
  );
}
