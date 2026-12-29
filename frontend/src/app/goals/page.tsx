import type { Metadata } from 'next';
import { DailyGoals } from '@/views/DailyGoals';
import { VaultGate } from '@/components/common/VaultGate';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Daily goals' };

export default function Page() {
  return <RoleGuard roles={['patient']}><VaultGate><DailyGoals /></VaultGate></RoleGuard>;
}
