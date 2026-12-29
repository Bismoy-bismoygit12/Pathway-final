import type { Metadata } from 'next';
import { CommunityPage } from '@/views/Community';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Community' };

export default function Page() {
  return <RoleGuard roles={['patient']}><CommunityPage /></RoleGuard>;
}
