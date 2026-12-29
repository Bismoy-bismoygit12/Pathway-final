import type { Metadata } from 'next';
import { PostVisit } from '@/views/PostVisit';
import { VaultGate } from '@/components/common/VaultGate';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'After your visit' };

export default function Page() {
  return <RoleGuard roles={['patient']}><VaultGate><PostVisit /></VaultGate></RoleGuard>;
}
