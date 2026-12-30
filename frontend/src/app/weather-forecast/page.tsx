import type { Metadata } from 'next';
import { WeatherQuickExitPage } from '@/views/WeatherQuickExitPage';

export const metadata: Metadata = { title: 'Weather forecast' };

export default function Page() {
  return <WeatherQuickExitPage />;
}
