import type { Metadata } from 'next';
import { BookVisit } from '@/views/BookVisit';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Book a visit' };

export default function Page() {
  return <RoleGuard roles={['patient']}><BookVisit /></RoleGuard>;
}
