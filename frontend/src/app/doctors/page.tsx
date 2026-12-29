import type { Metadata } from 'next';
import { FindPsychiatrist } from '@/views/FindPsychiatrist';

export const metadata: Metadata = { title: 'Find a psychiatrist' };

export default function Page() {
  return <FindPsychiatrist />;
}
