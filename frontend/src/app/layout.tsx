import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Bricolage_Grotesque, Instrument_Sans, Noto_Sans_Bengali } from 'next/font/google';
import { Providers } from './providers';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display-face', display: 'swap' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body-face', display: 'swap' });
const bangla = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bn-face',
  display: 'swap',
});

const description = 'Pathway - Daily steps, visits, and support for your well-being.';

export const metadata: Metadata = {
  title: { default: 'Pathway', template: '%s | Pathway' },
  description,
  icons: { icon: '/favicon.svg', apple: '/apple-touch-icon.svg' },
  openGraph: { title: 'Pathway', description, type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F97316',
};

// Apply the saved theme before first paint so the page never flashes the wrong one.
const themeBoot = `try{var t=localStorage.getItem('pathway_theme')||'dark';if(t==='dark')document.documentElement.classList.add('dark');var l=localStorage.getItem('pathway_language');if(l)document.documentElement.lang=l;}catch(e){document.documentElement.classList.add('dark')}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${bangla.variable}`}>
      <body className="antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <Script src="/config.js" strategy="beforeInteractive" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
