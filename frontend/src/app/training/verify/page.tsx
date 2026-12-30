import type { Metadata } from 'next';
import { TrainingVerify } from '@/views/TrainingVerify';

export const metadata: Metadata = { title: 'Check a training certificate' };

export default function Page() {
  return <TrainingVerify />;
}
