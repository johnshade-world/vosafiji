import './globals.css';
import type { Metadata } from 'next';
import { Inter, Lora } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/components/auth-provider';
import { ServiceWorkerRegistration } from '@/components/sw-register';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const lora = Lora({ subsets: ['latin'], variable: '--font-serif', display: 'swap' });

export const metadata: Metadata = {
  title: 'Vosa Fiji — Learn Conversational Fijian',
  description: 'Learn conversational Bauan Fijian quickly. Practical phrases for tourists, volunteers, and the Fijian diaspora.',
  manifest: '/manifest.json',
  themeColor: '#208d9b',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Vosa Fiji',
  },
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'default',
    'apple-mobile-web-app-title': 'Vosa Fiji',
    'msapplication-TileImage': '/icons/icon-144x144.png',
    'msapplication-TileColor': '#208d9b',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* iOS splash screens */}
        <link rel="apple-touch-startup-image" href="/icons/icon-512x512.png" />
        {/* Prevent iOS input zoom */}
        <meta name="format-detection" content="telephone=no" />
      </head>
      <body className={`${inter.variable} ${lora.variable} ${lora.className}`}>
        <AuthProvider>
          <ServiceWorkerRegistration />
          {children}
          <Toaster richColors position="top-center" />
        </AuthProvider>
      </body>
    </html>
  );
}
