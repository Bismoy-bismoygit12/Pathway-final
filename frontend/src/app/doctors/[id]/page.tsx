import type { Metadata } from 'next';
import { DoctorProfile } from '@/views/DoctorProfile';

export const metadata: Metadata = { title: 'Doctor profile' };

// The cPanel build is plain files, so ids are not known at build time. One
// placeholder page is built and .htaccess serves it for every id; the real id
// is then read from the address bar (see useParams in @/lib/router).
export function generateStaticParams() {
  return [{ id: '_' }];
}

export default function Page() {
  return <DoctorProfile />;
}
