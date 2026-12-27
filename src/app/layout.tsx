import type { Metadata, Viewport } from 'next';
import { FirebaseAnalytics } from '@/components/FirebaseAnalytics';
import './globals.css';

const FAVICON_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' rx='15' fill='%2305101c'/%3E%3Cpath d='M10 12h16l43 56H53L39 49 26 68H10l21-29zm33 12l10-12h16L51 35z' fill='white'/%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: 'UXBIZTECH — Beyond the Ordinary',
  description:
    'UXBIZTECH은 디지털 노마드 문화와 아티스트 AI의 힘으로 브랜드의 디지털 경험을 만드는 AI 웹 에이전시입니다.',
  icons: {
    icon: FAVICON_SVG,
  },
  openGraph: {
    title: 'UXBIZTECH — Beyond the Ordinary',
    description:
      '디지털 노마드 크리에이터와 Artist AI로 브랜드의 디지털 경험을 설계하는 AI 웹 에이전시 UXBIZTECH.',
    type: 'website',
    locale: 'ko_KR',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#030b14',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <FirebaseAnalytics />
        {children}
      </body>
    </html>
  );
}
