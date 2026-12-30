import type { Metadata } from 'next';
import { PostVisit } from '@/views/PostVisit';
import { VaultGate } from '@/components/common/VaultGate';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'After your visit' };

// The cPanel build is plain files, so ids are not known at build time. One
// placeholder page is built and .htaccess serves it for every id; the real id
// is then read from the address bar (see useParams in @/lib/router).
export function generateStaticParams() {
  return [{ appointmentId: '_' }];
}

export default function Page() {
  return <RoleGuard roles={['patient']}><VaultGate><PostVisit /></VaultGate></RoleGuard>;
}
