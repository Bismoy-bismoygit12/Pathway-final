import type { Metadata } from 'next';
import { RecoveryProgram } from '@/views/RecoveryProgram';
import { VaultGate } from '@/components/common/VaultGate';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Recovery program' };

export default function Page() {
  return <RoleGuard roles={['patient']}><VaultGate><RecoveryProgram /></VaultGate></RoleGuard>;
}
