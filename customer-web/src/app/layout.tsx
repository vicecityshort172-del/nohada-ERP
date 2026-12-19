import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ኖሃዳ ትሬዲንግ ኃ/የተ/የግ/ማ | NOHADA TRADING PLC',
  description: 'Customs Clearing, Djibouti Transit & Inland Freight Services',
  icons: {
    icon: '/nohada-logo.png'
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="am">
      <body className="antialiased bg-white text-[#0F2C59]">{children}</body>
    </html>
  );
}
