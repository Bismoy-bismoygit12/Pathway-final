import type { Metadata } from 'next';
import { DoctorRegister } from '@/views/DoctorRegister';

export const metadata: Metadata = { title: 'Join as a doctor' };

export default function Page() {
  return <DoctorRegister />;
}
