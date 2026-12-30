import type { Metadata } from 'next';
import { BookVisit } from '@/views/BookVisit';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Book a visit' };

// The cPanel build is plain files, so ids are not known at build time. One
// placeholder page is built and .htaccess serves it for every id; the real id
// is then read from the address bar (see useParams in @/lib/router).
export function generateStaticParams() {
  return [{ doctorId: '_' }];
}

export default function Page() {
  return <RoleGuard roles={['patient']}><BookVisit /></RoleGuard>;
}
