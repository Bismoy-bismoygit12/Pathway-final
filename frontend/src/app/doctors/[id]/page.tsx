import type { Metadata } from 'next';
import { DoctorProfile } from '@/views/DoctorProfile';

export const metadata: Metadata = { title: 'Doctor profile' };

export default function Page() {
  return <DoctorProfile />;
}
